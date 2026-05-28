import assert from "node:assert/strict";
import { execSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

const cliPath = path.resolve(process.cwd(), "bin", "xgf.js");

function runCli(args: string[], options: Record<string, unknown> = {}) {
  return spawnSync(process.execPath, [cliPath, ...args], {
    encoding: "utf-8",
    env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
    ...options,
  });
}

function runGit(repoDir: string, command: string): string {
  return execSync(`git ${command}`, {
    cwd: repoDir,
    encoding: "utf-8",
    stdio: ["pipe", "pipe", "pipe"],
  }).trim();
}

function createTempRepo(t: { after(fn: () => void): void }) {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "xgf-cli-shortcuts-"));
  const repoDir = path.join(tempRoot, "repo");
  const remoteDir = path.join(tempRoot, "remote.git");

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
  runGit(repoDir, "add README.md");
  runGit(repoDir, 'commit -m "chore: init"');
  runGit(repoDir, `remote add origin "${remoteDir}"`);
  runGit(repoDir, "push -u origin main");
  runGit(repoDir, "checkout -b release/release1");
  runGit(repoDir, "push -u origin release/release1");

  return { repoDir };
}

test("fs shortcut starts a feature with id/desc combined syntax", (t) => {
  const { repoDir } = createTempRepo(t);
  const result = runCli(["fs", "3333/alteracao-simples", "release1"], {
    cwd: repoDir,
  });

  const output = `${result.stdout}${result.stderr}`;

  assert.equal(result.status, 0);
  assert.match(output, /feature\/3333-alteracao-simples/);
  assert.match(
    runGit(repoDir, "branch --list feature/3333-alteracao-simples"),
    /feature\/3333-alteracao-simples/,
  );
  assert.match(
    runGit(repoDir, "branch -r --list origin/feature/3333-alteracao-simples"),
    /origin\/feature\/3333-alteracao-simples/,
  );
});

test("fs shortcut still supports the legacy three-argument syntax", (t) => {
  const { repoDir } = createTempRepo(t);
  const result = runCli(["fs", "4444", "ajuste-rapido", "release1"], {
    cwd: repoDir,
  });

  const output = `${result.stdout}${result.stderr}`;

  assert.equal(result.status, 0);
  assert.match(output, /feature\/4444-ajuste-rapido/);
  assert.match(
    runGit(repoDir, "branch --list feature/4444-ajuste-rapido"),
    /feature\/4444-ajuste-rapido/,
  );
});

test("fd shortcut infers the current feature branch when no args are provided", (t) => {
  const { repoDir } = createTempRepo(t);
  fs.writeFileSync(
    path.join(repoDir, ".git", "xgf.config.json"),
    `${JSON.stringify({ branches: { main: "main", develop: "develop", qa: "qa" } }, null, 2)}\n`,
    "utf-8",
  );
  runGit(repoDir, "checkout main");
  runGit(repoDir, "checkout -b develop");
  runGit(repoDir, "push -u origin develop");
  runGit(repoDir, "checkout main");
  runGit(repoDir, "checkout -b qa");
  runGit(repoDir, "push -u origin qa");
  runGit(repoDir, "checkout release/release1");
  runGit(repoDir, "checkout -b feature/3333-alteracao-simples");
  runGit(repoDir, "push -u origin feature/3333-alteracao-simples");

  const result = runCli(["fd"], { cwd: repoDir });
  const output = `${result.stdout}${result.stderr}`;

  assert.equal(result.status, 0);
  assert.match(output, /release-dev\/3333-alteracao-simples/);
});

test("fq shortcut infers the current feature branch when no args are provided", (t) => {
  const { repoDir } = createTempRepo(t);
  fs.writeFileSync(
    path.join(repoDir, ".git", "xgf.config.json"),
    `${JSON.stringify({ branches: { main: "main", develop: "develop", qa: "qa" } }, null, 2)}\n`,
    "utf-8",
  );
  runGit(repoDir, "checkout main");
  runGit(repoDir, "checkout -b develop");
  runGit(repoDir, "push -u origin develop");
  runGit(repoDir, "checkout main");
  runGit(repoDir, "checkout -b qa");
  runGit(repoDir, "push -u origin qa");
  runGit(repoDir, "checkout release/release1");
  runGit(repoDir, "checkout -b feature/3333-alteracao-simples");
  runGit(repoDir, "push -u origin feature/3333-alteracao-simples");

  const result = runCli(["fq"], { cwd: repoDir });
  const output = `${result.stdout}${result.stderr}`;

  assert.equal(result.status, 0);
  assert.match(output, /release-qa\/3333-alteracao-simples/);
});

test("CLI help lists all shortcut commands", () => {
  const result = runCli(["--help"]);
  const output = `${result.stdout}${result.stderr}`;

  assert.equal(result.status, 0);
  assert.match(output, /config\|cfg/);
  assert.match(output, /checkpoint\|ck/);
  assert.match(output, /ss <sprint>/);
  assert.match(output, /sc <sprint> \[tag\]/);
  assert.match(output, /fs <feature>/);
  assert.match(output, /fp(?: \[options\])? \[feature\] \[desc\]/);
  assert.match(output, /fd \[feature\] \[desc\]/);
  assert.match(output, /fq \[feature\] \[desc\]/);
  assert.match(output, /fa <feature>/);
  assert.match(output, /mb <feature>/);
  assert.match(output, /hf <feature>/);
  assert.match(output, /delta\|dt/);
  assert.match(output, /rc <target>/);
});

test("CLI help is translated when XGF_LOCALE is set to English", () => {
  const result = runCli(["--help"], {
    env: {
      ...process.env,
      FORCE_COLOR: "0",
      NO_COLOR: "1",
      XGF_LOCALE: "en",
    },
  });
  const output = `${result.stdout}${result.stderr}`;

  assert.equal(result.status, 0);
  assert.match(output, /CLI for xtreme-git-flow automation/);
  assert.match(
    output,
    /Configure the main branch names for the\s+current repository/,
  );
  assert.match(output, /Simple shortcut for xgf feature start;/);
  assert.doesNotMatch(output, /Configura os nomes das branches principais/);
});

test("CLI --version prints the package version", () => {
  const packageJsonPath = path.resolve(process.cwd(), "package.json");
  const packageVersion = (
    JSON.parse(fs.readFileSync(packageJsonPath, "utf-8")) as {
      version: string;
    }
  ).version;

  const result = runCli(["--version"]);
  const output = `${result.stdout}${result.stderr}`.trim();

  assert.equal(result.status, 0);
  assert.equal(output, packageVersion);
});

test("shortcut help advertises the compact syntax for all parser-based commands", () => {
  const helpChecks = [
    {
      args: ["fs", "--help"],
      usage: /Usage: xgf fs(?: \[options\])? <id>\/<desc> <sprint>/i,
    },
    {
      args: ["fp", "--help"],
      usage: /Usage: xgf fp(?: \[options\])? \[id\/<desc>\]/i,
    },
    {
      args: ["fd", "--help"],
      usage: /Usage: xgf fd(?: \[options\])? \[id\/<desc>\]/i,
    },
    {
      args: ["fq", "--help"],
      usage: /Usage: xgf fq(?: \[options\])? \[id\/<desc>\]/i,
    },
    {
      args: ["fa", "--help"],
      usage: /Usage: xgf fa(?: \[options\])? <id>\/<desc> <sprint>/i,
    },
    {
      args: ["mb", "--help"],
      usage: /Usage: xgf mb(?: \[options\])? <id>\/<desc> <sprint>/i,
    },
    {
      args: ["hf", "--help"],
      usage: /Usage: xgf hf(?: \[options\])? <id>\/<desc> \[sprint\]/i,
    },
    {
      args: ["rc", "--help"],
      usage: /Usage: xgf rc(?: \[options\])? <develop\|qa\|all>/i,
    },
    {
      args: ["ss", "--help"],
      usage: /Usage: xgf ss(?: \[options\])? <sprint>/i,
    },
    {
      args: ["sc", "--help"],
      usage: /Usage: xgf sc(?: \[options\])? <sprint> \[tag\]/i,
    },
  ];

  helpChecks.forEach(({ args, usage }) => {
    const result = runCli(args);
    const output = `${result.stdout}${result.stderr}`;

    assert.equal(result.status, 0);
    assert.match(output, usage);
  });
});
