import { For, type Element } from "solid-js";
import { Card } from "./Card";

export type FaqProps = { items: readonly { question: string; answer: string }[] };

/** Each answer opens under its question. The browser opens and closes it, without JavaScript. */
export function Faq(props: FaqProps): Element {
  return (
    <Card title="よくある質問">
      <div class="faq">
        <For each={props.items}>
          {(item) => (
            <details>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          )}
        </For>
      </div>
    </Card>
  );
}
