import assert from "node:assert/strict";
import { execSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { CONFIG_FILE_NAME } from "./config.js";

const cliPath = path.resolve(process.cwd(), "bin", "xgf.js");

function runGit(repoDir: string, command: string): string {
  return execSync(`git ${command}`, {
    cwd: repoDir,
    encoding: "utf-8",
    stdio: ["pipe", "pipe", "pipe"],
  }).trim();
}

function createTempRepo(t: { after(fn: () => void): void }) {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "xgf-cli-error-"));
  const repoDir = path.join(tempRoot, "repo");
  const remoteDir = path.join(tempRoot, "remote.git");
  const publisherDir = path.join(tempRoot, "publisher");

  t.after(() => fs.rmSync(tempRoot, { recursive: true, force: true }));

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
  fs.writeFileSync(
    path.join(repoDir, "README.pt-BR.md"),
    "# temp pt\n",
    "utf-8",
  );
  runGit(repoDir, "add README.md README.pt-BR.md");
  runGit(repoDir, 'commit -m "chore: init"');
  runGit(repoDir, `remote add origin "${remoteDir}"`);
  runGit(repoDir, "push -u origin main");

  execSync(`git clone --branch main "${remoteDir}" publisher`, {
    cwd: tempRoot,
    encoding: "utf-8",
    stdio: ["pipe", "pipe", "pipe"],
  });
  runGit(publisherDir, 'config user.email "test@example.com"');
  runGit(publisherDir, 'config user.name "Test User"');
  fs.writeFileSync(
    path.join(publisherDir, "README.md"),
    "# remote update\n",
    "utf-8",
  );
  fs.writeFileSync(
    path.join(publisherDir, "README.pt-BR.md"),
    "# remote update pt\n",
    "utf-8",
  );
  runGit(publisherDir, "add README.md README.pt-BR.md");
  runGit(publisherDir, 'commit -m "chore: remote update"');
  runGit(publisherDir, "push origin main");

  fs.writeFileSync(
    path.join(repoDir, ".git", CONFIG_FILE_NAME),
    `${JSON.stringify(
      { branches: { main: "main", develop: "develop", qa: "qa" } },
      null,
      2,
    )}\n`,
    "utf-8",
  );
  fs.writeFileSync(path.join(repoDir, "README.md"), "dirty\n", "utf-8");
  fs.writeFileSync(
    path.join(repoDir, "README.pt-BR.md"),
    "dirty pt\n",
    "utf-8",
  );

  return { repoDir };
}

test("CLI reports git failures without stack trace", (t) => {
  const { repoDir } = createTempRepo(t);
  const result = spawnSync(
    process.execPath,
    [cliPath, "sprint", "start", "-s", "release1"],
    {
      cwd: repoDir,
      encoding: "utf-8",
      env: { ...process.env, NO_COLOR: "1" },
    },
  );

  const output = `${result.stdout}${result.stderr}`;

  assert.equal(result.status, 1);
  assert.match(output, /would be overwritten by checkout/i);
  assert.doesNotMatch(output, /at git \(/);
  assert.doesNotMatch(output, /file:\/\//i);
  assert.doesNotMatch(output, /node:internal\//i);
});
