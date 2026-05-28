import { execSync } from "node:child_process";
import { t } from "./i18n.js";

interface GitOptions {
  silent?: boolean;
  allowFailure?: boolean;
}

export function git(cmd: string, opts: GitOptions = {}): string {
  const { silent = false, allowFailure = false } = opts;
  try {
    const result = execSync(`git ${cmd}`, {
      encoding: "utf-8",
      stdio: silent ? "pipe" : ["pipe", "pipe", "pipe"],
    });
    return result.trim();
  } catch (err: unknown) {
    if (allowFailure) return "";
    const message =
      err instanceof Error
        ? (err as Error & { stderr?: string }).stderr || err.message
        : String(err);
    throw new Error(t("git.error.commandFailed", { cmd, message }));
  }
}

export function currentBranch(): string {
  return git("rev-parse --abbrev-ref HEAD", { silent: true });
}

export function statusPorcelain(): string {
  return git("status --porcelain", { silent: true });
}

interface EnsureCleanWorktreeError extends Error {
  exitCode: number;
}

export function ensureCleanWorktree(action = "continuar"): void {
  const changes = statusPorcelain()
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !line.startsWith("?? "));

  if (changes.length === 0) {
    return;
  }

  const files = changes.map((line) => line.slice(3)).filter(Boolean);
  const preview = files.slice(0, 5).join(", ");
  const remaining =
    files.length > 5
      ? t("git.pending.remaining", { count: files.length - 5 })
      : "";
  const details = preview
    ? t("git.pending.details", { preview, remaining })
    : "";
  const error = new Error(
    t("git.pending.error", { action, details }),
  ) as EnsureCleanWorktreeError;
  error.exitCode = 1;
  throw error;
}

export function branchExists(branch: string): boolean {
  const result = git(`rev-parse --verify ${branch}`, {
    silent: true,
    allowFailure: true,
  });
  return result !== "";
}

export function remoteBranchExists(branch: string): boolean {
  const result = git(`ls-remote --heads origin ${branch}`, {
    silent: true,
    allowFailure: true,
  });
  return result !== "" && result.length > 0;
}

interface ResolveAvailableRefOptions {
  preferRemote?: boolean;
}

export function resolveAvailableRef(
  branch: string,
  { preferRemote = false }: ResolveAvailableRefOptions = {},
): string | null {
  const localExists = branchExists(branch);
  const remoteExists = remoteBranchExists(branch);

  if (preferRemote && remoteExists) {
    return `origin/${branch}`;
  }

  if (localExists) {
    return branch;
  }

  if (remoteExists) {
    return `origin/${branch}`;
  }

  return null;
}

export function checkoutTracking(branch: string): void {
  git(`checkout -b ${branch} --track origin/${branch}`);
}

export function checkoutFrom(branch: string, startPoint: string): void {
  git(`checkout -b ${branch} ${startPoint}`);
}

export function checkout(branch: string, create = false): void {
  if (create) {
    git(`checkout -b ${branch}`);
  } else {
    git(`checkout ${branch}`);
  }
}

export function pull(): void {
  git("pull");
}

export function addAll(): void {
  git("add -A");
}

export function commit(message: string): void {
  const escapedMessage = String(message)
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"');
  git(`commit -m "${escapedMessage}"`);
}

export function push(branch: string, force = false): void {
  const forceFlag = force ? "--force-with-lease" : "";
  git(`push ${forceFlag} -u origin ${branch}`);
}

export function merge(branch: string, noEdit = true): void {
  const flags = noEdit ? "--no-edit" : "";
  git(`merge ${flags} ${branch}`);
}

export function deleteBranchLocal(branch: string): void {
  git(`branch -D ${branch}`, { allowFailure: true });
}

export function logExclusive(branchA: string, branchB: string): string {
  return (
    git(`log --oneline ${branchA} ^${branchB}`, {
      silent: true,
      allowFailure: true,
    }) || ""
  );
}

export function diffNameStatus(from: string, to: string): string {
  return (
    git(`diff --name-status ${from}..${to}`, {
      silent: true,
      allowFailure: true,
    }) || ""
  );
}

export function revListCount(branchA: string, branchB: string): string {
  return (
    git(`rev-list --left-right --count ${branchA}...${branchB}`, {
      silent: true,
      allowFailure: true,
    }) || "0\t0"
  );
}

export function createTag(tag: string, message: string): void {
  git(`tag -a ${tag} -m "${message}"`);
  git(`push origin ${tag}`);
}

export function fetchAll(): void {
  git("fetch --all", { silent: true });
}
