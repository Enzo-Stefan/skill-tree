export function browserShare() {
  return {
    share: typeof navigator.share === "function" ? (d: ShareData) => navigator.share(d) : undefined,
    writeText: navigator.clipboard ? (v: string) => navigator.clipboard.writeText(v) : undefined,
    prompt: (m: string, v: string) => window.prompt(m, v),
  };
}
