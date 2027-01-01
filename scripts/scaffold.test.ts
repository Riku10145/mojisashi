import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempDisposableSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect, it, onTestFinished } from "vite-plus/test";

const cli = join(import.meta.dirname, "apps.ts");

function runScaffold(name: string, files: Record<string, string>) {
  const project = mkdtempDisposableSync(join(tmpdir(), "scaffold-"));
  onTestFinished(() => project.remove());
  const path = (file: string) => join(project.path, file);
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(dirname(path(file)), { recursive: true });
    writeFileSync(path(file), content);
  }
  const { status, stderr } = spawnSync(process.execPath, [cli, "scaffold", name], {
    cwd: project.path,
    env: { ...process.env, PATH: "" },
    encoding: "utf8",
  });
  return {
    status,
    stderr,
    read: (file: string) => readFileSync(path(file), "utf8"),
    exists: (file: string) => existsSync(path(file)),
  };
}

it("インストールに失敗しても展開したコードと再開手順を残す", () => {
  const { status, stderr, read, exists } = runScaffold("web", {
    "scaffolds/web/package.json": "{}",
    "scaffolds/web/index.html": "<main>Hello</main>",
    "scaffolds/web/dist/index.html": "",
    "pnpm-workspace.yaml": "packages:\n  - scaffolds/*\n",
    "README.md": "# My project\n",
  });

  expect(status).toBe(1);
  expect(stderr).toMatch(/pnpm install.*pnpm run check/);
  expect(read("apps/web/index.html")).toBe("<main>Hello</main>");
  expect(exists("apps/web/dist")).toBe(false);
  expect(read("README.md")).toBe("# My project\n");
  expect(read("pnpm-workspace.yaml")).not.toContain("scaffolds/*");
});

it("型紙のREADMEは見出しと紹介文だけを開発手順に置き換える", () => {
  const { read } = runScaffold("web", {
    "scaffolds/web/package.json": "{}",
    "scaffolds/README.md": "# 開発手順\n\n## 起動する\n\n手順\n",
    "pnpm-workspace.yaml": "packages:\n  - scaffolds/*\n",
    "README.md": "# Template-Repository\n\n型紙の紹介文\n\n## 基本方針\n\n方針\n",
  });

  expect(read("README.md")).toBe("# 開発手順\n\n## 起動する\n\n手順\n\n## 基本方針\n\n方針\n");
});

it.each([
  ["web", "apps/web"],
  ["mobile", "apps/mobile"],
  ["api", "apps/api"],
  ["api", "packages/contracts"],
  ["api", "packages/api-client"],
])("scaffold %s は %s があれば何も変更しない", (name, existing) => {
  const workspace = "packages:\n  - scaffolds/*\n";
  const { status, stderr, read, exists } = runScaffold(name, {
    "scaffolds/web/package.json": "{}",
    "scaffolds/mobile/package.json": "{}",
    "scaffolds/api/package.json": "{}",
    "scaffolds/contracts/package.json": "{}",
    "scaffolds/api-client/package.json": "{}",
    [`${existing}/package.json`]: '{"name":"existing"}',
    "pnpm-workspace.yaml": workspace,
  });

  expect(status).toBe(1);
  expect(stderr).toContain(existing);
  expect(read(`${existing}/package.json`)).toBe('{"name":"existing"}');
  expect(read("pnpm-workspace.yaml")).toBe(workspace);
  for (const target of ["apps/api", "packages/contracts", "packages/api-client"]) {
    expect(exists(target)).toBe(target === existing);
  }
});
