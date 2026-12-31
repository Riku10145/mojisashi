import { renderToString } from "@solidjs/web";
import { pageAt } from "./pages";

/** The page's HTML, with the marks that hydrate() finds its elements by. */
export function render(path: string): string {
  const Page = pageAt(path);
  return renderToString(() => <Page />);
}
