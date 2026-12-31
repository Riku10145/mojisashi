// Checks over the files that configure the guards. Each returns the problems it found; an empty list
// means the file is allowed. They are allowlists or floors, so tightening never needs an edit here.

const readAdr0003 = "docs/adr/0003-prefer-mechanical-guards.md を読んでください。";
const readAdr0007 = "docs/adr/0007-confine-browser-access.md を読んでください。";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

// ---- CSP: public/_headers may be stricter than this, never looser. --------------------------------

/** Each directive with every source it may hold. A directive not listed here may not appear. */
export const cspFloor: ReadonlyMap<string, readonly string[]> = new Map([
  ["default-src", ["'none'"]],
  ["script-src", ["'self'"]],
  ["style-src", ["'self'"]],
  // The page shows no image and loads no font. CSS that picks an image per bit of the 文章 would
  // otherwise send it to our own server, one request per bit.
  ["img-src", ["'none'"]],
  ["font-src", ["'none'"]],
  ["connect-src", ["'none'"]],
  ["object-src", ["'none'"]],
  ["base-uri", ["'none'"]],
  ["form-action", ["'none'"]],
  ["frame-ancestors", ["'none'"]],
  // Trusted Types: innerHTML, document.write and script.src refuse plain strings.
  ["require-trusted-types-for", ["'script'"]],
  ["trusted-types", ["'none'"]],
]);

function policyProblems(policy: string): string[] {
  const directives = new Map<string, string[]>();
  for (const part of policy.split(";")) {
    const [name = "", ...sources] = part.trim().split(/\s+/);
    if (name !== "") {
      directives.set(name.toLowerCase(), sources);
    }
  }
  const problems: string[] = [];
  // Leaving a directive out falls back to default-src or to no limit at all.
  for (const name of cspFloor.keys()) {
    if (!directives.has(name)) {
      problems.push(`CSP に ${name} がありません`);
    }
  }
  for (const [name, sources] of directives) {
    const allowed = cspFloor.get(name);
    if (allowed === undefined) {
      problems.push(`CSP の ${name} は決めた指定にありません`);
      continue;
    }
    for (const source of sources) {
      // 'none' alone is the strictest value any source list can take.
      if (!allowed.includes(source) && !(source === "'none'" && sources.length === 1)) {
        problems.push(`CSP の ${name} に ${source} は入れられません`);
      }
    }
  }
  return problems;
}

/** Problems with a Cloudflare _headers file: every page needs a CSP no looser than cspFloor. */
export function headersProblems(file: string): string[] {
  const problems: string[] = [];
  let path: string | undefined;
  let coversEveryPage = false;
  for (const line of file.split("\n")) {
    if (line.trim() === "" || line.trim().startsWith("#")) {
      continue;
    }
    if (!/^\s/.test(line)) {
      path = line.trim();
      continue;
    }
    const header = /^\s+(!\s*)?([\w-]+)\s*:?\s*(.*)$/.exec(line);
    if (header?.[1] !== undefined) {
      // Cloudflare removes a header for the path with "! Name".
      problems.push(`_headers の ${line.trim()} でヘッダーを外せません。${readAdr0007}`);
    } else if (header?.[2]?.toLowerCase() === "content-security-policy") {
      problems.push(
        ...policyProblems(header[3] ?? "").map((problem) => `${problem}。${readAdr0007}`),
      );
      coversEveryPage ||= path === "/*";
    }
  }
  if (!coversEveryPage) {
    problems.push(`_headers に、/* の Content-Security-Policy がありません。${readAdr0007}`);
  }
  return problems;
}

// ---- pnpm-workspace.yaml and pnpm-lock.yaml: the wait never shrinks, and packages come from npm. ---

/** 7 days, in the minutes pnpm counts in. */
export const minimumReleaseAgeFloor = 10_080;

const version = String.raw`\d+\.\d+\.\d+`;
// Every line the file may hold. minimumReleaseAgeExclude, a registry or a build script that runs on
// install has no line here.
const workspaceLines = [
  /^packages:$/,
  /^ {2}- (apps|packages)\/\*$/,
  /^requiredScripts:$/,
  /^ {2}- check$/,
  /^catalog:$/,
  new RegExp(`^ {2}[\\w@/-]+: ${version}$`),
  /^minimumReleaseAge: \d+$/,
  /^allowBuilds:$/,
  /^ {2}[\w@/-]+: false$/,
  /^strictPeerDependencies: true$/,
  /^verifyDepsBeforeRun: false$/,
  /^overrides:$/,
  new RegExp(`^ {2}vite@\\*: npm:@voidzero-dev/vite-plus-core@${version}$`),
  new RegExp(`^ {2}vitest@\\*: ${version}$`),
  // Which skills of an installed package an agent may read (.claude/skills/.gitignore).
  /^permissions:$/,
  /^ {2}("@solidjs\/web"|solid-js):$/,
  /^ {4}skills:( false)?$/,
  /^ {6}- (solid-2\.0|solid-2\.0-cheatsheet|reactivity-diagnostics)$/,
];

export function workspaceProblems(file: string): string[] {
  const lines = file.split("\n").filter((line) => line.trim() !== "" && !/^\s*#/.test(line));
  const problems = lines
    .filter((line) => !workspaceLines.some((allowed) => allowed.test(line)))
    .map((line) => `pnpm-workspace.yaml の「${line}」は使えません。${readAdr0007}`);
  const ages = lines.flatMap((line) => /^minimumReleaseAge: (\d+)$/.exec(line)?.[1] ?? []);
  if (ages.length !== 1 || Number(ages[0]) < minimumReleaseAgeFloor) {
    problems.push(
      `pnpm-workspace.yaml の minimumReleaseAge は ${String(minimumReleaseAgeFloor)} 以上にします。${readAdr0007}`,
    );
  }
  return problems;
}

/** Every package resolves to a hash alone, which is how pnpm writes one from the npm registry. */
export function lockfileProblems(file: string): string[] {
  const resolutions = file.split("\n").filter((line) => /^\s*resolution:/.test(line));
  return resolutions.length === 0
    ? [`pnpm-lock.yaml に resolution がありません。${readAdr0007}`]
    : resolutions
        .filter((line) => !/^ {4}resolution: \{integrity: sha512-[\w+/=]+\}$/.test(line))
        .map(
          (line) =>
            `pnpm-lock.yaml の「${line.trim()}」は、npm のレジストリから入りません。${readAdr0007}`,
        );
}

// ---- Commands: package.json scripts, the git hook and workflows run only these programs. -----------

// A command not listed fails, so pnpm dlx, pnpm exec, npx, ; and | need no names of their own.
const programs: readonly RegExp[] = [
  /^vp (dev|build)$/,
  /^vp check (--deny-warnings|--fix)$/,
  /^vp config --no-agent$/,
  /^vp run -r build$/,
  /^tsc (-b|--noEmit)$/,
  // ESLint and Vitest prefer a .js config they find to the guarded one, so the command names it.
  /^eslint --config eslint\.config\.ts --max-warnings 0 \.$/,
  /^vp test run --config vite\.config\.ts$/,
  /^(NODE_ENV=production )?node (apps\/web\/)?scripts\/[a-z-]+\.ts$/,
  /^node scripts\/apps\.ts (dev|scaffold)$/,
  /^pnpm install --frozen-lockfile$/,
  /^pnpm -r run check$/,
  // Deploys an environment of cloudflare.config.ts from dist/ without building (ADR 0009).
  /^node scripts\/cloudflare-output\.ts [a-z]+$/,
  /^cf deploy --prebuilt --mode [a-z]+$/,
  /^pnpm --filter @product\/web run deploy:dev$/,
];

const partsOf = (command: string) => command.split("&&").map((part) => part.trim());

/** Each &&-separated part must be a listed program, or pnpm run with a script in package.json. */
export function commandProblems(
  where: string,
  command: string,
  scripts: readonly string[],
): string[] {
  return partsOf(command)
    .filter((part) => {
      const script = /^pnpm run ([\w:-]+)$/.exec(part)?.[1];
      return script === undefined
        ? !programs.some((program) => program.test(part))
        : !scripts.includes(script);
    })
    .map((part) => `${where} の「${part}」は、決めたコマンドではありません。${readAdr0007}`);
}

/** What one package.json has to hold besides allowed commands. */
type PackagePolicy = {
  keys: readonly string[];
  /** The parts each script holds, in order. The hook and CI run only the root's `pnpm run check`,
   * so dropping or rewriting a step turns it off with every command still allowed. */
  steps: ReadonlyMap<string, readonly string[]>;
  /** The parts that may sit in one script only, once, by that script's name. */
  soleParts: ReadonlyMap<string, string | undefined>;
};

const commonKeys = ["name", "private", "type", "scripts", "dependencies", "devDependencies"];

export const packagePolicies = {
  "package.json": {
    keys: [...commonKeys, "packageManager"],
    steps: new Map([
      [
        "check",
        [
          "node apps/web/scripts/check-files.ts",
          "vp check --deny-warnings",
          "tsc --noEmit",
          "vp test run --config vite.config.ts",
          "pnpm -r run check",
        ],
      ],
    ]),
    // The formatter would rewrite files before vp check reads them. `pnpm run format` reaches it
    // from any script, so no script may hold it.
    soleParts: new Map([
      ["vp check --fix", "format"],
      ["pnpm run format", undefined],
    ]),
  },
  "apps/web/package.json": {
    keys: commonKeys,
    steps: new Map([
      ["check", ["pnpm run typecheck", "pnpm run lint", "pnpm run test", "pnpm run build"]],
      ["typecheck", ["tsc -b"]],
      ["lint", ["eslint --config eslint.config.ts --max-warnings 0 ."]],
      ["test", ["vp test run --config vite.config.ts"]],
      [
        "build",
        [
          "vp build",
          "NODE_ENV=production node scripts/prerender.ts",
          "NODE_ENV=production node scripts/verify-dist.ts",
        ],
      ],
    ]),
    // A second vp build replaces the dist/ that verify-dist checked.
    soleParts: new Map([
      ["vp build", "build"],
      ["vp check --fix", undefined],
    ]),
  },
} as const satisfies Record<string, PackagePolicy>;

export type PackageFile = keyof typeof packagePolicies;

/** The parts of wanted that parts does not hold in that order. Other parts may come between. */
function missingInOrder(parts: readonly string[], wanted: readonly string[]): string[] {
  const missing: string[] = [];
  let from = 0;
  for (const part of wanted) {
    const at = parts.indexOf(part, from);
    if (at === -1) {
      missing.push(part);
    } else {
      from = at + 1;
    }
  }
  return missing;
}

function stepProblems(
  file: string,
  { steps }: PackagePolicy,
  scripts: Record<string, unknown>,
): string[] {
  return [...steps].flatMap(([name, parts]) => {
    const command = scripts[name];
    return missingInOrder(typeof command === "string" ? partsOf(command) : [], parts).map(
      (part) => `${file} の ${name} に「${part}」が、決めた順で入っていません。${readAdr0003}`,
    );
  });
}

function scriptProblems(
  file: string,
  { soleParts }: PackagePolicy,
  name: string,
  command: string,
  scripts: readonly string[],
): string[] {
  const problems = commandProblems(`${file} の ${name}`, command, scripts);
  // pnpm runs pre<name> and post<name> around <name>, out of sight of check. prepare is the hook
  // pnpm install runs.
  const lifecycle = /^(?:pre|post)(.*)$/.exec(name);
  if (lifecycle !== null && (scripts.includes(lifecycle[1] ?? "") || name !== "prepare")) {
    problems.push(
      `${file} の ${name} は、ほかの script の前かあとに、check に並ばずに動きます。${readAdr0003}`,
    );
  }
  const parts = partsOf(command);
  for (const [part, home] of soleParts) {
    if (parts.filter((each) => each === part).length > (name === home ? 1 : 0)) {
      const where = home === undefined ? "どの script にも書けません" : `${home} にだけ1度書けます`;
      problems.push(
        `${file} の ${name} の「${part}」は使えません。「${part}」は、${where}。${readAdr0003}`,
      );
    }
  }
  return problems;
}

const pinnedDependency = /^\d+\.\d+\.\d+$/;
// cf is in beta, so its prerelease is allowed (ADR 0006). Every other package stays on a release.
const prereleaseDependencies = ["cf"];
const pinnedPrerelease = /^\d+\.\d+\.\d+-[0-9A-Za-z.-]+$/;

/** A package.json: known fields, exact versions from the registry, and allowed commands. */
export function packageProblems(file: PackageFile, pkg: unknown): string[] {
  if (!isRecord(pkg)) {
    return [`${file} が読めません`];
  }
  const policy: PackagePolicy = packagePolicies[file];
  const problems = Object.keys(pkg)
    .filter((key) => !policy.keys.includes(key))
    .map((key) => `${file} の ${key} は使えません。${readAdr0007}`);
  const { packageManager = "pnpm@0.0.0" } = pkg;
  if (typeof packageManager !== "string" || !/^pnpm@\d+\.\d+\.\d+$/.test(packageManager)) {
    problems.push(`${file} の packageManager は pnpm の版にします。${readAdr0007}`);
  }
  for (const field of ["dependencies", "devDependencies"]) {
    const dependencies = pkg[field];
    for (const [name, wanted] of Object.entries(isRecord(dependencies) ? dependencies : {})) {
      const allowed =
        typeof wanted === "string" &&
        (pinnedDependency.test(wanted) ||
          (prereleaseDependencies.includes(name) && pinnedPrerelease.test(wanted)));
      if (!allowed) {
        problems.push(`${file} の ${name} は npm の版を1つに決めて書きます。${readAdr0007}`);
      }
    }
  }
  const scripts = isRecord(pkg["scripts"]) ? pkg["scripts"] : {};
  for (const [name, command] of Object.entries(scripts)) {
    problems.push(
      ...(typeof command === "string"
        ? scriptProblems(file, policy, name, command, Object.keys(scripts))
        : [`${file} の ${name} が読めません`]),
    );
  }
  problems.push(...stepProblems(file, policy, scripts));
  return problems;
}

// Another action runs code that the release age and pnpm-lock.yaml never see. Dependabot moves the
// commit, so any full commit of these passes and a tag does not (ADR 0024).
const pinnedAction = /^(actions\/checkout|actions\/setup-node|pnpm\/action-setup)@[0-9a-f]{40}$/;

// Keys that change what interprets run:, where it runs, or whether a failure counts.
const workflowControlKeys = [
  "shell",
  "if",
  "continue-on-error",
  "env",
  "working-directory",
  "defaults",
];
// An env: block may hold these lines only, each exactly: the Cloudflare account cf deploys to, and
// cf's telemetry turned off. Any other variable, such as NODE_OPTIONS or npm_config_*, changes how a
// command runs.
const workflowEnv = [
  "CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}",
  "CLOUDFLARE_ACCOUNT_ID: ${{ vars.CLOUDFLARE_ACCOUNT_ID }}",
  'DO_NOT_TRACK: "1"',
];

function yamlEntriesOf(yaml: string): { key: string; value: string }[] {
  return yaml
    .split("\n")
    .map((line) => /^\s*(?:-\s+)?([\w-]+):\s*(.*?)\s*(?:#.*)?$/.exec(line))
    .filter((match) => match !== null)
    .map(([, key = "", value = ""]) => ({ key, value }));
}

function runProblems(where: string, value: string, scripts: readonly string[]): string[] {
  return /^[|>]/.test(value)
    ? [`${where} の複数行の run は使えません。${readAdr0007}`]
    : commandProblems(where, value, scripts);
}

/** Each line inside an env: block that is not in workflowEnv, and the lines outside every block. */
function splitEnvBlocks(where: string, yaml: string): { problems: string[]; outside: string } {
  const problems: string[] = [];
  const outside: string[] = [];
  let envColumn: number | undefined;
  for (const line of yaml.split("\n")) {
    const content = line.trim();
    const skipped = content === "" || content.startsWith("#");
    if (envColumn !== undefined && (skipped || line.search(/\S/) > envColumn)) {
      if (!skipped && !workflowEnv.includes(content)) {
        problems.push(`${where} の env の「${content}」は使えません。${readAdr0007}`);
      }
      continue;
    }
    envColumn = /^\s*(?:-\s+)?(?=env:\s*(?:#.*)?$)/.exec(line)?.[0].length;
    if (envColumn === undefined) {
      outside.push(line);
    }
  }
  return { problems, outside: outside.join("\n") };
}

/**
 * A workflow: every run: line is an allowed command, every uses: a pinned action, and every line of
 * an env: block one of workflowEnv.
 */
export function workflowProblems(
  where: string,
  yaml: string,
  scripts: readonly string[],
): string[] {
  const { problems, outside } = splitEnvBlocks(where, yaml);
  return [
    ...problems,
    ...yamlEntriesOf(outside).flatMap(({ key, value }) => {
      if (key === "run") {
        return runProblems(where, value, scripts);
      }
      if (key === "uses" && !pinnedAction.test(value)) {
        return [`${where} の ${value} は、決めたアクションではありません。${readAdr0007}`];
      }
      return workflowControlKeys.includes(key)
        ? [`${where} の ${key}: は使えません。${readAdr0007}`]
        : [];
    }),
  ];
}

/** The pre-commit hook: format what is staged, then the whole check. */
export function hookProblems(file: string): string[] {
  return file.trim() === "vp staged\npnpm run check"
    ? []
    : [
        `.vite-hooks/pre-commit は「vp staged」と「pnpm run check」の2行だけにします。${readAdr0003}`,
      ];
}
