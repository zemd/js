/**
 * Tests for SSRF address blocking.
 *
 * @module node/AddressGuard.test
 */

import assert from "node:assert/strict";
import * as http from "node:http";
import { describe, it } from "node:test";
import { HttpClient, HttpError, Retry } from "../index.ts";
import { AddressGuard } from "../node.ts";

import type { AddressInfo } from "node:net";

void describe("AddressGuard", () => {
  void it("classifies public and non-public addresses, including embedded IPv4", () => {
    const expected: ReadonlyArray<[string, boolean]> = [
      ["8.8.8.8", true],
      ["2606:4700:4700::1111", true],
      ["[2606:4700:4700::1111]", true],
      ["127.0.0.1", false],
      ["10.1.2.3", false],
      ["172.31.0.1", false],
      ["192.168.1.1", false],
      ["169.254.169.254", false],
      ["100.64.0.1", false],
      ["0.0.0.0", false],
      ["::1", false],
      ["::", false],
      ["fe80::1%eth0", false],
      ["fd00::1", false],
      ["::ffff:127.0.0.1", false],
      ["::ffff:7f00:1", false],
      ["::ffff:8.8.8.8", true],
      ["64:ff9b::a00:1", false],
      ["2002:c0a8:101::1", false],
      ["not an ip", false],
    ];

    for (const [address, isPublic] of expected) {
      assert.strictEqual(AddressGuard.isPublicAddress(address), isPublic, address);
    }
  });

  void it("rejects IP literal URLs before sending, unless allowed", async (context) => {
    const fetch = context.mock.fn(async () => {
      return Response.json({});
    });
    const blocked = HttpClient.make([AddressGuard.make()], fetch);
    const allowed = HttpClient.make(
      [
        AddressGuard.make({
          allow: (address) => {
            return address === "127.0.0.1";
          },
        }),
      ],
      fetch,
    );

    for (const url of ["http://127.0.0.1/", "http://[::1]/", "http://169.254.169.254/latest"]) {
      await assert.rejects(blocked(url), (error: unknown) => {
        assert.ok(HttpError.is(error));
        assert.strictEqual(error.cause.kind, "invalidRequest");
        return AddressGuard.isBlockedError(error);
      });
    }
    await assert.rejects(blocked("file:///etc/passwd"), (error: unknown) => {
      return AddressGuard.isBlockedError(error);
    });
    assert.strictEqual(fetch.mock.callCount(), 0);

    await allowed("http://127.0.0.1/");
    assert.strictEqual(fetch.mock.callCount(), 1);
  });

  void it("blocks host names that resolve to non-public addresses at connect time", async (context) => {
    const server = http.createServer((_request, response) => {
      return response.end("reached");
    });
    await new Promise<void>((resolve) => {
      return server.listen(0, "127.0.0.1", resolve);
    });
    context.after(() => {
      return server.close();
    });
    const { port } = server.address() as AddressInfo;

    const get = (lookup: ReturnType<typeof AddressGuard.lookup>) => {
      return new Promise<string>((resolve, reject) => {
        http
          .get({ host: "localhost", port, family: 4, lookup }, (response) => {
            response.setEncoding("utf8");
            let body = "";
            response.on("data", (chunk: string) => {
              return (body += chunk);
            });
            response.on("end", () => {
              return resolve(body);
            });
          })
          .on("error", reject);
      });
    };

    await assert.rejects(get(AddressGuard.lookup()), (error: unknown) => {
      return AddressGuard.isBlockedError(error);
    });
    assert.strictEqual(
      await get(
        AddressGuard.lookup({
          allow: () => {
            return true;
          },
        }),
      ),
      "reached",
    );
  });

  void it("reports addresses blocked during lookup as invalidRequest without retrying", async (context) => {
    const blocked = Object.assign(new Error("blocked"), { code: AddressGuard.BLOCKED_CODE });
    const fetch = context.mock.fn(async () => {
      throw new TypeError("fetch failed", { cause: blocked });
    });

    await assert.rejects(
      HttpClient.make([Retry.make({ delay: 0 })], fetch)("https://example.com"),
      (error: unknown) => {
        return HttpError.is(error, "invalidRequest") && AddressGuard.isBlockedError(error);
      },
    );
    assert.strictEqual(fetch.mock.callCount(), 1);
  });
});
