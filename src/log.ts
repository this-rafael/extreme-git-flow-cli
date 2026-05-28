import chalk from "chalk";

export const LOG_OUTPUT_MODES = Object.freeze({
  FULL: "full",
  COMPACT: "compact",
} as const);

export type LogOutputMode =
  (typeof LOG_OUTPUT_MODES)[keyof typeof LOG_OUTPUT_MODES];

const COMPACT_HIDDEN_LEVELS = new Set(["step", "title"]);

let currentOutputMode: LogOutputMode = LOG_OUTPUT_MODES.FULL;

export function normalizeLogOutputMode(mode: unknown): LogOutputMode {
  const normalized = typeof mode === "string" ? mode.trim().toLowerCase() : "";

  if (
    normalized === LOG_OUTPUT_MODES.COMPACT ||
    normalized === "minimal" ||
    normalized === "rtk"
  ) {
    return LOG_OUTPUT_MODES.COMPACT;
  }

  return LOG_OUTPUT_MODES.FULL;
}

export function setLogOutputMode(mode: unknown): LogOutputMode {
  currentOutputMode = normalizeLogOutputMode(mode);
  return currentOutputMode;
}

export function getLogOutputMode(): LogOutputMode {
  return currentOutputMode;
}

function shouldWrite(level: string): boolean {
  return !(
    currentOutputMode === LOG_OUTPUT_MODES.COMPACT &&
    COMPACT_HIDDEN_LEVELS.has(level)
  );
}

export const log = {
  info: (msg: string) => {
    if (!shouldWrite("info")) return;
    console.log(chalk.blue("ℹ"), msg);
  },
  success: (msg: string) => {
    if (!shouldWrite("success")) return;
    console.log(chalk.green("✔"), msg);
  },
  warn: (msg: string) => {
    if (!shouldWrite("warn")) return;
    console.log(chalk.yellow("⚠"), msg);
  },
  error: (msg: string) => {
    if (!shouldWrite("error")) return;
    console.log(chalk.red("✖"), msg);
  },
  step: (msg: string) => {
    if (!shouldWrite("step")) return;
    console.log(chalk.cyan("→"), msg);
  },
  title: (msg: string) => {
    if (!shouldWrite("title")) return;
    console.log(chalk.bold.underline(`\n${msg}\n`));
  },
};
