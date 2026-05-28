import { log } from "../log.js";
import { ensureBranchConfig } from "../config.js";
import { t } from "../i18n.js";
import {
  checkout,
  checkoutFrom,
  checkoutTracking,
  pull,
  merge,
  push,
  branchExists,
  remoteBranchExists,
  fetchAll,
} from "../git.js";

interface BranchState {
  hasRemote: boolean;
  created: boolean;
}

function resolveAvailableRef(branch: string): string | null {
  if (remoteBranchExists(branch)) {
    return `origin/${branch}`;
  }

  if (branchExists(branch)) {
    return branch;
  }

  return null;
}

function ensureCheckedOutBranch(branch: string): BranchState | null {
  if (branchExists(branch)) {
    checkout(branch);
    return { hasRemote: remoteBranchExists(branch), created: false };
  }

  if (remoteBranchExists(branch)) {
    checkoutTracking(branch);
    return { hasRemote: true, created: false };
  }

  return null;
}

function ensureBranchFromBase(branch: string, baseBranch: string): BranchState {
  const existingBranch = ensureCheckedOutBranch(branch);
  if (existingBranch) {
    return existingBranch;
  }

  const baseRef = resolveAvailableRef(baseBranch);
  if (!baseRef) {
    throw new Error(t("sprintStart.error.baseMissing", { branch: baseBranch }));
  }

  checkoutFrom(branch, baseRef);
  log.warn(t("sprintStart.warn.branchCreated", { branch, baseBranch }));
  return { hasRemote: false, created: true };
}

export interface SprintStartOpts {
  sprint: string;
}

export async function sprintStart(opts: SprintStartOpts): Promise<void> {
  const { sprint } = opts;
  const releaseBranch = `release/${sprint}`;
  const { main, develop, qa } = await ensureBranchConfig();
  const mainMergeRef = resolveAvailableRef(main);

  if (!mainMergeRef) {
    throw new Error(t("sprintStart.error.mainMissing", { main }));
  }

  log.title(t("sprintStart.title", { sprint }));
  fetchAll();

  // 1. Alinhar qa com main
  log.step(t("sprintStart.step.align", { target: qa, source: main }));
  const qaState = ensureBranchFromBase(qa, main);
  if (qaState.hasRemote) {
    pull();
  }
  merge(mainMergeRef);
  push(qa);
  log.success(t("sprintStart.success.aligned", { target: qa, source: main }));

  // 2. Alinhar develop com main
  log.step(t("sprintStart.step.align", { target: develop, source: main }));
  const developState = ensureBranchFromBase(develop, main);
  if (developState.hasRemote) {
    pull();
  }
  merge(mainMergeRef);
  push(develop);
  log.success(
    t("sprintStart.success.aligned", { target: develop, source: main }),
  );

  // 3. Criar release branch
  log.step(t("sprintStart.step.createRelease", { releaseBranch }));
  const mainState = ensureCheckedOutBranch(main);
  if (!mainState) {
    throw new Error(t("sprintStart.error.mainMissing", { main }));
  }
  if (mainState.hasRemote) {
    pull();
  }
  checkout(releaseBranch, true);
  push(releaseBranch);
  log.success(t("sprintStart.success.releaseCreated", { releaseBranch, main }));

  log.title(t("sprintStart.complete"));
}
