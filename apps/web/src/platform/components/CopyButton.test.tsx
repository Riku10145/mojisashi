import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { CopyButton } from "./CopyButton";

test("コピーするものがないときは、コピーのボタンを押せない", () => {
  const button = /<button[^>]*>/;
  expect(
    renderToString(() => (
      <CopyButton text="" messageSide="left">
        コピー
      </CopyButton>
    )).match(button)?.[0],
  ).toMatch(/ disabled[ >]/);
  expect(
    renderToString(() => (
      <CopyButton text="a" messageSide="left">
        コピー
      </CopyButton>
    )).match(button)?.[0],
  ).not.toMatch(/ disabled[ >]/);
});

test.each(["left", "right"] as const)("メッセージは、決めた側（%s）に出る", (side) => {
  const html = renderToString(() => (
    <CopyButton text="a" messageSide={side}>
      コピー
    </CopyButton>
  ));
  expect(html).toContain(`data-message-side="${side}"`);
});
