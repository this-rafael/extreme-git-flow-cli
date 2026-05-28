import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { CONFIG_FILE_NAME, writeBranchConfig } from "../config.js";
import { sprintStart } from "./sprint-start.js";

function runGit(repoDir: string, command: string): string {
  return execSync(`git ${command}`, {
    cwd: repoDir,
    encoding: "utf-8",
    stdio: ["pipe", "pipe", "pipe"],
  }).trim();
}

function createTempRepo() {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "xgf-sprint-start-"));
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

  return { repoDir, tempRoot };
}

test("sprintStart creates missing qa and develop branches from main", async (t) => {
  const { repoDir, tempRoot } = createTempRepo();
  const configFilePath = path.join(repoDir, ".git", CONFIG_FILE_NAME);
  const originalCwd = process.cwd();

  t.after(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  writeBranchConfig(
    { main: "main", develop: "develop", qa: "qa" },
    configFilePath,
  );

  process.chdir(repoDir);
  await sprintStart({ sprint: "release1" });

  assert.match(runGit(repoDir, "branch --list qa"), /qa/);
  assert.match(runGit(repoDir, "branch --list develop"), /develop/);
  assert.match(
    runGit(repoDir, "branch --list release/release1"),
    /release\/release1/,
  );
  assert.match(runGit(repoDir, "branch -r --list origin/qa"), /origin\/qa/);
  assert.match(
    runGit(repoDir, "branch -r --list origin/develop"),
    /origin\/develop/,
  );
  assert.match(
    runGit(repoDir, "branch -r --list origin/release/release1"),
    /origin\/release\/release1/,
  );
});
