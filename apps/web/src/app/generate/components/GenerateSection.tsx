import { createMemo, createSignal, type Element } from "solid-js";
import { Button, Choice, CopyButton, NumberField, randomBytes } from "../../../platform";
import { Card } from "../../components/Card";
import { formatNumber } from "../../lib/format-number";
import { makeTestText, maxTestTextLength, testTextKinds, type TestTextKind } from "../lib/generate";

// The whole text can be 100,000 characters. コピー gives all of it, so the page shows only the start.
const previewLength = 500;

type Made = { kind: TestTextKind; length: number; text: string };

export function GenerateSection(): Element {
  const [length, setLength] = createSignal<number | undefined>(undefined);
  const [kind, setKind] = createSignal<TestTextKind>("japanese");
  const [made, setMade] = createSignal<Made | undefined>(undefined);
  // A text made with other settings would be copied as if it matched the ones on screen. A made
  // text is never empty, so "" is nothing to show.
  const text = createMemo(() => {
    const last = made();
    return last?.kind === kind() && last.length === length() ? last.text : "";
  });

  return (
    <Card title="文字数を決めて作る">
      <NumberField label="作る文字数" min={1} max={maxTestTextLength} onNumber={setLength} />
      <Choice legend="文字の種類" options={testTextKinds} value={kind()} onChoose={setKind} />
      <div>
        <Button
          disabled={length() === undefined}
          onPress={() => {
            const wanted = length();
            if (wanted !== undefined) {
              setMade({
                kind: kind(),
                length: wanted,
                text: makeTestText(kind(), wanted, randomBytes),
              });
            }
          }}
        >
          作る
        </Button>
      </div>
      <div class="made">
        {/* Kept in the page while empty: a live region inserted with its text is not announced. */}
        <p aria-live="polite" class="made-message">
          {text() === "" ? "" : `${formatNumber(text().length)}文字のテスト用の文章を作りました`}
        </p>
        <div hidden={text() === ""}>
          <CopyButton text={text()} messageSide="right">
            コピー
          </CopyButton>
        </div>
      </div>
      <div class="made" hidden={text() === ""}>
        <p class="preview">{text().slice(0, previewLength)}</p>
        <p class="note" hidden={text().length <= previewLength}>
          先頭の{formatNumber(previewLength)}文字だけを表示しています。全部はコピーで取り出せます。
        </p>
      </div>
    </Card>
  );
}
