import { createUniqueId, type Element } from "solid-js";

export function Fields(): Element {
  const id = createUniqueId();
  return (
    <div>
      <label for={id}>文章</label>
      <textarea id={id} spellcheck="false" autocomplete="off" />
      <label for="count">文字数</label>
      <input id="count" type="text" />
      <label for={"width"}>幅</label>
      <input id={`width`} type="text" />
      <label for="height">
        高さ
        <input id="height" type="text" />
      </label>
      <label>
        <input type="radio" name="way" />
        見える文字
      </label>
      <input type="hidden" name="mode" value="count" />
      <input type="submit" value="数える" />
      <button type="button">コピー</button>
    </div>
  );
}
