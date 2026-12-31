import { hydrate, render } from "@solidjs/web";
import { pageAt } from "./pages";
import "./index.css";

const root = document.getElementById("root");
if (root === null) {
  throw new Error("#root が index.html にありません");
}
// Cloudflare serves each page only at its path with a trailing slash, and redirects the others.
const Page = pageAt(location.pathname);
// The dev server serves index.html as written, so #root holds only the placeholder comment
// and maybe the whitespace around it.
let isPrerendered = false;
for (const node of root.childNodes) {
  if (
    node.nodeType === Node.TEXT_NODE
      ? node.textContent?.trim() !== ""
      : node.nodeType !== Node.COMMENT_NODE
  ) {
    isPrerendered = true;
  }
}
// hydrate() takes over the elements in the HTML. render() makes its own with innerHTML, which the
// CSP refuses, so it is for the dev server only (ADR 0024).
if (isPrerendered) {
  hydrate(() => <Page />, root);
} else {
  render(() => <Page />, root);
}
