import { log } from "../log.js";
import { ensureBranchConfig } from "../config.js";
import { t } from "../i18n.js";
import {
  fetchAll,
  logExclusive,
  diffNameStatus,
  revListCount,
} from "../git.js";

export async function delta(): Promise<void> {
  const { develop, qa } = await ensureBranchConfig();

  log.title(t("delta.title", { develop, qa }));
  fetchAll();

  // Camada 1 — Commits exclusivos
  log.step(t("delta.step.layerExclusive"));
  const counts = revListCount(`origin/${develop}`, `origin/${qa}`);
  const [developOnly, qaOnly] = counts.split("\t").map(Number);
  log.info(
    t("delta.info.exclusiveCount", { branch: develop, count: developOnly }),
  );
  log.info(t("delta.info.exclusiveCount", { branch: qa, count: qaOnly }));

  // Detalhe dos commits
  if (developOnly > 0) {
    log.step(t("delta.step.missingCommits", { source: develop, target: qa }));
    const commits = logExclusive(`origin/${develop}`, `origin/${qa}`);
    commits
      .split("\n")
      .slice(0, 20)
      .forEach((c) => log.info(`    ${c}`));
    if (developOnly > 20) {
      log.warn(t("delta.warn.moreCommits", { count: developOnly - 20 }));
    }
  }

  if (qaOnly > 0) {
    log.step(t("delta.step.missingCommits", { source: qa, target: develop }));
    const commits = logExclusive(`origin/${qa}`, `origin/${develop}`);
    commits
      .split("\n")
      .slice(0, 20)
      .forEach((c) => log.info(`    ${c}`));
    if (qaOnly > 20) {
      log.warn(t("delta.warn.moreCommits", { count: qaOnly - 20 }));
    }
  }

  // Camada 2 — Arquivos divergentes
  log.step(t("delta.step.layerFiles"));
  const fileDiff = diffNameStatus(`origin/${develop}`, `origin/${qa}`);
  if (fileDiff) {
    const files = fileDiff.split("\n").filter(Boolean);
    log.info(t("delta.info.totalFiles", { count: files.length }));
    files.slice(0, 30).forEach((f) => log.info(`    ${f}`));
    if (files.length > 30) {
      log.warn(t("delta.warn.moreFiles", { count: files.length - 30 }));
    }
  } else {
    log.success(t("delta.success.noFiles"));
  }

  // Camada 3 — Resumo
  log.step(t("delta.step.layerSummary"));
  if (developOnly === 0 && qaOnly === 0) {
    log.success(t("delta.success.aligned", { develop, qa }));
  } else {
    log.warn(t("delta.warn.detected"));
    log.info(t("delta.info.category.dev"));
    log.info(t("delta.info.category.qa"));
    log.info(t("delta.info.category.hotfix"));
    log.info(t("delta.info.category.mergeBack"));
    log.info(t("delta.info.category.history"));
    log.info(t("delta.info.category.invalid"));
  }

  log.title(t("delta.complete"));
}
