#!/usr/bin/env node
import { existsSync } from "node:fs";
import { readLocaleConfigSafe } from "../dist/src/config.js";
import { resolveLocaleFromEnv, setLocale, t } from "../dist/src/i18n.js";

const runtimeModuleUrl = new URL("../dist/src/cli/run.js", import.meta.url);

if (!existsSync(runtimeModuleUrl)) {
  setLocale(resolveLocaleFromEnv() || readLocaleConfigSafe());
  process.stderr.write(`${t("cli.bootstrap.buildMissing")}\n`);
  process.exit(1);
}

const { runCli } = await import(runtimeModuleUrl.href);
await runCli();
