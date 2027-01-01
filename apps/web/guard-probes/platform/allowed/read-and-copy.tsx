import { createSignal, type Element, type ParentProps } from "solid-js";

export function Paste(props: ParentProps<{ onText: (text: string) => void }>): Element {
  const [copied, setCopied] = createSignal(false);
  return (
    <div>
      <label>
        文章
        <textarea
          spellcheck="false"
          ref={(box) => {
            setTimeout(() => {
              props.onText(box.value);
            }, 0);
          }}
          onInput={(event) => {
            props.onText(event.currentTarget.value);
          }}
        />
      </label>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard.writeText("abc").then(() => {
            setCopied(true);
          });
        }}
      >
        {copied() ? "コピーしました" : "コピー"}
      </button>
      {props.children}
    </div>
  );
}

export function bytes(n: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(n));
}
