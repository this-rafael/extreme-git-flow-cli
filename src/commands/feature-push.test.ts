import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { featurePush } from "./feature-push.js";

function runGit(repoDir: string, command: string): string {
  return execSync(`git ${command}`, {
    cwd: repoDir,
    encoding: "utf-8",
    stdio: ["pipe", "pipe", "pipe"],
  }).trim();
}

function logSubjects(repoDir: string, revisionRange: string): string[] {
  const output = runGit(repoDir, `log --format=%s --reverse ${revisionRange}`);
  return output ? output.split("\n") : [];
}

function createTempRepo() {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "xgf-feature-push-"));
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
  runGit(repoDir, "checkout -b feature/3333-alteracao-simples");
  fs.writeFileSync(
    path.join(repoDir, "feature.txt"),
    "feature change\n",
    "utf-8",
  );
  runGit(repoDir, "add feature.txt");
  runGit(repoDir, 'commit -m "feat: local feature"');

  return { repoDir, tempRoot };
}

test("featurePush pushes the current local feature branch", async (t) => {
  const { repoDir, tempRoot } = createTempRepo();
  const originalCwd = process.cwd();

  t.after(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  process.chdir(repoDir);
  await featurePush({ message: "feat: push inicial da feature" });

  assert.match(
    runGit(repoDir, "branch -r --list origin/feature/3333-alteracao-simples"),
    /origin\/feature\/3333-alteracao-simples/,
  );
});

test("featurePush rewrites local checkpoint commits with the chosen message before pushing", async (t) => {
  const { repoDir, tempRoot } = createTempRepo();
  const originalCwd = process.cwd();

  t.after(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  fs.writeFileSync(
    path.join(repoDir, "checkpoint-1.txt"),
    "primeiro\n",
    "utf-8",
  );
  runGit(repoDir, "add checkpoint-1.txt");
  runGit(
    repoDir,
    'commit -m "checkpoint(feature/3333-alteracao-simples): 1 arquivo alterado"',
  );

  fs.writeFileSync(path.join(repoDir, "manual.txt"), "manual\n", "utf-8");
  runGit(repoDir, "add manual.txt");
  runGit(repoDir, 'commit -m "fix: ajuste manual"');

  fs.writeFileSync(
    path.join(repoDir, "checkpoint-2.txt"),
    "segundo\n",
    "utf-8",
  );
  runGit(repoDir, "add checkpoint-2.txt");
  runGit(
    repoDir,
    'commit -m "checkpoint(feature/3333-alteracao-simples): 1 arquivo alterado"',
  );

  let promptCalls = 0;
  process.chdir(repoDir);

  await featurePush({
    prompt: async (questions) => {
      promptCalls += 1;
      assert.equal(questions.length, 1);
      assert.equal(questions[0].name, "commitMessage");
      return { commitMessage: "feat: clientes prontos para revisao" };
    },
  });

  assert.equal(promptCalls, 1);
  assert.deepEqual(
    logSubjects(
      repoDir,
      "origin/release/release1..origin/feature/3333-alteracao-simples",
    ),
    [
      "feat: local feature",
      "feat: clientes prontos para revisao",
      "fix: ajuste manual",
      "feat: clientes prontos para revisao",
    ],
  );
});

test("featurePush rewrites new checkpoint commits even when the remote feature already exists", async (t) => {
  const { repoDir, tempRoot } = createTempRepo();
  const originalCwd = process.cwd();

  t.after(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  process.chdir(repoDir);
  await featurePush({ message: "feat: publica estado inicial" });

  fs.writeFileSync(
    path.join(repoDir, "checkpoint-remote.txt"),
    "remoto\n",
    "utf-8",
  );
  runGit(repoDir, "add checkpoint-remote.txt");
  runGit(
    repoDir,
    'commit -m "checkpoint(feature/3333-alteracao-simples): 1 arquivo alterado"',
  );

  await featurePush({
    message: "feat: publica ajuste final",
    prompt: async (questions) => {
      const [question] = questions;

      assert.equal(question.name, "selectedPaths");

      const selectedFile = question.choices?.find(
        (choice) => choice.value === "file:checkpoint-remote.txt",
      );

      assert.ok(selectedFile);
      return { selectedPaths: [selectedFile.value] };
    },
  });

  assert.deepEqual(
    logSubjects(
      repoDir,
      "origin/release/release1..origin/feature/3333-alteracao-simples",
    ),
    ["feat: local feature", "feat: publica ajuste final"],
  );
});

test("featurePush reopens trailing checkpoint changes in the selection TUI", async (t) => {
  const { repoDir, tempRoot } = createTempRepo();
  const originalCwd = process.cwd();

  t.after(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  fs.writeFileSync(
    path.join(repoDir, "selected.txt"),
    "selecionado\n",
    "utf-8",
  );
  fs.writeFileSync(path.join(repoDir, "leftover.txt"), "restante\n", "utf-8");
  runGit(repoDir, "add selected.txt leftover.txt");
  runGit(
    repoDir,
    'commit -m "checkpoint(feature/3333-alteracao-simples): 2 arquivos alterados"',
  );

  const promptNames: string[] = [];
  process.chdir(repoDir);

  await featurePush({
    prompt: async (questions) => {
      const [question] = questions;

      promptNames.push(String(question.name));

      if (question.name === "selectedPaths") {
        const selectedFile = question.choices?.find(
          (choice) => choice.value === "file:selected.txt",
        );

        assert.ok(selectedFile);
        return { selectedPaths: [selectedFile.value] };
      }

      if (question.name === "commitMessage") {
        return { commitMessage: "feat: envia apenas checkpoint selecionado" };
      }

      throw new Error(`Prompt inesperado: ${question.name}`);
    },
  });

  assert.deepEqual(promptNames, ["selectedPaths", "commitMessage"]);
  assert.deepEqual(
    logSubjects(
      repoDir,
      "origin/release/release1..origin/feature/3333-alteracao-simples",
    ),
    ["feat: local feature", "feat: envia apenas checkpoint selecionado"],
  );
  assert.equal(
    runGit(repoDir, "show origin/feature/3333-alteracao-simples:selected.txt"),
    "selecionado",
  );
  assert.match(
    runGit(repoDir, "status --porcelain --untracked-files=all"),
    /\?\? leftover\.txt/,
  );
  assert.throws(
    () =>
      runGit(
        repoDir,
        "show origin/feature/3333-alteracao-simples:leftover.txt",
      ),
    /fatal:/,
  );
});

test("featurePush creates one commit with the selected file and keeps unselected changes local", async (t) => {
  const { repoDir, tempRoot } = createTempRepo();
  const originalCwd = process.cwd();

  t.after(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  fs.writeFileSync(
    path.join(repoDir, "feature.txt"),
    "feature change\nselecionado\n",
    "utf-8",
  );
  fs.writeFileSync(path.join(repoDir, "leftover.txt"), "pendente\n", "utf-8");

  process.chdir(repoDir);

  await featurePush({
    prompt: async (questions) => {
      const [question] = questions;

      if (question.name === "selectedPaths") {
        const selectedFile = question.choices?.find(
          (choice) => choice.value === "file:feature.txt",
        );

        assert.ok(selectedFile);
        return { selectedPaths: [selectedFile.value] };
      }

      if (question.name === "commitMessage") {
        return { commitMessage: "feat: envia apenas feature.txt" };
      }

      throw new Error(`Prompt inesperado: ${question.name}`);
    },
  });

  assert.deepEqual(
    logSubjects(
      repoDir,
      "origin/release/release1..origin/feature/3333-alteracao-simples",
    ),
    ["feat: local feature", "feat: envia apenas feature.txt"],
  );
  assert.equal(
    runGit(repoDir, "show origin/feature/3333-alteracao-simples:feature.txt"),
    "feature change\nselecionado",
  );
  assert.match(runGit(repoDir, "status --porcelain"), /\?\? leftover\.txt/);
  assert.throws(
    () =>
      runGit(
        repoDir,
        "show origin/feature/3333-alteracao-simples:leftover.txt",
      ),
    /fatal:/,
  );
});

test("featurePush allows selecting a folder node and commits all descendant files together", async (t) => {
  const { repoDir, tempRoot } = createTempRepo();
  const originalCwd = process.cwd();

  t.after(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  fs.mkdirSync(path.join(repoDir, "src", "api"), { recursive: true });
  fs.mkdirSync(path.join(repoDir, "docs"), { recursive: true });
  fs.writeFileSync(
    path.join(repoDir, "src", "api", "clientes.js"),
    "export const clientes = true;\n",
    "utf-8",
  );
  fs.writeFileSync(
    path.join(repoDir, "src", "api", "produtos.js"),
    "export const produtos = true;\n",
    "utf-8",
  );
  fs.writeFileSync(path.join(repoDir, "docs", "fora.md"), "fora\n", "utf-8");

  process.chdir(repoDir);

  await featurePush({
    prompt: async (questions) => {
      const [question] = questions;

      if (question.name === "selectedPaths") {
        const selectedFolder = question.choices?.find(
          (choice) => choice.value === "dir:src",
        );

        assert.ok(selectedFolder);
        return { selectedPaths: [selectedFolder.value] };
      }

      if (question.name === "commitMessage") {
        return { commitMessage: "feat: envia pasta src" };
      }

      throw new Error(`Prompt inesperado: ${question.name}`);
    },
  });

  assert.equal(
    runGit(
      repoDir,
      "show origin/feature/3333-alteracao-simples:src/api/clientes.js",
    ),
    "export const clientes = true;",
  );
  assert.equal(
    runGit(
      repoDir,
      "show origin/feature/3333-alteracao-simples:src/api/produtos.js",
    ),
    "export const produtos = true;",
  );
  assert.match(
    runGit(repoDir, "status --porcelain --untracked-files=all"),
    /\?\? docs\/fora\.md/,
  );
  assert.throws(
    () =>
      runGit(
        repoDir,
        "show origin/feature/3333-alteracao-simples:docs/fora.md",
      ),
    /fatal:/,
  );
});

test("featurePush supports selecting all changed files in one commit", async (t) => {
  const { repoDir, tempRoot } = createTempRepo();
  const originalCwd = process.cwd();

  t.after(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  fs.writeFileSync(path.join(repoDir, "all-a.txt"), "A\n", "utf-8");
  fs.writeFileSync(path.join(repoDir, "all-b.txt"), "B\n", "utf-8");

  process.chdir(repoDir);

  await featurePush({
    prompt: async (questions) => {
      const [question] = questions;

      if (question.name === "selectedPaths") {
        return { selectedPaths: [question.choices![0].value] };
      }

      if (question.name === "commitMessage") {
        return { commitMessage: "feat: envia tudo" };
      }

      throw new Error(`Prompt inesperado: ${question.name}`);
    },
  });

  assert.equal(
    runGit(repoDir, "show origin/feature/3333-alteracao-simples:all-a.txt"),
    "A",
  );
  assert.equal(
    runGit(repoDir, "show origin/feature/3333-alteracao-simples:all-b.txt"),
    "B",
  );
  assert.equal(runGit(repoDir, "status --porcelain"), "");
});

test("featurePush rejects when current branch is not a feature", async (t) => {
  const { repoDir, tempRoot } = createTempRepo();
  const originalCwd = process.cwd();

  t.after(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  runGit(repoDir, "checkout main");
  process.chdir(repoDir);

  await assert.rejects(
    featurePush(),
    /Voce precisa estar em uma branch feature\/\.\.\./,
  );
});
