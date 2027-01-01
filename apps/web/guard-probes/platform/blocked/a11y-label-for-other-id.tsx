// stopped-by: local/control-label
import { createUniqueId } from "solid-js";

function Name() {
  const id = createUniqueId();
  return <label for={id}>名前</label>;
}

export function Field() {
  const id = createUniqueId();
  return (
    <div>
      <Name />
      <input id={id} type="text" />
    </div>
  );
}
