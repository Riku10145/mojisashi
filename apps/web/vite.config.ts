import { fileURLToPath } from "node:url";
import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vite-plus";
// Vite loads its config without TypeScript's resolution, so the import names the file.
import { pages } from "./scripts/pages.ts";

// scripts/verify-dist.ts rebuilds the page with its own copy of these options and fails the build
// when dist/ differs, so a change here must be made there too.
export default defineConfig({
  // ssr makes the client code take over the prerendered elements instead of making its own.
  plugins: [solid({ ssr: true })],
  // The tests read what renderToString writes, so they load Solid as the server does.
  test: { environment: "node" },
  build: {
    assetsInlineLimit: 0,
    // The polyfill calls fetch(), which connect-src 'none' refuses; one chunk needs no preload.
    modulePreload: { polyfill: false },
    rolldownOptions: {
      input: pages.map(({ html }) => fileURLToPath(new URL(html, import.meta.url))),
      // hydrate() reads this state, which Solid's own script would set inline. The CSP refuses
      // inline scripts, and a page with no async data needs nothing more (ADR 0024). In every
      // chunk it would keep Vite from loading the pages' one shared chunk directly.
      output: {
        intro: ({ name }) =>
          name === "entry-client"
            ? "globalThis._$HY = { events: [], completed: new WeakSet(), r: {} };"
            : "",
      },
    },
  },
});
