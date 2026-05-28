import { log } from "../log.js";
import { ensureBranchConfig } from "../config.js";
import { t } from "../i18n.js";
import { resolveFeatureBranchContext } from "../feature-branch.js";
import { checkout, pull, push, merge, fetchAll } from "../git.js";

export interface FeaturePromoteDevOpts {
  id?: string;
  desc?: string;
  featureBranch?: string;
}

export async function featurePromoteDev(
  opts: FeaturePromoteDevOpts = {},
): Promise<void> {
  const { id, desc, featureBranch } = resolveFeatureBranchContext(opts);
  const releaseDevBranch = `release-dev/${id}-${desc}`;
  const { develop } = await ensureBranchConfig();

  log.title(t("featurePromoteDev.title", { featureBranch }));
  fetchAll();

  // 1. Criar release-dev a partir da feature
  log.step(
    t("featurePromoteDev.step.create", {
      releaseBranch: releaseDevBranch,
      featureBranch,
    }),
  );
  checkout(featureBranch);
  pull();
  checkout(releaseDevBranch, true);

  // 2. Sincronizar com develop
  log.step(t("featurePromoteDev.step.sync", { branch: develop }));
  merge(`origin/${develop}`);

  // 3. Push
  push(releaseDevBranch);
  log.success(
    t("featurePromoteDev.success.ready", { releaseBranch: releaseDevBranch }),
  );
  log.info(
    t("featurePromoteDev.info.openPr", {
      releaseBranch: releaseDevBranch,
      branch: develop,
    }),
  );
}
