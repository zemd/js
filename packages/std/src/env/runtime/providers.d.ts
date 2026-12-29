// These virtual modules are provided by the corresponding host at runtime.
declare module "cloudflare:workers" {
  export const env: Record<string, unknown>;
}

declare module "fastly:env" {
  export const env: (name: string) => string | undefined;
}
