import { log } from "../log.js";
import { ensureBranchConfig } from "../config.js";
import { t } from "../i18n.js";
import { checkout, pull, push, merge, createTag, fetchAll } from "../git.js";

export interface SprintCloseOpts {
  sprint: string;
  tag?: string;
}

export async function sprintClose(opts: SprintCloseOpts): Promise<void> {
  const { sprint, tag } = opts;
  const releaseBranch = `release/${sprint}`;
  const versionTag = tag || `release-${sprint}`;
  const { main } = await ensureBranchConfig();

  log.title(t("sprintClose.title", { sprint }));
  fetchAll();

  // 1. Checkout release e garantir atualizada
  log.step(t("sprintClose.step.verify", { releaseBranch }));
  checkout(releaseBranch);
  pull();

  // 2. Merge release em main
  log.step(t("sprintClose.step.merge", { main }));
  checkout(main);
  pull();
  merge(releaseBranch);
  push(main);
  log.success(t("sprintClose.success.merged", { main }));

  // 3. Criar tag
  log.step(t("sprintClose.step.tag", { versionTag }));
  createTag(versionTag, `Release ${sprint}`);
  log.success(t("sprintClose.success.tagCreated", { versionTag }));

  log.title(t("sprintClose.complete"));
  log.info(t("sprintClose.info.deploy"));
}
