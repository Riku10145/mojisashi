import { createUniqueId, type Element } from "solid-js";

export type TextBoxProps = {
  label: string;
  text: string;
  onText: (text: string) => void;
  /** Shown at the right end of the label's line, such as a CopyButton for the 文章. */
  action?: Element;
};

/** A labelled box for the 文章. The caller keeps the 文章 in its own state. */
export function TextBox(props: TextBoxProps): Element {
  const id = createUniqueId();
  return (
    <div>
      <div class="label-row">
        <label for={id} class="field-label">
          {props.label}
        </label>
        {props.action}
      </div>
      {/* Chrome's enhanced spell check sends the text to Google. Without autocomplete="off" Chrome
          writes the text into the profile's Sessions files and restores it. */}
      <textarea
        id={id}
        class="field text-field"
        rows={8}
        spellcheck="false"
        autocomplete="off"
        value={props.text}
        // The page can be used before its code arrives, so take what was typed until then.
        // onSettled here would shift the ids that hydrate() finds elements by (ADR 0024).
        ref={(box) => {
          setTimeout(() => {
            if (box.value !== "") {
              props.onText(box.value);
            }
          }, 0);
        }}
        onInput={(event) => {
          props.onText(event.currentTarget.value);
        }}
      />
    </div>
  );
}
