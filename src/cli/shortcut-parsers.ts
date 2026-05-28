import type {
  FeatureIdentityOptions,
  FeatureIdentityWithSprintOptions,
  HotfixOptions,
  OptionalFeatureIdentityOptions,
  RecreateCommandOptions,
} from "./types.js";
import { t } from "../i18n.js";

type ShortcutUsageError = Error & { exitCode: number };

export function createShortcutUsageError(
  commandName: string,
  preferredUsage: string,
  legacyUsage?: string,
): ShortcutUsageError {
  const legacyMessage = legacyUsage
    ? t("cli.error.legacyFormat", { legacyUsage })
    : "";
  const error = new Error(
    t("cli.error.invalidUsage", {
      commandName,
      preferredUsage,
      legacyMessage,
    }),
  ) as ShortcutUsageError;
  error.exitCode = 1;
  return error;
}

export function normalizeShortcutArg(
  value: unknown,
  commandName: string,
  preferredUsage: string,
  legacyUsage?: string,
): string {
  const normalized = typeof value === "string" ? value.trim() : "";

  if (!normalized) {
    throw createShortcutUsageError(commandName, preferredUsage, legacyUsage);
  }

  return normalized;
}

function parseCombinedFeatureRef(
  featureRef: unknown,
  commandName: string,
  preferredUsage: string,
  legacyUsage?: string,
): FeatureIdentityOptions {
  const normalizedFeature = normalizeShortcutArg(
    featureRef,
    commandName,
    preferredUsage,
    legacyUsage,
  );
  const separatorIndex = normalizedFeature.indexOf("/");

  if (separatorIndex <= 0 || separatorIndex >= normalizedFeature.length - 1) {
    throw createShortcutUsageError(commandName, preferredUsage, legacyUsage);
  }

  return {
    id: normalizedFeature.slice(0, separatorIndex).trim(),
    desc: normalizedFeature.slice(separatorIndex + 1).trim(),
  };
}

export function parseFeatureIdDescArgs(
  commandName: string,
  feature: unknown,
  desc: unknown,
): FeatureIdentityOptions {
  const preferredUsage = `xgf ${commandName} <id>/<desc>`;
  const legacyUsage = `xgf ${commandName} <id> <desc>`;

  if (typeof desc === "string" && desc.trim()) {
    return {
      id: normalizeShortcutArg(
        feature,
        commandName,
        preferredUsage,
        legacyUsage,
      ),
      desc: normalizeShortcutArg(
        desc,
        commandName,
        preferredUsage,
        legacyUsage,
      ),
    };
  }

  return parseCombinedFeatureRef(
    feature,
    commandName,
    preferredUsage,
    legacyUsage,
  );
}

export function parseOptionalFeatureIdDescArgs(
  commandName: string,
  feature: unknown,
  desc: unknown,
): OptionalFeatureIdentityOptions {
  const preferredUsage = `xgf ${commandName} [<id>/<desc>]`;
  const legacyUsage = `xgf ${commandName} [<id> <desc>]`;

  if (typeof feature !== "string" || !feature.trim()) {
    return {};
  }

  if (typeof desc === "string" && desc.trim()) {
    return {
      id: normalizeShortcutArg(
        feature,
        commandName,
        preferredUsage,
        legacyUsage,
      ),
      desc: normalizeShortcutArg(
        desc,
        commandName,
        preferredUsage,
        legacyUsage,
      ),
    };
  }

  return parseCombinedFeatureRef(
    feature,
    commandName,
    preferredUsage,
    legacyUsage,
  );
}

export function parseFeatureIdDescSprintArgs(
  commandName: string,
  feature: unknown,
  descOrSprint: unknown,
  sprint: unknown,
): FeatureIdentityWithSprintOptions {
  const preferredUsage = `xgf ${commandName} <id>/<desc> <sprint>`;
  const legacyUsage = `xgf ${commandName} <id> <desc> <sprint>`;

  if (typeof sprint === "string" && sprint.trim()) {
    return {
      id: normalizeShortcutArg(
        feature,
        commandName,
        preferredUsage,
        legacyUsage,
      ),
      desc: normalizeShortcutArg(
        descOrSprint,
        commandName,
        preferredUsage,
        legacyUsage,
      ),
      sprint: normalizeShortcutArg(
        sprint,
        commandName,
        preferredUsage,
        legacyUsage,
      ),
    };
  }

  const parsedFeature = parseCombinedFeatureRef(
    feature,
    commandName,
    preferredUsage,
    legacyUsage,
  );
  return {
    ...parsedFeature,
    sprint: normalizeShortcutArg(
      descOrSprint,
      commandName,
      preferredUsage,
      legacyUsage,
    ),
  };
}

export function parseFeatureIdDescOptionalSprintArgs(
  commandName: string,
  feature: unknown,
  descOrSprint: unknown,
  sprint: unknown,
): HotfixOptions {
  const preferredUsage = `xgf ${commandName} <id>/<desc> [sprint]`;
  const legacyUsage = `xgf ${commandName} <id> <desc> [sprint]`;

  if (typeof sprint === "string" && sprint.trim()) {
    return {
      id: normalizeShortcutArg(
        feature,
        commandName,
        preferredUsage,
        legacyUsage,
      ),
      desc: normalizeShortcutArg(
        descOrSprint,
        commandName,
        preferredUsage,
        legacyUsage,
      ),
      sprint: normalizeShortcutArg(
        sprint,
        commandName,
        preferredUsage,
        legacyUsage,
      ),
    };
  }

  if (typeof feature === "string" && feature.includes("/")) {
    const parsedFeature = parseCombinedFeatureRef(
      feature,
      commandName,
      preferredUsage,
      legacyUsage,
    );
    const sprintName =
      typeof descOrSprint === "string" ? descOrSprint.trim() : "";

    return sprintName
      ? { ...parsedFeature, sprint: sprintName }
      : parsedFeature;
  }

  return {
    id: normalizeShortcutArg(feature, commandName, preferredUsage, legacyUsage),
    desc: normalizeShortcutArg(
      descOrSprint,
      commandName,
      preferredUsage,
      legacyUsage,
    ),
  };
}

export function parseRecreateTarget(target: unknown): RecreateCommandOptions {
  const preferredUsage = "xgf rc <develop|qa|all>";
  const normalizedTarget = normalizeShortcutArg(
    target,
    "rc",
    preferredUsage,
  ).toLowerCase();

  if (normalizedTarget === "develop" || normalizedTarget === "dev") {
    return { develop: true };
  }

  if (normalizedTarget === "qa") {
    return { qa: true };
  }

  if (normalizedTarget === "all") {
    return { all: true };
  }

  throw createShortcutUsageError("rc", preferredUsage);
}
