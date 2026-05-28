import fs from "node:fs";
import path from "node:path";
import inquirer from "inquirer";
import { git } from "./git.js";
import {
  DEFAULT_LOCALE,
  LOCALE_CHOICES,
  normalizeLocale,
  setLocale,
  t,
} from "./i18n.js";
import { LOG_OUTPUT_MODES, log, normalizeLogOutputMode } from "./log.js";

type PromptFn = (
  questions: Array<{
    name: string;
    type?: string;
    message?: string;
    choices?: ReadonlyArray<{ value: string; name?: string }>;
    default?: unknown;
    validate?: unknown;
    [key: string]: unknown;
  }>,
) => Promise<Record<string, unknown>>;

export { DEFAULT_LOCALE, LOCALE_CHOICES, normalizeLocale } from "./i18n.js";

export const CONFIG_FILE_NAME = "xgf.config.json";
export const DEFAULT_BRANCHES = Object.freeze({
  main: "main",
  develop: "develop",
  qa: "qa",
});
export const DEFAULT_OUTPUT = Object.freeze({
  mode: LOG_OUTPUT_MODES.FULL,
});

export interface BranchConfig {
  main: string;
  develop: string;
  qa: string;
}

export interface OutputConfig {
  mode: string;
}

export interface CliConfig {
  branches: BranchConfig;
  output: OutputConfig;
  locale: string;
}

function buildOutputModeChoices() {
  return [
    {
      name: t("config.choice.output.full"),
      value: LOG_OUTPUT_MODES.FULL,
    },
    {
      name: t("config.choice.output.compact"),
      value: LOG_OUTPUT_MODES.COMPACT,
    },
  ];
}

const ROLE_CANDIDATES: Record<string, string[]> = {
  main: ["main", "master", "trunk"],
  develop: ["develop", "dev", "development"],
  qa: ["qa", "hml", "homolog", "homologacao", "staging"],
};

function normalizeBranchName(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeOutputMode(value: unknown): string | null {
  const normalized =
    typeof value === "string" ? value.trim().toLowerCase() : "";

  if (!normalized) {
    return DEFAULT_OUTPUT.mode;
  }

  if (
    (
      [
        LOG_OUTPUT_MODES.FULL,
        LOG_OUTPUT_MODES.COMPACT,
        "minimal",
        "rtk",
      ] as string[]
    ).includes(normalized)
  ) {
    return normalizeLogOutputMode(normalized);
  }

  return null;
}

function safeReadCliConfig(
  configFilePath: string,
  logger: typeof log,
): CliConfig | null {
  try {
    return readCliConfig(configFilePath);
  } catch (err) {
    logger.warn(
      t("config.warn.recreateFile", {
        message: (err as Error).message,
      }),
    );
    return null;
  }
}

function pickSuggestedBranch(
  role: string,
  knownBranches: string[],
  fallback: string,
): string {
  const candidates = ROLE_CANDIDATES[role].map((candidate) =>
    candidate.toLowerCase(),
  );
  return (
    knownBranches.find((branch) => candidates.includes(branch.toLowerCase())) ||
    fallback
  );
}

function buildPromptDefaults(
  existingConfig: BranchConfig | null | undefined,
  knownBranches: string[],
) {
  return {
    main:
      existingConfig?.main ||
      pickSuggestedBranch("main", knownBranches, DEFAULT_BRANCHES.main),
    develop:
      existingConfig?.develop ||
      pickSuggestedBranch("develop", knownBranches, DEFAULT_BRANCHES.develop),
    qa:
      existingConfig?.qa ||
      pickSuggestedBranch("qa", knownBranches, DEFAULT_BRANCHES.qa),
  };
}

function branchNameValidator(value: string): true | string {
  return normalizeBranchName(value) ? true : t("config.prompt.branchRequired");
}

function listKnownBranches(): string[] {
  const raw =
    git(
      'for-each-ref --format="%(refname:short)" refs/heads refs/remotes/origin',
      { silent: true, allowFailure: true },
    ) || "";

  return [
    ...new Set(
      raw
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((branch) => branch.replace(/^origin\//, ""))
        .filter((branch) => branch !== "HEAD"),
    ),
  ];
}

export function normalizeBranchConfig(raw: unknown): BranchConfig | null {
  const input = raw as Record<string, unknown> | null | undefined;
  const branches =
    (input?.["branches"] as Record<string, unknown> | undefined) ?? input ?? {};
  const main = normalizeBranchName(
    (branches as Record<string, unknown>)["main"],
  );
  const develop = normalizeBranchName(
    (branches as Record<string, unknown>)["develop"],
  );
  const qa = normalizeBranchName((branches as Record<string, unknown>)["qa"]);

  if (!main || !develop || !qa) {
    return null;
  }

  return { main, develop, qa };
}

export function normalizeOutputConfig(raw: unknown): OutputConfig | null {
  const input = raw as Record<string, unknown> | string | null | undefined;
  const modeValue =
    typeof input === "object" && input !== null
      ? (input as Record<string, unknown>)["mode"]
      : input;
  const mode = normalizeOutputMode(modeValue);

  if (!mode) {
    return null;
  }

  return { mode };
}

export function getGitDir(): string {
  return git("rev-parse --absolute-git-dir", { silent: true });
}

export function getConfigFilePath(gitDir = getGitDir()): string {
  return path.join(gitDir, CONFIG_FILE_NAME);
}

function readRawCliConfig(configFilePath: string): unknown {
  if (!fs.existsSync(configFilePath)) {
    return null;
  }

  try {
    return JSON.parse(fs.readFileSync(configFilePath, "utf-8"));
  } catch (err) {
    throw new Error(
      t("config.error.readFailure", {
        configFilePath,
        message: (err as Error).message,
      }),
    );
  }
}

export function readCliConfig(
  configFilePath = getConfigFilePath(),
): CliConfig | null {
  const rawConfig = readRawCliConfig(configFilePath) as
    | Record<string, unknown>
    | null
    | undefined;

  if (!rawConfig) {
    return null;
  }

  const branches = normalizeBranchConfig(rawConfig);
  const outputRaw = rawConfig["output"] ?? DEFAULT_OUTPUT;
  const output = normalizeOutputConfig(outputRaw);
  const locale = normalizeLocale(rawConfig["locale"] ?? DEFAULT_LOCALE);

  if (!branches || !output || !locale) {
    throw new Error(t("config.error.invalidConfig", { configFilePath }));
  }

  return { branches, output, locale };
}

export function readCliConfigSafe(configFilePath?: string): CliConfig | null {
  try {
    return readCliConfig(configFilePath ?? getConfigFilePath());
  } catch {
    return null;
  }
}

export function readBranchConfig(
  configFilePath = getConfigFilePath(),
): BranchConfig | null {
  const cliConfig = readCliConfig(configFilePath);
  return cliConfig?.branches ?? null;
}

export function readOutputConfig(
  configFilePath = getConfigFilePath(),
): OutputConfig {
  const cliConfig = readCliConfig(configFilePath);
  return cliConfig?.output ?? DEFAULT_OUTPUT;
}

export function readLocaleConfig(configFilePath = getConfigFilePath()): string {
  const cliConfig = readCliConfig(configFilePath);
  return cliConfig?.locale ?? DEFAULT_LOCALE;
}

export function readOutputConfigSafe(configFilePath?: string): OutputConfig {
  try {
    return readOutputConfig(configFilePath ?? getConfigFilePath());
  } catch {
    return DEFAULT_OUTPUT;
  }
}

export function readLocaleConfigSafe(configFilePath?: string): string {
  try {
    return readLocaleConfig(configFilePath ?? getConfigFilePath());
  } catch {
    return DEFAULT_LOCALE;
  }
}

export function writeCliConfig(
  config: {
    branches: unknown;
    output: unknown;
    locale: unknown;
  },
  configFilePath = getConfigFilePath(),
): CliConfig {
  const normalizedBranches = normalizeBranchConfig(config?.branches);
  if (!normalizedBranches) {
    throw new Error(t("config.error.invalidBranches"));
  }

  const normalizedOutput = normalizeOutputConfig(
    config?.output ?? DEFAULT_OUTPUT,
  );
  if (!normalizedOutput) {
    throw new Error(t("config.error.invalidOutput"));
  }

  const normalizedLocale = normalizeLocale(config?.locale ?? DEFAULT_LOCALE);
  if (!normalizedLocale) {
    throw new Error(t("config.error.invalidLocale"));
  }

  fs.mkdirSync(path.dirname(configFilePath), { recursive: true });
  fs.writeFileSync(
    configFilePath,
    `${JSON.stringify(
      {
        branches: normalizedBranches,
        output: normalizedOutput,
        locale: normalizedLocale,
      },
      null,
      2,
    )}\n`,
    "utf-8",
  );

  return {
    branches: normalizedBranches,
    output: normalizedOutput,
    locale: normalizedLocale,
  };
}

export function writeBranchConfig(
  branches: unknown,
  configFilePath = getConfigFilePath(),
): BranchConfig {
  const existingConfig = readCliConfigSafe(configFilePath);
  const cliConfig = writeCliConfig(
    {
      branches,
      output: existingConfig?.output ?? DEFAULT_OUTPUT,
      locale: existingConfig?.locale ?? DEFAULT_LOCALE,
    },
    configFilePath,
  );

  return cliConfig.branches;
}

export function writeOutputConfig(
  output: unknown,
  configFilePath = getConfigFilePath(),
): OutputConfig {
  const existingConfig = readCliConfig(configFilePath);

  if (!existingConfig) {
    throw new Error(t("config.error.missingBranches"));
  }

  const cliConfig = writeCliConfig(
    {
      branches: existingConfig.branches,
      output,
      locale: existingConfig.locale,
    },
    configFilePath,
  );

  return cliConfig.output;
}

export function writeLocaleConfig(
  locale: unknown,
  configFilePath = getConfigFilePath(),
): string {
  const existingConfig = readCliConfig(configFilePath);

  if (!existingConfig) {
    throw new Error(t("config.error.missingBranches"));
  }

  const cliConfig = writeCliConfig(
    {
      branches: existingConfig.branches,
      output: existingConfig.output,
      locale,
    },
    configFilePath,
  );

  return cliConfig.locale;
}

export interface ConfigureBranchConfigOptions {
  configFilePath?: string;
  prompt?: PromptFn;
  logger?: typeof log;
  knownBranches?: string[];
  initialOutputMode?: string;
  initialLocale?: string;
}

export async function configureBranchConfig(
  options: ConfigureBranchConfigOptions = {},
): Promise<CliConfig & { configFilePath: string }> {
  const {
    configFilePath = getConfigFilePath(),
    prompt = inquirer.prompt as unknown as PromptFn,
    logger = log,
    knownBranches = listKnownBranches(),
    initialOutputMode,
    initialLocale,
  } = options;

  const existingConfig = safeReadCliConfig(configFilePath, logger);
  const defaults = buildPromptDefaults(existingConfig?.branches, knownBranches);
  const defaultOutputMode =
    normalizeOutputMode(initialOutputMode) ||
    existingConfig?.output?.mode ||
    DEFAULT_OUTPUT.mode;
  const defaultLocale =
    normalizeLocale(initialLocale) || existingConfig?.locale || DEFAULT_LOCALE;

  logger.title(t("config.prompt.title"));
  logger.info(t("config.prompt.savedAt", { configFilePath }));
  if (knownBranches.length > 0) {
    logger.info(
      t("config.prompt.detectedBranches", {
        branches: knownBranches.join(", "),
      }),
    );
  }

  const answers = await prompt([
    {
      type: "input",
      name: "main",
      message: t("config.prompt.main"),
      default: defaults.main,
      validate: branchNameValidator,
    },
    {
      type: "input",
      name: "develop",
      message: t("config.prompt.develop"),
      default: defaults.develop,
      validate: branchNameValidator,
    },
    {
      type: "input",
      name: "qa",
      message: t("config.prompt.qa"),
      default: defaults.qa,
      validate: branchNameValidator,
    },
    {
      type: "list",
      name: "outputMode",
      message: t("config.prompt.outputMode"),
      default: defaultOutputMode,
      choices: buildOutputModeChoices(),
    },
    {
      type: "list",
      name: "locale",
      message: t("config.prompt.locale"),
      default: defaultLocale,
      choices: LOCALE_CHOICES,
    },
  ]);

  const { outputMode, locale, ...branchAnswers } = answers as {
    outputMode: string;
    locale: string;
    main: string;
    develop: string;
    qa: string;
  };

  const cliConfig = writeCliConfig(
    {
      branches: branchAnswers,
      output: { mode: outputMode },
      locale,
    },
    configFilePath,
  );
  setLocale(cliConfig.locale);
  const { branches, output } = cliConfig;
  logger.success(t("config.success.saved"));
  logger.info(t("config.info.main", { branch: branches.main }));
  logger.info(t("config.info.develop", { branch: branches.develop }));
  logger.info(t("config.info.qa", { branch: branches.qa }));
  logger.info(t("config.info.outputMode", { mode: output.mode }));
  logger.info(t("config.info.locale", { locale: cliConfig.locale }));

  return { ...cliConfig, configFilePath };
}

export interface EnsureBranchConfigOptions {
  configFilePath?: string;
  prompt?: PromptFn;
  logger?: typeof log;
  knownBranches?: string[];
}

export async function ensureBranchConfig(
  options: EnsureBranchConfigOptions = {},
): Promise<BranchConfig> {
  const {
    configFilePath = getConfigFilePath(),
    prompt = inquirer.prompt as unknown as PromptFn,
    logger = log,
    knownBranches,
  } = options;

  const existingConfig = safeReadCliConfig(configFilePath, logger);

  if (existingConfig) {
    return existingConfig.branches;
  }

  logger.warn(t("config.warn.missingBranchConfig"));
  const { branches } = await configureBranchConfig({
    configFilePath,
    prompt,
    logger,
    knownBranches,
  });
  return branches;
}
