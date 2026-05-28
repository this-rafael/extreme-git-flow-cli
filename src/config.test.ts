import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  CONFIG_FILE_NAME,
  DEFAULT_LOCALE,
  DEFAULT_OUTPUT,
  ensureBranchConfig,
  readCliConfig,
  readBranchConfig,
  readLocaleConfig,
  readOutputConfig,
  writeBranchConfig,
} from "./config.js";

const silentLogger = {
  info(_msg?: string) {},
  success(_msg?: string) {},
  title(_msg?: string) {},
  warn(_msg?: string) {},
  error(_msg?: string) {},
  step(_msg?: string) {},
};

function createTempConfigPath(t: { after(fn: () => void): void }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "xgf-config-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return path.join(dir, CONFIG_FILE_NAME);
}

test("writeBranchConfig normalizes and persists branch names", (t) => {
  const configFilePath = createTempConfigPath(t);
  const branches = writeBranchConfig(
    { main: " master ", develop: " dev ", qa: " hml " },
    configFilePath,
  );

  assert.deepEqual(branches, { main: "master", develop: "dev", qa: "hml" });
  assert.deepEqual(readBranchConfig(configFilePath), branches);
  assert.deepEqual(readOutputConfig(configFilePath), DEFAULT_OUTPUT);
  assert.equal(readLocaleConfig(configFilePath), DEFAULT_LOCALE);
});

test("ensureBranchConfig prompts and writes config when it is missing", async (t) => {
  const configFilePath = createTempConfigPath(t);
  let promptCalls = 0;

  const branches = await ensureBranchConfig({
    configFilePath,
    knownBranches: [],
    logger: silentLogger,
    prompt: async (questions) => {
      promptCalls += 1;
      assert.equal(questions[0].default, "main");
      assert.equal(questions[1].default, "develop");
      assert.equal(questions[2].default, "qa");
      assert.equal(questions[3].default, "full");
      assert.equal(questions[4].default, DEFAULT_LOCALE);
      return {
        main: "master",
        develop: "dev",
        qa: "hml",
        outputMode: "compact",
        locale: "en",
      };
    },
  });

  assert.equal(promptCalls, 1);
  assert.deepEqual(branches, { main: "master", develop: "dev", qa: "hml" });
  assert.deepEqual(readBranchConfig(configFilePath), branches);
  assert.deepEqual(readOutputConfig(configFilePath), { mode: "compact" });
  assert.equal(readLocaleConfig(configFilePath), "en");
});

test("ensureBranchConfig reuses existing config without prompting", async (t) => {
  const configFilePath = createTempConfigPath(t);
  writeBranchConfig(
    { main: "master", develop: "dev", qa: "hml" },
    configFilePath,
  );

  const branches = await ensureBranchConfig({
    configFilePath,
    logger: silentLogger,
    prompt: async (_questions) => {
      throw new Error("prompt nao deveria ser chamado");
    },
  });

  assert.deepEqual(branches, { main: "master", develop: "dev", qa: "hml" });
});

test("readCliConfig falls back to the default locale for legacy config files", (t) => {
  const configFilePath = createTempConfigPath(t);

  fs.writeFileSync(
    configFilePath,
    `${JSON.stringify(
      {
        branches: { main: "main", develop: "develop", qa: "qa" },
        output: { mode: "compact" },
      },
      null,
      2,
    )}\n`,
    "utf-8",
  );

  assert.deepEqual(readCliConfig(configFilePath), {
    branches: { main: "main", develop: "develop", qa: "qa" },
    output: { mode: "compact" },
    locale: DEFAULT_LOCALE,
  });
});
