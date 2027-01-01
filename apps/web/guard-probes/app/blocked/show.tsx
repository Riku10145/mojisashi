// stopped-by: local/imports
import { Show } from "solid-js";

export const Message = (props: { text: string }) => (
  <Show when={props.text !== ""}>
    <p>{props.text}</p>
  </Show>
);
