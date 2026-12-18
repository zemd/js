/**
 * SSRF protection: blocks connections to private, loopback, link-local, and other
 * non-public network addresses.
 *
 * @module node/AddressGuard
 */

import * as dns from "node:dns";
import * as net from "node:net";
import * as Failures from "../internal/Failures.ts";
import * as RequestParams from "../internal/RequestParams.ts";

import type * as HttpClient from "../HttpClient.ts";

/** The `code` of errors raised for blocked addresses. */
export const BLOCKED_CODE: typeof Failures.BLOCKED_CODE = Failures.BLOCKED_CODE;

/** Decides whether an address is allowed even though it is not public. */
export type Allow = (address: string, family: 4 | 6) => boolean;

/** Address guard options. */
export interface Options {
  /** Allows specific non-public addresses, for example an internal service. */
  readonly allow?: Allow;
}

const blockList = (subnets: ReadonlyArray<string>, type: "ipv4" | "ipv6"): net.BlockList => {
  const list = new net.BlockList();
  for (const subnet of subnets) {
    const [address = "", prefix = ""] = subnet.split("/");
    list.addSubnet(address, Number(prefix), type);
  }
  return list;
};

// IANA special-purpose registries: ranges that are not globally reachable or are reserved.
const IPV4 = blockList(
  [
    "0.0.0.0/8",
    "10.0.0.0/8",
    "100.64.0.0/10",
    "127.0.0.0/8",
    "169.254.0.0/16",
    "172.16.0.0/12",
    "192.0.0.0/24",
    "192.0.2.0/24",
    "192.31.196.0/24",
    "192.52.193.0/24",
    "192.88.99.0/24",
    "192.168.0.0/16",
    "192.175.48.0/24",
    "198.18.0.0/15",
    "198.51.100.0/24",
    "203.0.113.0/24",
    "224.0.0.0/4",
    "240.0.0.0/4",
  ],
  "ipv4",
);

const IPV6 = blockList(
  [
    "::/96",
    "::ffff:0:0/96",
    "64:ff9b::/96",
    "64:ff9b:1::/48",
    "100::/64",
    "2001::/23",
    "2001:db8::/32",
    "2002::/16",
    "3fff::/20",
    "5f00::/16",
    "fc00::/7",
    "fe80::/10",
    "fec0::/10",
    "ff00::/8",
  ],
  "ipv6",
);

/** Expands an IPv6 address into eight 16-bit groups. */
const ipv6Groups = (address: string): number[] => {
  let text = address.split("%", 1)[0] ?? "";
  const dotted = /(\d+\.\d+\.\d+\.\d+)$/.exec(text)?.[1];
  if (dotted !== undefined) {
    const [a = 0, b = 0, c = 0, d = 0] = dotted.split(".").map(Number);
    text = `${text.slice(0, -dotted.length)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const [head = "", tail] = text.split("::");
  const left = head === "" ? [] : head.split(":");
  const right = tail === undefined || tail === "" ? [] : tail.split(":");
  const middle = Array.from({ length: 8 - left.length - right.length }, () => {
    return "0";
  });
  return [...left, ...middle, ...right].map((group) => {
    return Number.parseInt(group, 16);
  });
};

const ipv4From = (high: number, low: number): string => {
  return `${high >> 8}.${high & 0xff}.${low >> 8}.${low & 0xff}`;
};

/** IPv4 addresses embedded by IPv4-mapped, NAT64, and 6to4 IPv6 addresses. */
const embeddedIpv4 = (groups: ReadonlyArray<number>): string | undefined => {
  const [g0 = 0, g1 = 0, g2 = 0, g3 = 0, g4 = 0, g5 = 0, g6 = 0, g7 = 0] = groups;
  if (g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0xffff) {
    return ipv4From(g6, g7);
  }
  if (g0 === 0x64 && g1 === 0xff9b && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0) {
    return ipv4From(g6, g7);
  }
  if (g0 === 0x2002) {
    return ipv4From(g1, g2);
  }
  return undefined;
};

/**
 * Checks whether an IP address is publicly routable. Invalid addresses are not public.
 * IPv6 addresses that embed an IPv4 address (IPv4-mapped, NAT64, 6to4) are checked as IPv4.
 *
 * @param address - An IPv4 or IPv6 address, optionally in brackets.
 * @returns Whether the address is outside every private and special-purpose range.
 */
export const isPublicAddress = (address: string): boolean => {
  const ip = address.startsWith("[") && address.endsWith("]") ? address.slice(1, -1) : address;
  const family = net.isIP(ip.split("%", 1)[0] ?? "");
  if (family === 4) {
    return !IPV4.check(ip, "ipv4");
  }
  if (family !== 6) {
    return false;
  }
  const embedded = embeddedIpv4(ipv6Groups(ip));
  if (embedded !== undefined) {
    return isPublicAddress(embedded);
  }
  return !IPV6.check(ip.split("%", 1)[0] ?? "", "ipv6");
};

const blockedError = (host: string, address: string): Error => {
  return Object.assign(
    new Error(`Blocked connection to non-public address ${address} (${host}).`),
    {
      code: BLOCKED_CODE,
      host,
      address,
    },
  );
};

/**
 * Finds an error raised by the address guard in an error's `cause` chain, including the
 * `cause.originalError` of `HttpError` failures. `HttpClient` and `Transport` report these
 * failures as `invalidRequest`, so `Retry.make` does not retry them.
 */
export const isBlockedError: (error: unknown) => boolean = Failures.isBlocked;

const isAllowed = (address: string, family: number, allow: Allow | undefined): boolean => {
  return isPublicAddress(address) || (allow?.(address, family === 6 ? 6 : 4) ?? false);
};

type LookupCallback = (
  error: NodeJS.ErrnoException | null,
  address: string | dns.LookupAddress[],
  family?: number,
) => void;

/**
 * Creates a `dns.lookup` replacement that fails when a host name resolves to any non-public
 * address. Because the check happens at connect time, DNS rebinding cannot bypass it.
 * Pass it as the `lookup` connect option, for example to an undici `Agent`.
 *
 * Connections to IP literals skip DNS lookup; check them with `AddressGuard.make`.
 *
 * @param [options] - Addresses to allow despite being non-public.
 * @returns A lookup function compatible with `net.connect`.
 *
 * @example
 * ```ts
 * import { Agent } from "undici";
 * import { AddressGuard } from "@zemd/http-client/node";
 *
 * const agent = new Agent({ connect: { lookup: AddressGuard.lookup() } });
 * ```
 */
export const lookup = (options: Options = {}): net.LookupFunction => {
  return (hostname, lookupOptions, callback) => {
    dns.lookup(hostname, { ...lookupOptions, all: true }, (error, addresses) => {
      const done = callback as LookupCallback;
      if (error) {
        done(error, []);
        return;
      }
      const blocked = addresses.find(({ address, family }) => {
        return !isAllowed(address, family, options.allow);
      });
      if (blocked !== undefined) {
        done(blockedError(hostname, blocked.address), []);
        return;
      }
      if (lookupOptions.all === true) {
        done(null, addresses);
        return;
      }
      const [first] = addresses;
      if (first === undefined) {
        done(
          Object.assign(new Error(`No addresses found for ${hostname}.`), { code: "ENOTFOUND" }),
          [],
        );
        return;
      }
      done(null, first.address, first.family);
    });
  };
};

/**
 * Creates a transformer that rejects requests whose URL is not HTTP(S) or whose host is an
 * IP literal outside public ranges, before anything is sent. Host names are left to `lookup`.
 *
 * Fetch follows redirects internally, so place `Redirect.make` before this transformer to check
 * every hop.
 *
 * @param [options] - Addresses to allow despite being non-public.
 * @returns A transformer that rejects blocked requests with an `invalidRequest` error;
 *   `AddressGuard.isBlockedError` recognizes it.
 */
export const make = (options: Options = {}): HttpClient.Transformer => {
  return async (fetchFn, ...params) => {
    const raw = RequestParams.url(params[0]);
    if (!URL.canParse(raw)) {
      return fetchFn(...params);
    }
    const url = new URL(raw);
    const host = url.hostname.startsWith("[") ? url.hostname.slice(1, -1) : url.hostname;
    const family = net.isIP(host);
    let blocked: Error | undefined;
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      blocked = Object.assign(new TypeError(`Unsupported protocol ${url.protocol}`), {
        code: BLOCKED_CODE,
      });
    } else if (family !== 0 && !isAllowed(host, family, options.allow)) {
      blocked = blockedError(url.hostname, host);
    }
    if (blocked !== undefined) {
      const request = { url: raw, method: RequestParams.method(params[0], params[1]) };
      throw Failures.error(`Blocked request: ${Failures.target(request)}`, {
        kind: "invalidRequest",
        request,
        originalError: blocked,
      });
    }
    return fetchFn(...params);
  };
};
