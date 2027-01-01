// Which files the repository may hold (ADR 0007). scripts/check-files.ts runs this before every
// other step of pnpm run check, outside the tools it protects: a vitest.config.* could otherwise
// leave out the test that reads it.
import { zones } from "./zones.ts";

const readAdr0007 = "docs/adr/0007-confine-browser-access.md を読んでください。";

const web = "apps/web/";

// ESLint, Vite+, Vite, PostCSS, pnpm and cf each find their config by name in the root or in the
// app, and several prefer another name to the one that is guarded. So both hold these files only.
const rootFiles = new Set([
  ".github/dependabot.yml",
  ".gitignore",
  ".claude/skills/.gitignore",
  ".node-version",
  ".vite-hooks/pre-commit",
  "AGENTS.md",
  "CLAUDE.md",
  "GLOSSARY.md",
  "README.md",
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "tsconfig.json",
  "tsconfig.base.json",
  "vite.config.ts",
]);
const webFiles = new Set([
  "cloudflare.config.ts",
  "eslint.config.ts",
  "index.html",
  "package.json",
  "tsconfig.json",
  "tsconfig.base.json",
  "tsconfig.app.json",
  "tsconfig.platform.json",
  "tsconfig.shell.json",
  "tsconfig.node.json",
  "vite.config.ts",
]);

// Below those, by kind. JavaScript and .d.ts files are out of reach of the type check and of
// ESLint's zone rules, and a .d.ts can declare a value that does not exist. A folder whose name
// starts with a dot, such as .config/, is where some tools look for config, so only .github/ is
// allowed, file by file. So are Claude Code skills, as Markdown only. scaffolds/ holds the
// template's other apps, which nothing here builds or installs (ADR 0024).
const nestedRootFile = [
  /^docs\/[\w./-]+\.md$/,
  /^scripts\/[\w-]+(\.test)?\.ts$/,
  /^scaffolds\/(?!.*\.d\.ts$)[\w./-]+\.(tsx?|json|html|md)$/,
  /^\.github\/workflows\/[\w-]+\.yml$/,
  /^\.claude\/skills\/[\w-]+\/[\w/-]+\.md$/,
];
const nestedWebFile = [
  /^(?!\.|public\/)(?!.*\.d\.ts$)[\w-]+\/[\w./-]+\.tsx?$/,
  /^(?!\.|public\/)[\w-]+\/[\w./-]+\.(json|md|css|html)$/,
  /^public\/(_headers|robots\.txt|sitemap\.xml|llms\.txt|licenses\.txt|og\.png)$/,
];

const isAllowed = (path: string) =>
  path.startsWith(web)
    ? webFiles.has(path.slice(web.length)) ||
      nestedWebFile.some((pattern) => pattern.test(path.slice(web.length)))
    : rootFiles.has(path) || nestedRootFile.some((pattern) => pattern.test(path));

// Every file under guard-probes/ belongs to a test that reads it.
const claimedProbe = [
  /^guard-probes\/(app|platform)\/tsconfig\.json$/,
  /^guard-probes\/(app|platform)\/(blocked|allowed)\/[\w-]+\.tsx?$/,
  /^guard-probes\/build\/(blocked|allowed|helpers)\/[\w-]+\.(ts|html)$/,
  /^guard-probes\/build\/head\/(blocked|allowed)\/[\w-]+\.html$/,
];

/** Problems with the tracked files: a kind or name not allowed, an unclaimed probe, src/ outside a zone. */
export function fileProblems(tracked: readonly string[]): string[] {
  const dirs = Object.values(zones).map((zone) => zone.dir);
  return tracked.flatMap((path) => {
    if (!isAllowed(path)) {
      return [`${path} は、決めた種類のファイルではありません。${readAdr0007}`];
    }
    const file = path.startsWith(web) ? path.slice(web.length) : "";
    if (file.startsWith("guard-probes/") && !claimedProbe.some((pattern) => pattern.test(file))) {
      return [`${path} は、どのテストも読みません。${readAdr0007}`];
    }
    if (file.startsWith("src/") && !dirs.some((dir) => file.startsWith(dir))) {
      return [`${path} は、どのゾーンにもありません。${readAdr0007}`];
    }
    return [];
  });
}
