import type { Element } from "solid-js";

export type NumberCardProps = { label: string; value: string; unit: string };

/**
 * One number with what it counts, such as 空白と改行を除いた文字数. The label and the number are a
 * <dt> and its <dd>, so the caller puts the cards in a <dl>.
 */
export function NumberCard(props: NumberCardProps): Element {
  return (
    <div class="number-card">
      <dt class="number-card-label">{props.label}</dt>
      <dd class="number-card-value">
        <span class="number-card-number">{props.value}</span>
        <span class="number-card-unit">{props.unit}</span>
      </dd>
    </div>
  );
}
