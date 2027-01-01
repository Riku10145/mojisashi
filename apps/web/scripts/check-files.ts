import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { fileProblems } from "../guards/files.ts";

const tracked = execFileSync("git", ["ls-files", "-z"], {
  cwd: fileURLToPath(new URL("../../../", import.meta.url)),
  encoding: "utf8",
})
  .split("\0")
  .filter((file) => file !== "");
const problems = fileProblems(tracked);
if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`${String(tracked.length)} 個のファイルは、どれも決めた種類です`);
