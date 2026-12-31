import type { Element, ParentProps } from "solid-js";

export type ButtonProps = ParentProps<{ onPress: () => void; disabled?: boolean }>;

/** A button whose handler receives nothing, so no event reaches feature code. */
export function Button(props: ButtonProps): Element {
  return (
    <button
      type="button"
      class="button"
      disabled={props.disabled ?? false}
      onClick={() => {
        props.onPress();
      }}
    >
      {props.children}
    </button>
  );
}
