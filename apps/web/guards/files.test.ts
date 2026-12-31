import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vite-plus/test";
import { fileProblems } from "./files.ts";
import { zones } from "./zones.ts";

const root = new URL("../", import.meta.url);
const tracked = execFileSync("git", ["ls-files", "-z"], {
  cwd: new URL("../../", root),
  encoding: "utf8",
})
  .split("\0")
  .filter((file) => file !== "");

describe("fileProblems", () => {
  it("いまのファイルは通る", () => {
    expect(fileProblems(tracked)).toEqual([]);
  });

  it("スキルの Markdown は通る", () => {
    expect(fileProblems([".claude/skills/verify-mojisashi/features/count.md"])).toEqual([]);
  });

  it.each(["robots.txt", "sitemap.xml", "llms.txt", "og.png"])(
    "検索とリンクのプレビューのための public/%s は通る",
    (name) => {
      expect(fileProblems([...tracked, `apps/web/public/${name}`])).toEqual([]);
    },
  );

  it.each([
    ["JavaScript", "apps/web/src/app/leak.js"],
    ["決めていない public/ のファイル", "apps/web/public/ads.txt"],
    ["Cloudflare の転送の設定", "apps/web/public/_redirects"],
    ["ほかの名前の画像", "apps/web/public/og.jpg"],
    ["フォルダの中の robots.txt", "apps/web/public/a/robots.txt"],
    ["public/ の HTML", "apps/web/public/evil.html"],
    ["public/ の JSON", "apps/web/public/manifest.json"],
    ["public/ の TypeScript", "apps/web/public/a.ts"],
    [".d.ts", "apps/web/src/app/globals.d.ts"],
    ["ESLint の設定", "apps/web/eslint.config.js"],
    ["Vitest の設定", "apps/web/vitest.config.ts"],
    ["Vitest のワークスペース", "apps/web/vitest.workspace.json"],
    ["PostCSS の設定", "apps/web/postcss.config.ts"],
    ["PostCSS の設定", "apps/web/.postcssrc.json"],
    ["Tailwind の設定", "apps/web/tailwind.config.ts"],
    ["npm の設定", "apps/web/.npmrc"],
    ["環境変数", "apps/web/.env.local"],
    ["Claude Code の設定", ".claude/settings.json"],
    ["Claude Code のフック", ".claude/hooks/check.ts"],
    ["スキルの中のスクリプト", ".claude/skills/verify-mojisashi/drive.mjs"],
    ["スキルの中の TypeScript", ".claude/skills/verify-mojisashi/drive.ts"],
    ["テストが読まない probe", "apps/web/guard-probes/app/note.md"],
    ["ゾーンの外のコード", "apps/web/src/leak.ts"],
    ["ルートに置いた Vitest の設定", "vitest.config.ts"],
    ["ルートに置いた JavaScript", "scripts/run.js"],
    ["ほかの git のフック", ".vite-hooks/pre-push"],
    ["pnpm のフック", ".pnpmfile.mjs"],
    ["npm の設定", ".npmrc"],
    ["守りの届かないアプリ", "apps/api/src/server.ts"],
    ["雛形の JavaScript", "scaffolds/web/evil.js"],
  ])("%s を止める（%s）", (_, file) => {
    expect(fileProblems([...tracked, file])).not.toEqual([]);
  });
});

describe.each(Object.entries(zones))("%s ゾーンの tsconfig", (_, zone) => {
  it("ゾーンのフォルダだけを含む", async () => {
    const config: unknown = JSON.parse(await readFile(new URL(zone.tsconfig, root), "utf8"));
    const types = zone === zones.app ? ["guards/solid-node.ts"] : [];
    expect(config).toMatchObject({ include: [zone.dir.replace(/\/$/, ""), ...types] });
  });
});

it("機能のコードは、ブラウザの型なしでコンパイルする", async () => {
  const config: unknown = JSON.parse(await readFile(new URL(zones.app.tsconfig, root), "utf8"));
  expect(config).toMatchObject({ compilerOptions: { lib: ["ES2023"], types: [] } });
});
