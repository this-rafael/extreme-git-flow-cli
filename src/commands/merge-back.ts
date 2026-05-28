import { log } from "../log.js";
import { ensureBranchConfig } from "../config.js";
import { t } from "../i18n.js";
import { checkout, pull, push, merge, fetchAll } from "../git.js";

export interface MergeBackOpts {
  id: string;
  desc: string;
  sprint: string;
}

export async function mergeBack(opts: MergeBackOpts): Promise<void> {
  const { id, desc, sprint } = opts;
  const releaseBranch = `release/${sprint}`;
  const mbDevBranch = `merge-back/release/feature-${id}-${desc}-to-dev`;
  const mbQaBranch = `merge-back/release/feature-${id}-${desc}-to-qa`;
  const { develop, qa } = await ensureBranchConfig();

  log.title(t("mergeBack.title", { featureRef: `${id}-${desc}` }));
  fetchAll();

  // 1. Merge-back para develop
  log.step(t("mergeBack.step.create", { branch: mbDevBranch }));
  checkout(releaseBranch);
  pull();
  checkout(mbDevBranch, true);
  merge(`origin/${develop}`);
  push(mbDevBranch);
  log.success(t("mergeBack.success.ready", { branch: mbDevBranch }));
  log.info(
    t("mergeBack.info.openPr", { branch: mbDevBranch, target: develop }),
  );

  // 2. Merge-back para qa
  log.step(t("mergeBack.step.create", { branch: mbQaBranch }));
  checkout(releaseBranch);
  checkout(mbQaBranch, true);
  merge(`origin/${qa}`);
  push(mbQaBranch);
  log.success(t("mergeBack.success.ready", { branch: mbQaBranch }));
  log.info(t("mergeBack.info.openPr", { branch: mbQaBranch, target: qa }));

  log.title(t("mergeBack.complete"));
}
