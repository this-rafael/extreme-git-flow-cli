import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { checkpoint } from "./checkpoint.js";

function runGit(repoDir: string, command: string): string {
  return execSync(`git ${command}`, {
    cwd: repoDir,
    encoding: "utf-8",
    stdio: ["pipe", "pipe", "pipe"],
  }).trim();
}

function createTempRepo() {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "xgf-checkpoint-"));
  const repoDir = path.join(tempRoot, "repo");

  fs.mkdirSync(repoDir, { recursive: true });
  execSync("git init -b main", {
    cwd: repoDir,
    encoding: "utf-8",
    stdio: ["pipe", "pipe", "pipe"],
  });

  runGit(repoDir, 'config user.email "test@example.com"');
  runGit(repoDir, 'config user.name "Test User"');
  fs.writeFileSync(path.join(repoDir, "README.md"), "# temp\n", "utf-8");
  runGit(repoDir, "add README.md");
  runGit(repoDir, 'commit -m "chore: init"');

  return { repoDir, tempRoot };
}

test("checkpoint creates an automatic commit for pending changes", async (t) => {
  const { repoDir, tempRoot } = createTempRepo();
  const originalCwd = process.cwd();

  t.after(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  fs.writeFileSync(
    path.join(repoDir, "notes.txt"),
    "checkpoint data\n",
    "utf-8",
  );

  process.chdir(repoDir);
  await checkpoint();

  assert.equal(runGit(repoDir, "status --porcelain"), "");
  assert.equal(
    runGit(repoDir, "log -1 --pretty=%s"),
    "checkpoint(main): 1 arquivo alterado",
  );
});

test("checkpoint skips commit when there are no pending changes", async (t) => {
  const { repoDir, tempRoot } = createTempRepo();
  const originalCwd = process.cwd();

  t.after(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  process.chdir(repoDir);
  await checkpoint();

  assert.equal(runGit(repoDir, "rev-list --count HEAD"), "1");
});
