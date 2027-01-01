import { For, type Element } from "solid-js";
import { Card } from "../../components/Card";
import { countingRules } from "../lib/count";

const characterNote =
  "どちらの数え方でも、見た目で1つに見える文字を1文字と数えます。「👨‍👩‍👧」のような組み合わせの絵文字も、濁点を組み合わせて書いた「が」も1文字です。ゼロ幅スペースのような、画面に何も出ない文字は数えません。";

export function CountingRulesSection(): Element {
  return (
    <Card title="数え方">
      <ul class="rules">
        <For each={countingRules}>
          {(rule) => (
            <li>
              <strong>{rule.label}。</strong>
              {rule.explanation}
            </li>
          )}
        </For>
        <li>{characterNote}</li>
      </ul>
    </Card>
  );
}
