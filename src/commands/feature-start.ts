import { log } from "../log.js";
import { t } from "../i18n.js";
import {
  checkoutFrom,
  push,
  fetchAll,
  ensureCleanWorktree,
  resolveAvailableRef,
  branchExists,
  remoteBranchExists,
} from "../git.js";

export interface FeatureStartOpts {
  id: string;
  desc: string;
  sprint: string;
}

export async function featureStart(opts: FeatureStartOpts): Promise<void> {
  const { id, desc, sprint } = opts;
  const featureBranch = `feature/${id}-${desc}`;
  const releaseBranch = `release/${sprint}`;

  log.title(t("featureStart.title", { featureBranch }));
  ensureCleanWorktree(`criar a feature ${featureBranch}`);
  fetchAll();

  const releaseRef = resolveAvailableRef(releaseBranch, { preferRemote: true });
  if (!releaseRef) {
    throw new Error(t("featureStart.error.releaseMissing", { releaseBranch }));
  }

  if (branchExists(featureBranch) || remoteBranchExists(featureBranch)) {
    throw new Error(t("featureStart.error.branchExists", { featureBranch }));
  }

  // 1. Criar feature a partir da release
  log.step(t("featureStart.step.from", { releaseRef }));
  checkoutFrom(featureBranch, releaseRef);
  push(featureBranch);

  log.success(
    t("featureStart.success.created", { featureBranch, releaseBranch }),
  );
  log.info(
    t("featureStart.info.openFrozenPr", { featureBranch, releaseBranch }),
  );
}
