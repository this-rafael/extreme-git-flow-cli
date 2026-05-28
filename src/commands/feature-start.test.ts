import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { featureStart } from "./feature-start.js";

function runGit(repoDir: string, command: string): string {
  return execSync(`git ${command}`, {
    cwd: repoDir,
    encoding: "utf-8",
    stdio: ["pipe", "pipe", "pipe"],
  }).trim();
}

function createTempRepo() {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "xgf-feature-start-"));
  const repoDir = path.join(tempRoot, "repo");
  const remoteDir = path.join(tempRoot, "remote.git");

  fs.mkdirSync(repoDir, { recursive: true });
  execSync("git init --bare remote.git", {
    cwd: tempRoot,
    encoding: "utf-8",
    stdio: ["pipe", "pipe", "pipe"],
  });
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
  runGit(repoDir, `remote add origin "${remoteDir}"`);
  runGit(repoDir, "push -u origin main");
  runGit(repoDir, "checkout -b release/release1");
  runGit(repoDir, "push -u origin release/release1");

  return { repoDir, tempRoot };
}

test("featureStart creates the feature from the clean remote release ref", async (t) => {
  const { repoDir, tempRoot } = createTempRepo();
  const originalCwd = process.cwd();

  t.after(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  runGit(repoDir, "checkout release/release1");
  fs.writeFileSync(path.join(repoDir, "local-only.txt"), "extra\n", "utf-8");
  runGit(repoDir, "add local-only.txt");
  runGit(repoDir, 'commit -m "feat: local only release change"');

  process.chdir(repoDir);
  await featureStart({
    id: "3333",
    desc: "alteracao-simples",
    sprint: "release1",
  });

  const featureHash = runGit(
    repoDir,
    "rev-parse feature/3333-alteracao-simples",
  );
  const remoteReleaseHash = runGit(
    repoDir,
    "rev-parse origin/release/release1",
  );
  const featureFiles = runGit(
    repoDir,
    "ls-tree -r --name-only feature/3333-alteracao-simples",
  );

  assert.equal(featureHash, remoteReleaseHash);
  assert.doesNotMatch(featureFiles, /local-only\.txt/);
});

test("featureStart rejects dirty worktrees before creating the feature", async (t) => {
  const { repoDir, tempRoot } = createTempRepo();
  const originalCwd = process.cwd();

  t.after(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  fs.writeFileSync(path.join(repoDir, "README.md"), "dirty\n", "utf-8");

  process.chdir(repoDir);

  await assert.rejects(
    featureStart({ id: "3333", desc: "alteracao-simples", sprint: "release1" }),
    /alteracoes locais pendentes/i,
  );
  assert.equal(
    runGit(repoDir, "branch --list feature/3333-alteracao-simples"),
    "",
  );
});

test("featureStart allows untracked-only worktrees", async (t) => {
  const { repoDir, tempRoot } = createTempRepo();
  const originalCwd = process.cwd();

  t.after(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  fs.writeFileSync(
    path.join(repoDir, "Fatorial.java"),
    "class Fatorial {}\n",
    "utf-8",
  );
  fs.writeFileSync(
    path.join(repoDir, "Fibonacci.hs"),
    "main = print 1\n",
    "utf-8",
  );

  process.chdir(repoDir);
  await featureStart({
    id: "3333",
    desc: "alteracao-simples",
    sprint: "release1",
  });

  assert.match(
    runGit(repoDir, "branch --list feature/3333-alteracao-simples"),
    /feature\/3333-alteracao-simples/,
  );
});
