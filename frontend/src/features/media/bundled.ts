/// <reference types="vite/client" />
// The portable build supplies only the invitation art and bundled music inline.
export function bundled(url: string) {
  if (import.meta.env.MODE !== "portable") return url;
  const assets = (
    globalThis as typeof globalThis & {
      ryneLocalAssets?: Record<string, string>;
    }
  ).ryneLocalAssets;
  return assets?.[url] ?? url;
}
