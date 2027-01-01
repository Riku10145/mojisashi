import { createSignal, type Element, type ParentProps } from "solid-js";

export type CopyButtonProps = ParentProps<{
  text: string;
  /** Put the message on the side away from where the button is pinned, or the message pushes it. */
  messageSide: "left" | "right";
}>;

type Copy = { outcome: "copied" | "failed"; text: string };

const messages: Readonly<Record<Copy["outcome"], string>> = {
  copied: "コピーしました",
  failed: "コピーできませんでした",
};

/**
 * Copies text to the clipboard and says whether it worked. The message is for the text it copied,
 * so it goes away once the text changes. With no text there is nothing to copy, so it is disabled.
 */
export function CopyButton(props: CopyButtonProps): Element {
  const [last, setLast] = createSignal<Copy | undefined>(undefined);
  const message = () => {
    const copy = last();
    return copy?.text === props.text ? messages[copy.outcome] : "";
  };
  return (
    <div class="copy" data-message-side={props.messageSide}>
      <button
        type="button"
        class="button button-light"
        disabled={props.text === ""}
        onClick={() => {
          const text = props.text;
          navigator.clipboard.writeText(text).then(
            () => {
              setLast({ outcome: "copied", text });
            },
            () => {
              setLast({ outcome: "failed", text });
            },
          );
        }}
      >
        {props.children}
      </button>
      <p role="status" class="copy-message">
        {message()}
      </p>
    </div>
  );
}
