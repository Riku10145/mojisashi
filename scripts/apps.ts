import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { scaffold } from "./scaffold.ts";

const apps = [
  { name: "web", paths: ["apps/web"] },
  { name: "mobile", paths: ["apps/mobile"] },
  { name: "api", paths: ["apps/api", "packages/contracts", "packages/api-client"] },
];

function run(command: string, args: string[], recovery: string) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} に失敗しました。${recovery}`);
  }
}

function main([command, name, ...extra]: string[]) {
  const app = apps.find((app) => app.name === name);
  if (extra.length || (name !== undefined && !app)) {
    throw new Error("web、mobile、api のいずれか1つを指定してください。");
  }

  if (command === "dev") {
    const filter = app ? `./apps/${app.name}` : "./apps/*";
    const targets = app ? [app] : apps;
    if (!targets.some(({ name }) => existsSync(`apps/${name}/package.json`))) {
      throw new Error(`先に pnpm run scaffold ${app?.name ?? "web"} でアプリを追加してください。`);
    }
    run(
      "vp",
      ["run", "--parallel", "--filter", filter, "--fail-if-no-match", "dev"],
      "pnpm install と起動ログを確認してください。",
    );
    return;
  }

  if (command !== "scaffold" || !app) {
    throw new Error("使い方: pnpm run scaffold <web|mobile|api>");
  }
  scaffold(app.paths);
  run(
    "pnpm",
    ["install", "--no-frozen-lockfile"],
    "生成したファイルは残しています。pnpm install の後に pnpm run check を実行してください。",
  );
  run(
    "pnpm",
    ["run", "check"],
    "生成したファイルは残しています。問題を修正し、pnpm run check を再実行してください。",
  );
  console.info(`追加完了: ${app.paths.join(", ")}\n起動: pnpm run dev ${app.name}`);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
