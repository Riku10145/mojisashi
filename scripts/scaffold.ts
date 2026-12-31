import { cpSync, existsSync, lstatSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

export const templatePackages = /^  - scaffolds\/\*$/m;
const productPackages = "  - apps/*\n  - packages/*";
const generated = new Set(["node_modules", "dist", "coverage", ".vite", ".expo", ".DS_Store"]);

function sourceFor(destination: string) {
  return join("scaffolds", basename(destination));
}

export function scaffold(paths: string[]) {
  for (const path of paths) {
    const parent = lstatSync(dirname(path), { throwIfNoEntry: false });
    if (parent && !parent.isDirectory()) {
      throw new Error(`${dirname(path)} は通常のディレクトリではありません。`);
    }
    if (lstatSync(path, { throwIfNoEntry: false })) {
      throw new Error(`${path} は既に存在します。何も変更していません。`);
    }
    if (!existsSync(join(sourceFor(path), "package.json"))) {
      throw new Error(`${sourceFor(path)} にアプリ雛形がありません。`);
    }
  }

  const workspace = readFileSync("pnpm-workspace.yaml", "utf8");
  const first = templatePackages.test(workspace);
  if (!first && !workspace.replaceAll("\r\n", "\n").includes(productPackages)) {
    throw new Error("pnpm-workspace.yaml の packages を確認してください。");
  }

  const readme = first && existsSync("README.md") ? readFileSync("README.md", "utf8") : "";
  const intro = /^# Template-Repository\r?\n[\s\S]*?(?=\n## |$)/;
  const guide = intro.test(readme) ? readFileSync("scaffolds/README.md", "utf8") : undefined;

  try {
    for (const path of paths) {
      cpSync(sourceFor(path), path, {
        recursive: true,
        force: false,
        errorOnExist: true,
        filter(source) {
          const name = basename(source);
          return !generated.has(name) && (!name.startsWith(".env") || name === ".env.example");
        },
      });
    }
    if (first) {
      writeFileSync("pnpm-workspace.yaml", workspace.replace(templatePackages, productPackages));
    }
    if (guide)
      writeFileSync(
        "README.md",
        readme.replace(intro, () => guide),
      );
  } catch (error) {
    throw new Error(
      `展開に失敗しました。${error}\n${paths.join(", ")} と scaffolds/ の差分を確認し、scaffolds/README.md の復旧手順に従ってください。`,
    );
  }
}
