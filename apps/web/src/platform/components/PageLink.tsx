import type { Element } from "solid-js";

export type PageLinkProps = {
  /** The page's name, as its h1 says it. */
  title: string;
  /** What the page is for, so nobody takes the link for a button that acts on this page. */
  description: string;
};

function PageLinkText(props: PageLinkProps): Element {
  return (
    <>
      <span class="page-link-text">
        <span class="page-link-title">{props.title}</span>
        <span class="page-link-description">{props.description}</span>
      </span>
      <span aria-hidden="true" class="page-link-arrow">
        →
      </span>
    </>
  );
}

// A link to another page of the site, drawn as a card with an arrow so it reads as going somewhere
// else. The whole card is the link, and its name is the title and the description. Each page in
// scripts/pages.ts has its own component, so its href is a literal that can carry no text away.

/** The link to 文字数カウント. */
export function CountPageLink(props: PageLinkProps): Element {
  return (
    <a href="/" class="page-link">
      <PageLinkText title={props.title} description={props.description} />
    </a>
  );
}

/** The link to テスト用の文章を作る. */
export function GeneratePageLink(props: PageLinkProps): Element {
  return (
    <a href="/dummy-text/" class="page-link">
      <PageLinkText title={props.title} description={props.description} />
    </a>
  );
}
