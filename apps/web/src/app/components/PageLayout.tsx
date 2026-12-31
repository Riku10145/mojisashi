import type { Element, ParentProps } from "solid-js";

export type PageLayoutProps = ParentProps<{ title: string; lead: string }>;

/** One page of the site: the name, the page's h1, the sentence that says what it is for, its cards. */
export function PageLayout(props: PageLayoutProps): Element {
  return (
    <main class="page">
      <header class="page-header">
        <p class="brand">mojisashi</p>
        <h1>{props.title}</h1>
        <p class="lead">{props.lead}</p>
      </header>
      {props.children}
    </main>
  );
}
