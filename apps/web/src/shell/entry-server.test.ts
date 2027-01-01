import { expect, test } from "vite-plus/test";
import { render } from "./entry-server";

/** The page as a reader gets it: Solid writes some characters as numbers, such as &#12290;. */
const pageHtml = (path: string) =>
  render(path).replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)));

test("書き出すHTMLに見出しが入る", () => {
  expect(pageHtml("/")).toMatch(/<h1[^>]*>文字数カウント<\/h1>/);
  expect(pageHtml("/dummy-text/")).toMatch(/<h1[^>]*>テスト用の文章を作る<\/h1>/);
});

test("トップのHTMLに、道具の説明、数え方、よくある質問、作るページへのリンクが入る", () => {
  const html = pageHtml("/");
  expect(html).toContain("mojisashi（もじさし）は");
  expect(html).toMatch(/<h2[^>]*>数え方<\/h2>/);
  expect(html).toMatch(/<h2[^>]*>よくある質問<\/h2>/);
  expect(html).toMatch(/<summary[^>]*>貼った文章は、どこかに送られますか？<\/summary>/);
  expect(html).toMatch(
    /<a [^>]*href="\/dummy-text\/"[^>]*>(?:(?!<\/a>)[\s\S])*テスト用の文章を作る/,
  );
  expect(html).not.toContain("作る文字数");
});

test("作るページのHTMLに、作る機能、よくある質問、トップへのリンクが入る", () => {
  const html = pageHtml("/dummy-text/");
  expect(html).toContain("作る文字数");
  expect(html).toMatch(/<h2[^>]*>よくある質問<\/h2>/);
  expect(html).toMatch(/<a [^>]*href="\/"[^>]*>(?:(?!<\/a>)[\s\S])*文字数カウント/);
  expect(html).not.toMatch(/<textarea/);
});

test("決めていないパスは書き出さない", () => {
  expect(() => render("/dummy-text")).toThrow("/dummy-text のページはありません");
});
