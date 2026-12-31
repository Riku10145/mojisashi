import { createUniqueId, For, type Element } from "solid-js";

export type ChoiceProps<T extends string> = {
  legend: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChoose: (value: T) => void;
};

/** Radio buttons such as 数え方. The chosen option comes back as the caller's own value. */
export function Choice<T extends string>(props: ChoiceProps<T>): Element {
  const name = createUniqueId();
  return (
    <fieldset class="choice">
      <legend>{props.legend}</legend>
      <For each={props.options}>
        {(option) => (
          <label class="choice-option">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === props.value}
              // The page can be used before its code arrives, so take what was chosen until then.
              // onSettled here would shift the ids that hydrate() finds elements by (ADR 0024).
              ref={(radio) => {
                setTimeout(() => {
                  if (radio.checked && option.value !== props.value) {
                    props.onChoose(option.value);
                  }
                }, 0);
              }}
              onChange={() => {
                props.onChoose(option.value);
              }}
            />
            {option.label}
          </label>
        )}
      </For>
    </fieldset>
  );
}
