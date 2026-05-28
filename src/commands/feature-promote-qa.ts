import { log } from "../log.js";
import { ensureBranchConfig } from "../config.js";
import { t } from "../i18n.js";
import { resolveFeatureBranchContext } from "../feature-branch.js";
import { checkout, pull, push, merge, fetchAll } from "../git.js";

export interface FeaturePromoteQaOpts {
  id?: string;
  desc?: string;
  featureBranch?: string;
}

export async function featurePromoteQa(
  opts: FeaturePromoteQaOpts = {},
): Promise<void> {
  const { id, desc, featureBranch } = resolveFeatureBranchContext(opts);
  const releaseQaBranch = `release-qa/${id}-${desc}`;
  const { qa } = await ensureBranchConfig();

  log.title(t("featurePromoteQa.title", { featureBranch }));
  fetchAll();

  // 1. Criar release-qa a partir da feature
  log.step(
    t("featurePromoteQa.step.create", {
      releaseBranch: releaseQaBranch,
      featureBranch,
    }),
  );
  checkout(featureBranch);
  pull();
  checkout(releaseQaBranch, true);

  // 2. Sincronizar com qa
  log.step(t("featurePromoteQa.step.sync", { branch: qa }));
  merge(`origin/${qa}`);

  // 3. Push
  push(releaseQaBranch);
  log.success(
    t("featurePromoteQa.success.ready", { releaseBranch: releaseQaBranch }),
  );
  log.info(
    t("featurePromoteQa.info.openPr", {
      releaseBranch: releaseQaBranch,
      branch: qa,
    }),
  );
}
