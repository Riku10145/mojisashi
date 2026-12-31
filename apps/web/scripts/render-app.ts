import { pathToFileURL } from "node:url";
import solid from "@solidjs/vite-plugin";
import { build } from "vite-plus";

type EntryServer = { render: (path: string) => string };

function isEntryServer(mod: unknown): mod is EntryServer {
  return (
    typeof mod === "object" && mod !== null && "render" in mod && typeof mod.render === "function"
  );
}

/**
 * src/shell/entry-server.tsx, compiled with a config this file owns. Node does not read Solid's
 * JSX, so Vite writes it as JavaScript under node_modules/ first.
 */
export async function loadEntryServer(root: string): Promise<EntryServer> {
  const outDir = `${root}node_modules/.entry-server`;
  await build({
    configFile: false,
    envDir: false,
    publicDir: false,
    root,
    logLevel: "silent",
    plugins: [solid({ ssr: true })],
    build: { ssr: "src/shell/entry-server.tsx", outDir, emptyOutDir: true },
  });
  // A URL import keeps the output out of the type check, so the module stays unknown until checked.
  const entryServer: unknown = await import(pathToFileURL(`${outDir}/entry-server.js`).href);
  if (!isEntryServer(entryServer)) {
    throw new Error("src/shell/entry-server.tsx が render() を export していません");
  }
  return entryServer;
}
