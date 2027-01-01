import { createMemo, createSignal, For, type Element } from "solid-js";
import { afterTyping, Choice, CopyButton, NumberField, TextBox } from "../../../platform";
import { Card } from "../../components/Card";
import { formatNumber } from "../../lib/format-number";
import { countCharacters, countingRules, gapMessage, type CountingRule } from "../lib/count";
import { NumberCard } from "./NumberCard";

export function CountSection(): Element {
  const [text, setText] = createSignal("");
  const [target, setTarget] = createSignal<number | undefined>(undefined);
  const [rule, setRule] = createSignal<CountingRule>("withoutBlanks");
  // A long paste is counted after the keystroke shows, so typing stays responsive.
  const typed = afterTyping(text);
  const counts = createMemo(() => countCharacters(typed()));
  const gap = () => {
    const wanted = target();
    return wanted === undefined ? "" : gapMessage(wanted, counts()[rule()]);
  };

  return (
    <Card title="文字数を数える">
      <div class="count-layout">
        <TextBox
          label="文章"
          text={text()}
          onText={setText}
          action={
            <CopyButton text={text()} messageSide="left">
              文章をコピー
            </CopyButton>
          }
        />
        <div class="results">
          <dl class="counts">
            <For each={countingRules}>
              {(each) => (
                <NumberCard
                  label={each.label}
                  value={formatNumber(counts()[each.value])}
                  unit="文字"
                />
              )}
            </For>
          </dl>
          <div class="target">
            <NumberField label="目標の文字数" min={1} max={1_000_000} onNumber={setTarget} />
            <Choice
              legend="目標と比べる数え方"
              options={countingRules}
              value={rule()}
              onChoose={setRule}
            />
          </div>
          {/* Kept in the page while empty: a live region inserted with its text is not announced. */}
          <p aria-live="polite" class="gap-message">
            {gap()}
          </p>
        </div>
      </div>
    </Card>
  );
}
