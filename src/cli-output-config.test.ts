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
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "xgf-cli-output-"));
  const repoDir = path.join(tempRoot, "repo");

  t.after(() => fs.rmSync(tempRoot, { recursive: true, force: true }));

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

  return { repoDir };
}

function writeRepoConfig(repoDir: string, config: unknown) {
  fs.writeFileSync(
    path.join(repoDir, ".git", CONFIG_FILE_NAME),
    `${JSON.stringify(config, null, 2)}\n`,
    "utf-8",
  );
}

test("compact output mode hides titles and steps from the CLI", (t) => {
  const { repoDir } = createTempRepo(t);

  writeRepoConfig(repoDir, {
    branches: { main: "main", develop: "develop", qa: "qa" },
    output: { mode: "compact" },
  });
  fs.writeFileSync(path.join(repoDir, "note.txt"), "pending\n", "utf-8");

  const result = spawnSync(process.execPath, [cliPath, "checkpoint"], {
    cwd: repoDir,
    encoding: "utf-8",
    env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
  });
  const output = `${result.stdout}${result.stderr}`;

  assert.equal(result.status, 0);
  assert.match(output, /Checkpoint criado:/);
  assert.doesNotMatch(output, /Criando checkpoint/);
  assert.doesNotMatch(output, /→/);
});

test("configured locale translates checkpoint output to English", (t) => {
  const { repoDir } = createTempRepo(t);

  writeRepoConfig(repoDir, {
    branches: { main: "main", develop: "develop", qa: "qa" },
    output: { mode: "full" },
    locale: "en",
  });
  fs.writeFileSync(path.join(repoDir, "note.txt"), "pending\n", "utf-8");

  const result = spawnSync(process.execPath, [cliPath, "checkpoint"], {
    cwd: repoDir,
    encoding: "utf-8",
    env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
  });
  const output = `${result.stdout}${result.stderr}`;

  assert.equal(result.status, 0);
  assert.match(output, /Creating checkpoint/);
  assert.match(output, /Checkpoint created:/);
  assert.doesNotMatch(output, /Criando checkpoint/);
  assert.doesNotMatch(output, /Checkpoint criado:/);
});

test("XGF_LOCALE overrides the repository locale", (t) => {
  const { repoDir } = createTempRepo(t);

  writeRepoConfig(repoDir, {
    branches: { main: "main", develop: "develop", qa: "qa" },
    output: { mode: "compact" },
    locale: "pt-BR",
  });
  fs.writeFileSync(path.join(repoDir, "note.txt"), "pending\n", "utf-8");

  const result = spawnSync(process.execPath, [cliPath, "checkpoint"], {
    cwd: repoDir,
    encoding: "utf-8",
    env: {
      ...process.env,
      FORCE_COLOR: "0",
      NO_COLOR: "1",
      XGF_LOCALE: "en",
    },
  });
  const output = `${result.stdout}${result.stderr}`;

  assert.equal(result.status, 0);
  assert.match(output, /Checkpoint created:/);
  assert.doesNotMatch(output, /Checkpoint criado:/);
});
