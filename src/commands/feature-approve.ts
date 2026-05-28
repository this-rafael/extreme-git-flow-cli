import { log } from "../log.js";
import { ensureBranchConfig } from "../config.js";
import { t } from "../i18n.js";
import { checkout, pull, push, merge, fetchAll } from "../git.js";

export interface FeatureApproveOpts {
  id: string;
  desc: string;
  sprint: string;
}

export async function featureApprove(opts: FeatureApproveOpts): Promise<void> {
  const { id, desc, sprint } = opts;
  const featureBranch = `feature/${id}-${desc}`;
  const releaseBranch = `release/${sprint}`;
  const { develop, qa } = await ensureBranchConfig();

  log.title(t("featureApprove.title", { featureBranch }));
  fetchAll();

  // 1. Merge feature na release
  log.step(t("featureApprove.step.merge", { featureBranch, releaseBranch }));
  checkout(releaseBranch);
  pull();
  merge(featureBranch);
  push(releaseBranch);
  log.success(
    t("featureApprove.success.integrated", { featureBranch, releaseBranch }),
  );

  log.info(t("featureApprove.info.mergeBack", { develop, qa }));
}
