import { readFileSync } from "node:fs";
import { readLocaleConfigSafe, readOutputConfigSafe } from "../config.js";
import { resolveLocaleFromEnv, setLocale, t } from "../i18n.js";
import { log, setLogOutputMode } from "../log.js";
import { CommandFactory } from "./command-factory.js";
import { composeCli } from "./composers.js";
import { createCliHandlers } from "./handlers.js";

const CLI_NAME = "xgf";
const PACKAGE_JSON_URL = new URL("../../../package.json", import.meta.url);

let fatalErrorHandled = false;
let fatalHandlersRegistered = false;

function readCliVersion(): string {
  try {
    const raw = readFileSync(PACKAGE_JSON_URL, "utf-8");
    const parsed = JSON.parse(raw) as { version?: unknown };

    if (typeof parsed.version === "string" && parsed.version.trim()) {
      return parsed.version.trim();
    }
  } catch {
    // Fallback keeps the command usable if package metadata is unavailable.
  }

  return "0.0.0";
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message.trim();
  }

  if (typeof error === "string" && error.trim()) {
    return error.trim();
  }

  return t("cli.error.unexpected");
}

function getExitCode(error: unknown): number {
  if (typeof error === "object" && error !== null && "exitCode" in error) {
    const exitCode = (error as { exitCode?: unknown }).exitCode;

    if (typeof exitCode === "number") {
      return exitCode;
    }
  }

  return 1;
}

function exitWithCliError(error: unknown): never {
  if (!fatalErrorHandled) {
    fatalErrorHandled = true;
    log.error(getErrorMessage(error));
  }

  process.exit(getExitCode(error));
}

function registerFatalErrorHandlers(): void {
  if (fatalHandlersRegistered) {
    return;
  }

  fatalHandlersRegistered = true;
  process.on("uncaughtException", (error) => {
    exitWithCliError(error);
  });
  process.on("unhandledRejection", (reason) => {
    exitWithCliError(reason);
  });
}

export function createCliProgram() {
  setLocale(resolveLocaleFromEnv() || readLocaleConfigSafe());
  setLogOutputMode(readOutputConfigSafe().mode);

  const factory = new CommandFactory();
  const program = factory.createProgram({
    name: CLI_NAME,
    description: t("cli.description"),
    version: readCliVersion(),
  });

  return composeCli(program, factory, createCliHandlers());
}

export async function runCli(argv: string[] = process.argv): Promise<void> {
  fatalErrorHandled = false;
  registerFatalErrorHandlers();

  await createCliProgram()
    .parseAsync(argv)
    .catch((error: unknown) => {
      exitWithCliError(error);
    });
}
