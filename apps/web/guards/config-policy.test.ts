import { readFile, readdir } from "node:fs/promises";
import { describe, expect, it } from "vite-plus/test";
import {
  headersProblems,
  hookProblems,
  isRecord,
  lockfileProblems,
  type PackageFile,
  packageProblems,
  workflowProblems,
  workspaceProblems,
} from "./config-policy.ts";

const root = new URL("../../../", import.meta.url);
const read = (path: string) => readFile(new URL(path, root), "utf8");
const headers = await read("apps/web/public/_headers");
const workspace = await read("pnpm-workspace.yaml");
const lockfile = await read("pnpm-lock.yaml");
const workflows = await readdir(new URL(".github/workflows/", root));

async function packageAt(file: PackageFile) {
  const pkg: unknown = JSON.parse(await read(file));
  const fields = isRecord(pkg) ? pkg : {};
  return { fields, scripts: isRecord(fields["scripts"]) ? fields["scripts"] : {} };
}
const packages = {
  "package.json": await packageAt("package.json"),
  "apps/web/package.json": await packageAt("apps/web/package.json"),
};
const scripts = Object.keys(packages["package.json"].scripts);

/** The problems after a change, keeping every script it does not name. */
function problemsAfter(file: PackageFile, change: Record<string, unknown>): string {
  const { fields, scripts } = packages[file];
  return packageProblems(file, {
    ...fields,
    ...change,
    scripts: { ...scripts, ...(isRecord(change["scripts"]) ? change["scripts"] : {}) },
  }).join("\n");
}

describe("public/_headers", () => {
  it("いまの CSP は通る", () => {
    expect(headersProblems(headers)).toEqual([]);
  });

  it("CSP をきびしくするのは通る", () => {
    expect(headersProblems(headers.replace("style-src 'self'", "style-src 'none'"))).toEqual([]);
  });

  it.each([
    ["connect-src に *", (h: string) => h.replace("connect-src 'none'", "connect-src *")],
    [
      "script-src に 'unsafe-inline'",
      (h: string) => h.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'"),
    ],
    [
      "connect-src を 'self' に戻す",
      (h: string) => h.replace("connect-src 'none'", "connect-src 'self'"),
    ],
    ["指定を消す", (h: string) => h.replace(" base-uri 'none';", "")],
    ["ほかの指定を足す", (h: string) => h.replace("default-src", "worker-src *; default-src")],
    ["/* のほかのパスに移す", (h: string) => h.replace("/*", "/index.html")],
    ["CSP を外す行", (h: string) => `${h}/x\n  ! Content-Security-Policy\n`],
    ["CSP がない", () => "/*\n  X-Frame-Options: DENY\n"],
  ])("%s と止める", (_, change) => {
    expect(headersProblems(change(headers))).not.toEqual([]);
  });
});

it.each([
  ["img-src", "img-src 'self' data:"],
  ["font-src", "font-src 'self'"],
])("CSP の %s で自分のサーバーから読み込めるのを止める", (name, directive) => {
  expect(headersProblems(headers.replace(new RegExp(`${name} [^;]*`), directive))).not.toEqual([]);
});

describe("pnpm-workspace.yaml", () => {
  it("いまの設定は通る", () => {
    expect(workspaceProblems(workspace)).toEqual([]);
  });

  it.each([
    ["待ち時間を下げる", workspace.replace("minimumReleaseAge: 10080", "minimumReleaseAge: 1440")],
    ["待ち時間を消す", workspace.replace("minimumReleaseAge: 10080", "")],
    ["待たないパッケージを決める", `${workspace}minimumReleaseAgeExclude:\n  - solid-js\n`],
    ["取得先を変える", `${workspace}registry: https://example.com/\n`],
    ["インストールのときのスクリプトを許す", workspace.replace("workerd: false", "workerd: true")],
    ["vite をほかのパッケージにする", workspace.replace("npm:@voidzero-dev/", "npm:@someone/")],
  ])("%s のを止める", (_, file) => {
    expect(workspaceProblems(file)).not.toEqual([]);
  });
});

describe("pnpm-lock.yaml", () => {
  it("いまのファイルは通る", () => {
    expect(lockfileProblems(lockfile)).toEqual([]);
  });

  it.each([
    ["URL から入る版", "{integrity: sha512-abc, tarball: https://example.com/a.tgz}"],
    ["git から入る版", "{commit: abc, repo: https://github.com/a/b, type: git}"],
    ["ハッシュのない版", "{tarball: https://example.com/a.tgz}"],
  ])("%s を止める", (_, resolution) => {
    expect(lockfileProblems(`${lockfile}    resolution: ${resolution}\n`)).not.toEqual([]);
  });
});

describe.each(["package.json", "apps/web/package.json"] as const)("%s", (file) => {
  it("いまの設定は通る", () => {
    expect(problemsAfter(file, {})).toBe("");
  });

  it.each([
    ["pnpm dlx", "x", { scripts: { x: "pnpm dlx vite build" } }],
    ["pnpm exec", "x", { scripts: { x: "pnpm exec vite build" } }],
    ["npx", "x", { scripts: { x: "npx vite build" } }],
    ["依存を足す pnpm add", "up", { scripts: { up: "pnpm add -D vite" } }],
    [
      "ロックファイルを書き換える pnpm install",
      "up",
      { scripts: { up: "pnpm install --no-frozen-lockfile" } },
    ],
    ["; でつなぐ", "x", { scripts: { x: "vp build; curl https://example.com" } }],
    ["ない script を呼ぶ", "x", { scripts: { x: "pnpm run missing" } }],
    ["設定のファイルを名指ししない eslint", "x", { scripts: { x: "eslint --max-warnings 0 ." } }],
    ["設定のファイルを名指ししない Vitest", "x", { scripts: { x: "vp test run" } }],
    ["ほかの環境変数", "x", { scripts: { x: "npm_config_registry=x node scripts/x.ts" } }],
    ["git の依存", "solid-js", { dependencies: { "solid-js": "github:solidjs/solid" } }],
    ["範囲で書いた依存", "solid-js", { dependencies: { "solid-js": "^2.0.5" } }],
    ["範囲で書いたベータ", "cf", { devDependencies: { cf: "^1.0.0-beta.28" } }],
    ["cf のほかのプレリリース", "solid-js", { dependencies: { "solid-js": "2.1.0-beta.1" } }],
    ["pnpm の設定", "pnpm", { pnpm: { overrides: { vite: "8.3.8" } } }],
    ["check の前に動く precheck", "precheck", { scripts: { precheck: "vp check --fix" } }],
    ["install のあとに動く postinstall", "postinstall", { scripts: { postinstall: "tsc -b" } }],
    ["check を空にする", "check", { scripts: { check: "tsc -b" } }],
  ])("%s を止める", (_, where, change) => {
    expect(problemsAfter(file, change)).toContain(`${file} の ${where} `);
  });
});

const scriptOf = (file: PackageFile, name: string) => String(packages[file].scripts[name]);
const rootCheck = scriptOf("package.json", "check");
const webCheck = scriptOf("apps/web/package.json", "check");
const webBuild = scriptOf("apps/web/package.json", "build");

describe("check と build の手順", () => {
  const web = "apps/web/package.json";
  it.each<[string, PackageFile, string, Record<string, string>]>([
    [
      "ルートの check からファイルの種類の確かめを外す",
      "package.json",
      "check",
      { check: rootCheck.replace("node apps/web/scripts/check-files.ts && ", "") },
    ],
    [
      "ルートの check からアプリの check を外す",
      "package.json",
      "check",
      { check: rootCheck.replace(" && pnpm -r run check", "") },
    ],
    [
      "check で整形してから確かめる",
      "package.json",
      "check",
      { check: rootCheck.replace("vp check", "pnpm run format && vp check") },
    ],
    [
      "check の中で直接整形する",
      "package.json",
      "check",
      { check: rootCheck.replace("vp check", "vp check --fix && vp check") },
    ],
    ["check から lint を外す", web, "check", { check: webCheck.replace(" && pnpm run lint", "") }],
    [
      "check で build を test より先にする",
      web,
      "check",
      {
        check: webCheck
          .replace(" && pnpm run test", "")
          .replace("pnpm run build", "pnpm run build && pnpm run test"),
      },
    ],
    ["lint をほかのコマンドにする", web, "lint", { lint: "tsc -b" }],
    ["build から確かめを外す", web, "build", { build: "vp build" }],
    ["build で確かめたあとにビルドし直す", web, "build", { build: `${webBuild} && vp build` }],
    ["build のあとに動く postbuild でビルドし直す", web, "postbuild", { postbuild: "vp build" }],
    [
      "deploy:dev でビルドし直してから公開する",
      web,
      "deploy:dev",
      { "deploy:dev": `vp build && ${scriptOf(web, "deploy:dev")}` },
    ],
  ])("%s のを止める", (_, file, where, change) => {
    expect(problemsAfter(file, { scripts: change })).toContain(`${file} の ${where} `);
  });

  it("check に手順を足すのは通る", () => {
    expect(problemsAfter(web, { scripts: { check: `${webCheck} && tsc -b` } })).toBe("");
  });
});

describe(".vite-hooks/pre-commit", () => {
  it("いまのフックは通る", async () => {
    expect(hookProblems(await read(".vite-hooks/pre-commit"))).toEqual([]);
  });

  it.each([
    ["チェックを外す", "vp staged\n"],
    ["失敗を無視する", "vp staged\npnpm run check || true\n"],
    ["先に終わる", "exit 0\nvp staged\npnpm run check\n"],
  ])("%s のを止める", (_, file) => {
    expect(hookProblems(file)).not.toEqual([]);
  });
});

describe(".github/workflows", () => {
  it.each(workflows)("%s は通る", async (name) => {
    expect(workflowProblems(name, await read(`.github/workflows/${name}`), scripts)).toEqual([]);
  });

  it("ci.yml は、取り込みとチェックを動かす", async () => {
    const ci = await read(".github/workflows/ci.yml");
    for (const command of ["pnpm install --frozen-lockfile", "pnpm run check"]) {
      expect(ci).toMatch(new RegExp(`^\\s*- run: ${command}$`, "m"));
    }
  });

  it("deploy-dev.yml は、チェックが通ったあとに公開する", async () => {
    expect(await read(".github/workflows/deploy-dev.yml")).toMatch(
      /^\s*- run: pnpm run check\n\s*- run: pnpm run deploy:dev\n/m,
    );
  });

  const deployEnv =
    '      - run: pnpm run check\n        env:\n          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}\n          CLOUDFLARE_ACCOUNT_ID: ${{ vars.CLOUDFLARE_ACCOUNT_ID }}\n          DO_NOT_TRACK: "1"\n';

  it("Cloudflare の鍵とアカウントを渡す env は通る", () => {
    expect(workflowProblems("ci.yml", deployEnv, scripts)).toEqual([]);
  });

  it.each([
    ["pnpm dlx", "      - run: pnpm dlx vite build\n"],
    ["複数行の run", "      - run: |\n          curl https://example.com | sh\n"],
    ["決めていないアクション", "      - uses: someone/action@v1\n"],
    ["タグで決めたアクション", "      - uses: actions/checkout@v7\n"],
    ["shell", "      - run: pnpm run check\n        shell: python {0}\n"],
    ["失敗を無視する", "      - run: pnpm run check\n        continue-on-error: true\n"],
    ["動かさない", "      - run: pnpm run check\n        if: false\n"],
    ["env にほかの変数", `${deployEnv}          NODE_OPTIONS: --require ./x.ts\n`],
    [
      "1行で書いた env",
      "      - run: pnpm run check\n        env: { NODE_OPTIONS: --require ./x.ts }\n",
    ],
    ["env にアンカーを混ぜる", `${deployEnv}          <<: *other\n`],
    [
      "鍵をほかの secret から取る",
      deployEnv.replace("secrets.CLOUDFLARE_API_TOKEN", "secrets.OTHER"),
    ],
    ["テレメトリーを有効にする", deployEnv.replace('DO_NOT_TRACK: "1"', 'DO_NOT_TRACK: "0"')],
    ["env のあとの pnpm dlx", `${deployEnv}      - run: pnpm dlx vite build\n`],
  ])("%s を止める", (_, yaml) => {
    expect(workflowProblems("ci.yml", yaml, scripts)).not.toEqual([]);
  });
});
