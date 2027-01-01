import { readFile } from "node:fs/promises";
import { resolveAndParseConfig } from "@cloudflare/config";
import { describe, expect, it } from "vite-plus/test";
import config, { environments } from "../cloudflare.config.ts";
import { pages } from "../scripts/pages.ts";
import { isRecord } from "./config-policy.ts";

const production = "mojisashi.app";
const headers = await readFile(new URL("../public/_headers", import.meta.url), "utf8");

describe.each([...environments])("cloudflare.config.ts の %s", (mode, environment) => {
  it("静的なファイルだけを、決めたドメインだけで返す", async () => {
    const parsed = await resolveAndParseConfig(config, { isPreview: false, mode });
    if (!parsed.success) {
      throw parsed.error;
    }
    // _headers, and so the CSP, does not apply to what a Worker script returns (ADR 0009). The
    // compatibility date only changes how a script runs.
    expect({ ...parsed.data.worker, compatibilityDate: undefined }).toEqual({
      name: environment.worker,
      domains: [environment.domain],
      workersDev: false,
      previewUrls: false,
    });
    expect(parsed.data.containers).toEqual([]);
  });
});

/** Each header in _headers as [URL pattern of its rule, header name in lower case, value]. */
function headerRules(text: string): [string, string, string][] {
  let pattern = "";
  return text.split("\n").flatMap((line): [string, string, string][] => {
    if (!/^\s/.test(line)) {
      pattern = line;
      return [];
    }
    const header = /^\s+([\w-]+):\s*(.*?)\s*$/.exec(line);
    return header === null ? [] : [[pattern, (header[1] ?? "").toLowerCase(), header[2] ?? ""]];
  });
}

function rulesFor(name: string): [string, string][] {
  return headerRules(headers)
    .filter(([, header]) => header === name)
    .map(([pattern, , value]) => [pattern, value]);
}

it("noindex は、本番ではない環境のホスト名だけに付ける", () => {
  // Production and dev publish the same _headers, so a noindex under /* would take mojisashi.app
  // out of search.
  const hidden = [...environments.values()]
    .filter(({ domain }) => domain !== production)
    .map(({ domain }): [string, string] => [`https://${domain}/*`, "noindex"]);
  expect(rulesFor("x-robots-tag")).toEqual(hidden);
});

it("HTML だけは Cloudflare に書き換えさせず、ハッシュの入った JS と CSS は1年残す", () => {
  // Cloudflare injects its RUM script into HTML unless the response has no-transform, which also
  // stops compression. So only the pages get it, and JS and CSS stay compressed (ADR 0010, 0020).
  // Every name under /assets/ carries a content hash, which verify-dist.ts checks, so a browser
  // may keep those files without asking again (ADR 0019).
  expect(rulesFor("cache-control")).toEqual([
    ...pages.map(({ path }) => [path, "public, max-age=0, must-revalidate, no-transform"]),
    ["/assets/*", "public, max-age=31536000, immutable"],
  ]);
});

const buildOutputPackages = ["@cloudflare/build-output-utils", "@cloudflare/config"];

async function versionsIn(path: string, field: string): Promise<unknown[]> {
  const pkg: unknown = JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
  const dependencies = isRecord(pkg) ? pkg[field] : undefined;
  return buildOutputPackages.map((name) =>
    isRecord(dependencies) ? dependencies[name] : undefined,
  );
}

it("Build Output を書く @cloudflare/* は、cf と同じ版にする", async () => {
  // scripts/cloudflare-output.ts writes the Build Output that cf deploy --prebuilt reads, so both
  // must use one format. When cf moves past 1.0.0-beta.28, the script goes instead (ADR 0009).
  expect(await versionsIn("../package.json", "devDependencies")).toEqual(
    await versionsIn("../node_modules/cf/package.json", "dependencies"),
  );
});

it("決めていない --mode は止める", async () => {
  await expect(
    resolveAndParseConfig(config, { isPreview: false, mode: "preview" }),
  ).rejects.toThrow("--mode");
});
