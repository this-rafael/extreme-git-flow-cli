import {
  configureBranchConfig,
  getConfigFilePath,
  normalizeLocale,
  normalizeOutputConfig,
  readCliConfig,
  writeLocaleConfig,
  writeOutputConfig,
} from "../config.js";
import { setLocale, t } from "../i18n.js";
import { log } from "../log.js";

export interface ConfigOpts {
  show?: boolean;
  output?: string;
  locale?: string;
}

function showCurrentConfig(configFilePath: string): void {
  try {
    const cliConfig = readCliConfig(configFilePath);

    if (!cliConfig) {
      log.warn(t("config.current.none"));
      log.info(t("config.current.hintCreate"));
      return;
    }

    const { branches, output, locale } = cliConfig;
    log.title(t("config.current.title"));
    log.info(t("config.current.file", { configFilePath }));
    log.info(t("config.info.main", { branch: branches.main }));
    log.info(t("config.info.develop", { branch: branches.develop }));
    log.info(t("config.info.qa", { branch: branches.qa }));
    log.info(t("config.info.outputMode", { mode: output.mode }));
    log.info(t("config.info.locale", { locale }));
  } catch (err) {
    log.warn((err as Error).message);
    log.info(t("config.current.hintRecreate"));
  }
}

export async function config(opts: ConfigOpts): Promise<void> {
  const configFilePath = getConfigFilePath();
  const requestedOutput = opts.output
    ? normalizeOutputConfig({ mode: opts.output })
    : null;
  const requestedLocale = opts.locale ? normalizeLocale(opts.locale) : null;

  if (opts.output || opts.locale) {
    if (opts.output && !requestedOutput) {
      log.error(t("config.error.invalidOutput"));
      return;
    }

    if (opts.locale && !requestedLocale) {
      log.error(t("config.error.invalidLocale"));
      return;
    }

    try {
      const currentConfig = readCliConfig(configFilePath);

      if (!currentConfig) {
        await configureBranchConfig({
          configFilePath,
          logger: log,
          initialOutputMode: requestedOutput?.mode,
          initialLocale: requestedLocale ?? undefined,
        });
      } else {
        if (requestedOutput) {
          const output = writeOutputConfig(requestedOutput, configFilePath);
          log.success(t("config.success.outputUpdated", { mode: output.mode }));
        }

        if (requestedLocale) {
          const locale = writeLocaleConfig(requestedLocale, configFilePath);
          setLocale(locale);
          log.success(t("config.success.localeUpdated", { locale }));
        }
      }

      if (opts.show) {
        showCurrentConfig(configFilePath);
      }
      return;
    } catch (err) {
      log.warn((err as Error).message);
      log.info(t("config.current.hintRecreate"));
      return;
    }
  }

  if (opts.show) {
    showCurrentConfig(configFilePath);
    return;
  }

  await configureBranchConfig({ configFilePath, logger: log });
}
