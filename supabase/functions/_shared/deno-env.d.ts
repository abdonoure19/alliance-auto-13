// Minimal typings of the Supabase Edge Runtime globals, for `tsc` in this repo.
// (Deno itself provides the real ones at runtime.)
declare namespace Deno {
  const env: { get(key: string): string | undefined }
  function serve(handler: (req: Request) => Response | Promise<Response>): unknown
}
declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void }
