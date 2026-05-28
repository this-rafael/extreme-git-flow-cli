import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { writeBranchConfig } from "../config.js";
import { featurePromoteDev } from "./feature-promote-dev.js";
import { featurePromoteQa } from "./feature-promote-qa.js";

function runGit(repoDir: string, command: string): string {
  return execSync(`git ${command}`, {
    cwd: repoDir,
    encoding: "utf-8",
    stdio: ["pipe", "pipe", "pipe"],
  }).trim();
}

function createTempRepo() {
  const tempRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), "xgf-feature-promote-"),
  );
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
  runGit(repoDir, "checkout -b develop");
  runGit(repoDir, "push -u origin develop");
  runGit(repoDir, "checkout main");
  runGit(repoDir, "checkout -b qa");
  runGit(repoDir, "push -u origin qa");
  runGit(repoDir, "checkout main");
  runGit(repoDir, "checkout -b feature/3333-alteracao-simples");
  fs.writeFileSync(
    path.join(repoDir, "feature.txt"),
    "feature work\n",
    "utf-8",
  );
  runGit(repoDir, "add feature.txt");
  runGit(repoDir, 'commit -m "feat: local feature"');
  runGit(repoDir, "push -u origin feature/3333-alteracao-simples");

  writeBranchConfig(
    { main: "main", develop: "develop", qa: "qa" },
    path.join(repoDir, ".git", "xgf.config.json"),
  );

  return { repoDir, tempRoot };
}

test("featurePromoteDev infers the current feature branch", async (t) => {
  const { repoDir, tempRoot } = createTempRepo();
  const originalCwd = process.cwd();

  t.after(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  process.chdir(repoDir);
  await featurePromoteDev();

  assert.match(
    runGit(repoDir, "branch --list release-dev/3333-alteracao-simples"),
    /release-dev\/3333-alteracao-simples/,
  );
  assert.match(
    runGit(
      repoDir,
      "branch -r --list origin/release-dev/3333-alteracao-simples",
    ),
    /origin\/release-dev\/3333-alteracao-simples/,
  );
});

test("featurePromoteQa infers the current feature branch", async (t) => {
  const { repoDir, tempRoot } = createTempRepo();
  const originalCwd = process.cwd();

  t.after(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  process.chdir(repoDir);
  await featurePromoteQa();

  assert.match(
    runGit(repoDir, "branch --list release-qa/3333-alteracao-simples"),
    /release-qa\/3333-alteracao-simples/,
  );
  assert.match(
    runGit(
      repoDir,
      "branch -r --list origin/release-qa/3333-alteracao-simples",
    ),
    /origin\/release-qa\/3333-alteracao-simples/,
  );
});
