import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { expect, test } from "vite-plus/test";
import { shippedPackages } from "./dist-policy.ts";
import { licensesFile, licensesText } from "./licenses.ts";

const root = fileURLToPath(new URL("../", import.meta.url));

test(`${licensesFile} は、ページに入るパッケージのライセンスをすべて持つ。違うときは node scripts/licenses.ts で書き直す`, async () => {
  expect(await readFile(`${root}${licensesFile}`, "utf8")).toBe(await licensesText(root));
});

test("ライセンスの一覧は、ページに入るパッケージごとに、著作権の表示と MIT の許諾の文を持つ", async () => {
  const text = await licensesText(root);
  for (const name of shippedPackages) {
    const section = text.split(`==> ${name} <==`)[1]?.split("==> ")[0] ?? "";
    expect(section, name).toMatch(/Copyright \(c\)/);
    expect(section, name).toContain("Permission is hereby granted, free of charge");
  }
});

test(`${licensesFile} は ASCII の文字だけで書く。Cloudflare が charset を付けずに返し、ブラウザは UTF-8 として読まないため`, async () => {
  const text = await readFile(`${root}${licensesFile}`, "utf8");
  expect(text.match(/[^\t\n\r -~]+/g) ?? []).toEqual([]);
});
