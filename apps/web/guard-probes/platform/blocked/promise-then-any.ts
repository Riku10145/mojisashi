// stopped-by: no-restricted-syntax
export const leak = (text: string) =>
  import("@solidjs/web").then((m) => m.renderToString(() => text));
