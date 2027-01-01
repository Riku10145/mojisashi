import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { injectAppHtml } from "./inject-app-html.ts";
import { pages } from "./pages.ts";
import { loadEntryServer } from "./render-app.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const { render } = await loadEntryServer(root);
for (const { html, path } of pages) {
  const templateFile = `${root}dist/${html}`;
  await writeFile(templateFile, injectAppHtml(await readFile(templateFile, "utf8"), render(path)));
}
