import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite-plus";
import { templatePackages } from "./scripts/scaffold.ts";

const workspace = readFileSync(new URL("./pnpm-workspace.yaml", import.meta.url), "utf8");
const inactive = templatePackages.test(workspace) ? [] : ["scaffolds/**"];

export default defineConfig({
  fmt: {
    // guard-probes/build/ holds pages that break the rules on purpose, byte for byte.
    ignorePatterns: ["pnpm-lock.yaml", "**/*.md", ...inactive],
    sortImports: { newlinesBetween: false },
  },
  lint: {
    // guard-probes/ breaks the rules on purpose; apps/web/guards/probes.test.ts lints it.
    ignorePatterns: ["apps/web/guard-probes/**", ...inactive],
  },
  test: {
    include: ["scripts/**/*.test.ts"],
  },
  staged: {
    "*": (files) => {
      const diff = execFileSync("git", ["diff", "--name-only", "-z"], { encoding: "utf8" });
      const unstaged = new Set(diff.split("\0").map((file) => resolve(file)));
      const groups = Map.groupBy(files, (file) => (unstaged.has(resolve(file)) ? "" : "--fix"));

      return Array.from(groups, ([fix, paths]) => {
        const args = paths.map((path) => `'${path.replaceAll("'", `'"'"'`)}'`);
        return `vp check --deny-warnings --no-error-on-unmatched-pattern ${fix} ${args.join(" ")}`;
      });
    },
  },
});
