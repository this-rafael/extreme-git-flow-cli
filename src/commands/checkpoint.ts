import { addAll, commit, currentBranch, statusPorcelain } from "../git.js";
import { t } from "../i18n.js";
import { log } from "../log.js";

function buildCheckpointMessage(branch: string, changeCount: number): string {
  const normalizedBranch = branch || "detached-head";
  const label =
    changeCount === 1
      ? t("checkpoint.message.single")
      : t("checkpoint.message.multiple", { count: changeCount });
  return `checkpoint(${normalizedBranch}): ${label}`;
}

export async function checkpoint(): Promise<void> {
  const status = statusPorcelain();
  const changes = status
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (changes.length === 0) {
    log.warn(t("checkpoint.warn.noChanges"));
    return;
  }

  const branch = currentBranch();
  const message = buildCheckpointMessage(branch, changes.length);

  log.title(t("checkpoint.title"));
  log.step(t("checkpoint.step.stage"));
  addAll();
  log.step(t("checkpoint.step.commit"));
  commit(message);
  log.success(t("checkpoint.success.created", { message }));
}

export { buildCheckpointMessage };
