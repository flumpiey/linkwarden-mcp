// The one check list for git hooks and CI.
//   fast <files>  lint and format check on the given files (pre-commit)
//   push          tests (pre-push)
//   ci            fast on the files the merge commit changes, lint on the whole tree, then push
import { execFileSync } from "node:child_process";

const [mode, ...args] = process.argv.slice(2);
const run = (...cmd) => execFileSync("uv", ["run", "--no-sync", ...cmd], { stdio: "inherit" });

function fast(files) {
  const py = files.filter((f) => /^(src|tests)\/.*\.py$/.test(f));
  if (!py.length) return;
  run("ruff", "check", ...py);
  run("ruff", "format", "--check", ...py);
}

const push = () => run("pytest");

if (mode === "fast") fast(args);
else if (mode === "push") push();
else if (mode === "ci") {
  // HEAD is the pull request merge commit, so HEAD^1 is the base branch.
  const diff = ["diff", "--name-only", "--diff-filter=ACMR", "HEAD^1", "HEAD"];
  fast(execFileSync("git", diff, { encoding: "utf8" }).split("\n"));
  run("ruff", "check", "src", "tests");
  push();
} else {
  console.error("usage: node scripts/verify.mjs fast <files> | push | ci");
  process.exit(2);
}
