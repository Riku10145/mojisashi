import type { Element, ParentProps } from "solid-js";

export type CardProps = ParentProps<{ title: string }>;

/**
 * One titled part of the page, such as a 機能 or よくある質問. Below the sm width it runs edge to
 * edge, so the 文章 field is as wide as it was without cards.
 */
export function Card(props: CardProps): Element {
  return (
    <section class="card">
      <h2>{props.title}</h2>
      {props.children}
    </section>
  );
}
