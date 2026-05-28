import { branchExists, currentBranch } from "./git.js";
import { t } from "./i18n.js";

export interface FeatureBranchContext {
  featureBranch: string;
  id: string;
  desc: string;
}

interface FeatureBranchError extends Error {
  exitCode: number;
}

function createFeatureBranchError(message: string): FeatureBranchError {
  const error = new Error(message) as FeatureBranchError;
  error.exitCode = 1;
  return error;
}

function parseFeatureBranchName(featureBranch: string): FeatureBranchContext {
  if (!featureBranch.startsWith("feature/")) {
    throw createFeatureBranchError(
      t("featureBranch.error.requireFeatureOrArgs"),
    );
  }

  const branchRef = featureBranch.slice("feature/".length);
  const separatorIndex = branchRef.indexOf("-");

  if (separatorIndex <= 0 || separatorIndex >= branchRef.length - 1) {
    throw createFeatureBranchError(
      t("featureBranch.error.invalidPattern", { featureBranch }),
    );
  }

  return {
    featureBranch,
    id: branchRef.slice(0, separatorIndex).trim(),
    desc: branchRef.slice(separatorIndex + 1).trim(),
  };
}

interface FeatureBranchOpts {
  id?: string;
  desc?: string;
}

export function resolveFeatureBranchContext(
  opts: FeatureBranchOpts = {},
): FeatureBranchContext {
  const hasId = typeof opts.id === "string" && opts.id.trim();
  const hasDesc = typeof opts.desc === "string" && opts.desc.trim();

  if ((hasId && !hasDesc) || (!hasId && hasDesc)) {
    throw createFeatureBranchError(
      t("featureBranch.error.requireIdAndDescTogether"),
    );
  }

  if (hasId && hasDesc) {
    const id = (opts.id as string).trim();
    const desc = (opts.desc as string).trim();
    const featureBranch = `feature/${id}-${desc}`;

    if (!branchExists(featureBranch)) {
      throw createFeatureBranchError(
        t("featureBranch.error.localBranchMissing", { featureBranch }),
      );
    }

    return { featureBranch, id, desc };
  }

  return parseFeatureBranchName(currentBranch());
}
