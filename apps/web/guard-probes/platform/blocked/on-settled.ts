// stopped-by: local/imports
import { onSettled } from "solid-js";

export function start(run: () => void): void {
  onSettled(run);
}
