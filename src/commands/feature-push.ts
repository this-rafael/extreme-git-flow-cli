import path from "node:path";
import inquirer from "inquirer";
import { log } from "../log.js";
import { resolveFeatureBranchContext } from "../feature-branch.js";
import {
  branchExists,
  checkout,
  checkoutFrom,
  git,
  push,
  remoteBranchExists,
} from "../git.js";

type PromptFn = (
  questions: Array<{
    name: string;
    type?: string;
    message?: string;
    choices?: ReadonlyArray<{ value: string; name?: string }>;
    default?: unknown;
    validate?: unknown;
    [key: string]: unknown;
  }>,
) => Promise<Record<string, unknown>>;

const CHECKPOINT_SUBJECT_PREFIX = "checkpoint(";
const ALL_CHANGED_FILES_VALUE = "__all_changed_files__";

interface StatusEntry {
  status: string;
  displayPath: string;
  pathspecs: string[];
  name: string;
  depth: number;
}

interface DirectoryNode {
  name: string;
  fullPath: string;
  directories: Map<string, DirectoryNode>;
  files: StatusEntry[];
  fileCount: number;
  pathspecs: Set<string>;
}

interface SelectionResult {
  stageAll: boolean;
  pathspecs: string[];
}

interface CommitDescription {
  sha: string;
  subject: string;
  isCheckpoint: boolean;
  isMerge: boolean;
}

interface ReopenedCheckpointSelectionState {
  backupBranch: string;
}

interface NodeValue {
  pathspecs: string[];
}

export interface FeaturePushOpts {
  id?: string;
  desc?: string;
  featureBranch?: string;
  commitMessage?: string;
  message?: string;
  prompt?: PromptFn;
}

function splitLines(value: unknown): string[] {
  return String(value || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function splitRawLines(value: unknown): string[] {
  return String(value || "")
    .split("\n")
    .map((line) => line.replace(/\r$/, ""))
    .filter(Boolean);
}

function escapeGitMessage(message: string): string {
  return String(message).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function escapeGitPathspec(pathspec: string): string {
  return String(pathspec).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function createFeaturePushError(
  message: string,
): Error & { exitCode?: number } {
  const error = Object.assign(new Error(message), { exitCode: 1 });
  return error;
}

function isCheckpointSubject(subject: unknown): boolean {
  return String(subject || "").startsWith(CHECKPOINT_SUBJECT_PREFIX);
}

function parseStatusEntry(line: string): StatusEntry | null {
  const hasTwoCharStatus = line.length >= 3 && line[2] === " ";
  const hasTrimmedLeadingSpace = line.length >= 2 && line[1] === " ";
  const status = hasTwoCharStatus
    ? line.slice(0, 2)
    : hasTrimmedLeadingSpace
      ? ` ${line[0]}`
      : "";
  const rawPath = hasTwoCharStatus
    ? line.slice(3).trim()
    : hasTrimmedLeadingSpace
      ? line.slice(2).trim()
      : "";

  if (!status || !rawPath) {
    return null;
  }

  if (rawPath.includes(" -> ")) {
    const [previousPath, nextPath] = rawPath
      .split(" -> ")
      .map((item) => item.trim());
    const displayPath = nextPath || previousPath;

    return {
      status,
      displayPath,
      pathspecs: [previousPath, nextPath].filter(Boolean),
      name: path.posix.basename(displayPath),
      depth: Math.max(0, displayPath.split("/").length - 1),
    };
  }

  return {
    status,
    displayPath: rawPath,
    pathspecs: [rawPath],
    name: path.posix.basename(rawPath),
    depth: Math.max(0, rawPath.split("/").length - 1),
  };
}

function listWorktreeEntries(): StatusEntry[] {
  const porcelain = git("status --porcelain --untracked-files=all", {
    silent: true,
    allowFailure: true,
  });

  return splitRawLines(porcelain)
    .map(parseStatusEntry)
    .filter((entry): entry is StatusEntry => entry !== null)
    .sort((left, right) => left.displayPath.localeCompare(right.displayPath));
}

function createDirectoryNode(name = "", fullPath = ""): DirectoryNode {
  return {
    name,
    fullPath,
    directories: new Map(),
    files: [],
    fileCount: 0,
    pathspecs: new Set(),
  };
}

function buildSelectionTree(entries: StatusEntry[]): DirectoryNode {
  const root = createDirectoryNode();

  for (const entry of entries) {
    const segments = entry.displayPath.split("/");
    let currentNode = root;

    for (let index = 0; index < segments.length - 1; index += 1) {
      const segment = segments[index];
      const fullPath = currentNode.fullPath
        ? `${currentNode.fullPath}/${segment}`
        : segment;

      if (!currentNode.directories.has(segment)) {
        currentNode.directories.set(
          segment,
          createDirectoryNode(segment, fullPath),
        );
      }

      const nextNode = currentNode.directories.get(segment)!;
      nextNode.fileCount += 1;
      entry.pathspecs.forEach((pathspec) => nextNode.pathspecs.add(pathspec));
      currentNode = nextNode;
    }

    currentNode.files.push(entry);
  }

  return root;
}

function formatDirectoryChoice(node: DirectoryNode, depth: number): string {
  const indent = "  ".repeat(depth);
  const fileLabel =
    node.fileCount === 1 ? "1 arquivo" : `${node.fileCount} arquivos`;
  return `${indent}▸ ${node.name}/ (${fileLabel})`;
}

function formatFileChoice(entry: StatusEntry, depth: number): string {
  const indent = "  ".repeat(depth);
  const status = entry.status.trim() || entry.status;
  return `${indent}• ${entry.name} [${status}]`;
}

function buildSelectionChoices(entries: StatusEntry[]): {
  choices: Array<{ name: string; value: string }>;
  nodesByValue: Map<string, NodeValue>;
} {
  const root = buildSelectionTree(entries);
  const choices: Array<{ name: string; value: string }> = [
    {
      name:
        entries.length === 1
          ? "Todos os arquivos alterados (1 arquivo)"
          : `Todos os arquivos alterados (${entries.length} arquivos)`,
      value: ALL_CHANGED_FILES_VALUE,
    },
  ];
  const nodesByValue = new Map<string, NodeValue>();

  function visit(node: DirectoryNode, depth = 0): void {
    const directories = [...node.directories.values()].sort((left, right) =>
      left.fullPath.localeCompare(right.fullPath),
    );

    for (const directory of directories) {
      const value = `dir:${directory.fullPath}`;
      nodesByValue.set(value, { pathspecs: [...directory.pathspecs] });
      choices.push({
        name: formatDirectoryChoice(directory, depth),
        value,
      });
      visit(directory, depth + 1);
    }

    const files = [...node.files].sort((left, right) =>
      left.displayPath.localeCompare(right.displayPath),
    );

    for (const entry of files) {
      const value = `file:${entry.displayPath}`;
      nodesByValue.set(value, { pathspecs: entry.pathspecs });
      choices.push({
        name: formatFileChoice(entry, depth),
        value,
      });
    }
  }

  visit(root);
  return { choices, nodesByValue };
}

async function resolveSelectedWorktreePaths(
  opts: FeaturePushOpts,
  entries: StatusEntry[],
): Promise<SelectionResult | null> {
  if (entries.length === 0) {
    return null;
  }

  const prompt = opts.prompt || (inquirer.prompt as unknown as PromptFn);
  const { choices, nodesByValue } = buildSelectionChoices(entries);
  const answers = await prompt([
    {
      type: "checkbox",
      name: "selectedPaths",
      message:
        "Selecione os arquivos, pastas ou todos os arquivos para o commit do push:",
      pageSize: Math.min(18, Math.max(8, choices.length)),
      choices,
      validate: (value: unknown) =>
        Array.isArray(value) && (value as unknown[]).length > 0
          ? true
          : 'Selecione ao menos um item ou "Todos os arquivos alterados".',
    },
  ]);

  const selectedValues = Array.isArray(
    (answers as Record<string, unknown>)?.selectedPaths,
  )
    ? ((answers as Record<string, unknown>).selectedPaths as string[])
    : [];

  if (selectedValues.includes(ALL_CHANGED_FILES_VALUE)) {
    return {
      stageAll: true,
      pathspecs: [],
    };
  }

  const pathspecs = new Set<string>();

  for (const selectedValue of selectedValues) {
    const node = nodesByValue.get(selectedValue);

    if (!node) {
      continue;
    }

    node.pathspecs.forEach((pathspec) => pathspecs.add(pathspec));
  }

  if (pathspecs.size === 0) {
    throw createFeaturePushError(
      "Nao foi possivel resolver nenhum arquivo a partir da selecao informada.",
    );
  }

  return {
    stageAll: false,
    pathspecs: [...pathspecs].sort((left, right) => left.localeCompare(right)),
  };
}

function resetIndex(): void {
  git("reset", { silent: true, allowFailure: true });
}

function stageSelectedPaths(selection: SelectionResult): void {
  resetIndex();

  if (selection.stageAll) {
    git("add -A");
    return;
  }

  const pathspecArgs = selection.pathspecs
    .map((pathspec) => `"${escapeGitPathspec(pathspec)}"`)
    .join(" ");

  git(`add -A -- ${pathspecArgs}`);
}

function listStagedPaths(): string[] {
  return splitLines(
    git("diff --cached --name-only", { silent: true, allowFailure: true }),
  );
}

function hasLocalCheckpointCommits(
  featureBranch: string,
  hasRemoteBranch: boolean,
): boolean {
  return listLocalCommitShas(featureBranch, hasRemoteBranch)
    .map(describeCommit)
    .some((commit) => commit.isCheckpoint);
}

function stashPendingChanges(): string | null {
  const marker = `xgf-fp-${process.pid}-${Date.now()}`;
  const beforeRefs = new Set(
    splitLines(
      git('stash list --format="%gd"', { silent: true, allowFailure: true }),
    ),
  );
  const output = git(
    `stash push --include-untracked -m "${escapeGitMessage(marker)}"`,
    { silent: true, allowFailure: true },
  );

  if (!output || /No local changes to save/i.test(output)) {
    return null;
  }

  const afterRefs = splitLines(
    git('stash list --format="%gd %gs"', { silent: true, allowFailure: true }),
  );
  const created = afterRefs.find((line) => {
    const [ref, ...messageParts] = line.split(" ");
    return !beforeRefs.has(ref) && messageParts.join(" ").includes(marker);
  });

  return created ? created.split(" ")[0] : "stash@{0}";
}

function restoreStash(stashRef: string | null): void {
  if (!stashRef) {
    return;
  }

  try {
    git(`stash pop ${stashRef}`);
  } catch (error) {
    throw createFeaturePushError(
      `O push foi executado, mas falhou ao restaurar as alteracoes locais guardadas em ${stashRef}: ${(error as Error).message}`,
    );
  }
}

async function commitSelectedChanges(
  featureBranch: string,
  hasRemoteBranch: boolean,
  opts: FeaturePushOpts,
): Promise<boolean> {
  let reopenedCheckpointSelection: ReopenedCheckpointSelectionState | null =
    null;
  let committed = false;

  try {
    let entries = listWorktreeEntries();

    if (entries.length === 0) {
      reopenedCheckpointSelection = reopenCheckpointChangesForSelection(
        featureBranch,
        hasRemoteBranch,
      );
      entries = listWorktreeEntries();
    }

    if (entries.length === 0) {
      return false;
    }

    const selection = await resolveSelectedWorktreePaths(opts, entries);
    if (!selection) {
      return false;
    }
    const commitMessage = await resolveCommitMessage(opts);

    stageSelectedPaths(selection);

    if (listStagedPaths().length === 0) {
      throw createFeaturePushError(
        "Nenhum arquivo foi preparado para commit a partir da selecao informada.",
      );
    }

    git(`commit -m "${escapeGitMessage(commitMessage)}"`);
    log.step("Commit criado com os itens selecionados na TUI do push.");
    committed = true;
    return true;
  } finally {
    if (!reopenedCheckpointSelection) {
      // Nothing to roll back or discard.
    } else if (committed) {
      discardReopenedCheckpointSelection(reopenedCheckpointSelection);
    } else {
      restoreReopenedCheckpointSelection(reopenedCheckpointSelection);
    }
  }
}

function listComparisonRefs(featureBranch: string): string[] {
  const refs = splitLines(
    git('for-each-ref --format="%(refname:short)" refs/heads refs/remotes', {
      silent: true,
      allowFailure: true,
    }),
  );

  return refs.filter(
    (ref) =>
      ref !== featureBranch &&
      ref !== `origin/${featureBranch}` &&
      ref !== "origin/HEAD",
  );
}

function listLocalCommitShas(
  featureBranch: string,
  hasRemoteBranch: boolean,
): string[] {
  if (hasRemoteBranch) {
    return splitLines(
      git(`rev-list --reverse origin/${featureBranch}..${featureBranch}`, {
        silent: true,
        allowFailure: true,
      }),
    );
  }

  const comparisonRefs = listComparisonRefs(featureBranch);
  const excludeRefs = comparisonRefs.join(" ");
  const command = excludeRefs
    ? `rev-list --reverse ${featureBranch} --not ${excludeRefs}`
    : `rev-list --reverse ${featureBranch}`;

  return splitLines(git(command, { silent: true, allowFailure: true }));
}

function describeCommit(commitSha: string): CommitDescription {
  const subject = git(`show -s --format=%s ${commitSha}`, { silent: true });
  const parents = String(
    git(`show -s --format=%P ${commitSha}`, { silent: true }),
  )
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return {
    sha: commitSha,
    subject,
    isCheckpoint: isCheckpointSubject(subject),
    isMerge: parents.length > 1,
  };
}

function listLocalCommits(
  featureBranch: string,
  hasRemoteBranch: boolean,
): CommitDescription[] {
  return listLocalCommitShas(featureBranch, hasRemoteBranch).map(
    describeCommit,
  );
}

function findCheckpointSelectionStartCommit(
  featureBranch: string,
  hasRemoteBranch: boolean,
): CommitDescription | null {
  const commits = listLocalCommits(featureBranch, hasRemoteBranch);
  const firstCheckpointIndex = commits.findIndex(
    (commit) => commit.isCheckpoint,
  );

  if (firstCheckpointIndex < 0) {
    return null;
  }

  const commitsBeforeCheckpoint = commits.slice(0, firstCheckpointIndex);
  const checkpointSuffix = commits.slice(firstCheckpointIndex);

  if (
    commitsBeforeCheckpoint.length > 1 ||
    checkpointSuffix.some((commit) => !commit.isCheckpoint)
  ) {
    return null;
  }

  const mergeCommit = checkpointSuffix.find((commit) => commit.isMerge);

  if (mergeCommit) {
    throw createFeaturePushError(
      `Nao foi possivel reescrever os checkpoints porque ${mergeCommit.sha.slice(0, 7)} e um commit de merge. Simplifique o historico da feature antes de usar xgf fp.`,
    );
  }

  return checkpointSuffix[0] || null;
}

function reopenCheckpointChangesForSelection(
  featureBranch: string,
  hasRemoteBranch: boolean,
): ReopenedCheckpointSelectionState | null {
  const checkpointStartCommit = findCheckpointSelectionStartCommit(
    featureBranch,
    hasRemoteBranch,
  );

  if (!checkpointStartCommit) {
    return null;
  }

  const backupBranch = buildTempBranchName(`${featureBranch}-selection-backup`);

  try {
    git(`branch ${backupBranch} HEAD`, { silent: true });
    git(`reset --mixed ${checkpointStartCommit.sha}~1`, { silent: true });
  } catch (error) {
    git(`branch -D ${backupBranch}`, { silent: true, allowFailure: true });
    throw createFeaturePushError(
      `Falha ao reabrir os checkpoints finais para selecao: ${(error as Error).message}`,
    );
  }

  return { backupBranch };
}

function discardReopenedCheckpointSelection(
  state: ReopenedCheckpointSelectionState,
): void {
  git(`branch -D ${state.backupBranch}`, { silent: true, allowFailure: true });
}

function restoreReopenedCheckpointSelection(
  state: ReopenedCheckpointSelectionState,
): void {
  git(`reset --hard ${state.backupBranch}`, { silent: true });
  discardReopenedCheckpointSelection(state);
}

function buildTempBranchName(featureBranch: string): string {
  const normalized = featureBranch
    .replace(/[^a-zA-Z0-9/-]+/g, "-")
    .replace(/\//g, "-");
  return `xgf-tmp-${normalized}-${process.pid}-${Date.now()}`;
}

function amendCommitMessage(message: string): void {
  git(`commit --amend -m "${escapeGitMessage(message)}"`);
}

async function resolveCommitMessage(opts: FeaturePushOpts): Promise<string> {
  const providedMessage =
    typeof opts.commitMessage === "string" && opts.commitMessage.trim()
      ? opts.commitMessage.trim()
      : typeof opts.message === "string" && opts.message.trim()
        ? opts.message.trim()
        : "";

  if (providedMessage) {
    return providedMessage;
  }

  const prompt = opts.prompt || (inquirer.prompt as unknown as PromptFn);
  const answers = await prompt([
    {
      type: "input",
      name: "commitMessage",
      message: "Mensagem final do commit/push:",
      validate: (value: unknown) =>
        typeof value === "string" && (value as string).trim()
          ? true
          : "Informe uma mensagem de commit.",
    },
  ]);

  const commitMessage =
    typeof (answers as Record<string, unknown>)?.commitMessage === "string"
      ? ((answers as Record<string, unknown>).commitMessage as string).trim()
      : "";

  if (!commitMessage) {
    throw createFeaturePushError("Informe uma mensagem de commit valida.");
  }

  return commitMessage;
}

function rewriteCheckpointCommits(
  featureBranch: string,
  commitMessage: string,
  hasRemoteBranch: boolean,
): boolean {
  const commits = listLocalCommits(featureBranch, hasRemoteBranch);

  if (commits.length === 0) {
    return false;
  }

  const mergeCommit = commits.find((commit) => commit.isMerge);

  if (mergeCommit) {
    throw createFeaturePushError(
      `Nao foi possivel reescrever os checkpoints porque ${mergeCommit.sha.slice(0, 7)} e um commit de merge. Simplifique o historico da feature antes de usar xgf fp.`,
    );
  }

  const hasCheckpointCommits = commits.some((commit) => commit.isCheckpoint);

  if (!hasCheckpointCommits) {
    return false;
  }

  const baseRef = hasRemoteBranch
    ? `origin/${featureBranch}`
    : `${commits[0].sha}~1`;
  const tempBranch = buildTempBranchName(featureBranch);
  let rewrittenHead = "";

  try {
    checkoutFrom(tempBranch, baseRef);

    for (const commit of commits) {
      git(`cherry-pick ${commit.sha}`);

      if (commit.isCheckpoint) {
        amendCommitMessage(commitMessage);
      }
    }

    rewrittenHead = git("rev-parse HEAD", { silent: true });
  } catch (error) {
    git("cherry-pick --abort", { silent: true, allowFailure: true });
    throw createFeaturePushError(
      `Falha ao reescrever os commits de checkpoint antes do push: ${(error as Error).message}`,
    );
  } finally {
    const activeBranch = git("rev-parse --abbrev-ref HEAD", {
      silent: true,
      allowFailure: true,
    });

    if (activeBranch === tempBranch) {
      checkout(featureBranch);
    }

    if (branchExists(tempBranch)) {
      git(`branch -D ${tempBranch}`, { silent: true, allowFailure: true });
    }
  }

  git(`reset --hard ${rewrittenHead}`);
  return true;
}

export async function featurePush(opts: FeaturePushOpts = {}): Promise<void> {
  const { featureBranch } = resolveFeatureBranchContext(opts);
  const hasRemoteBranch = remoteBranchExists(featureBranch);

  log.title(`Enviando feature: ${featureBranch}`);

  const createdCommitFromSelection = await commitSelectedChanges(
    featureBranch,
    hasRemoteBranch,
    opts,
  );
  const commitMessage =
    typeof opts.commitMessage === "string" && opts.commitMessage.trim()
      ? opts.commitMessage.trim()
      : typeof opts.message === "string" && opts.message.trim()
        ? opts.message.trim()
        : createdCommitFromSelection
          ? null
          : await resolveCommitMessage(opts);

  const shouldRewriteCheckpoints = hasLocalCheckpointCommits(
    featureBranch,
    hasRemoteBranch,
  );
  const needsStashForRewrite =
    shouldRewriteCheckpoints && listWorktreeEntries().length > 0;
  const stashRef = needsStashForRewrite ? stashPendingChanges() : null;

  let rewroteHistory = false;

  try {
    rewroteHistory = commitMessage
      ? rewriteCheckpointCommits(featureBranch, commitMessage, hasRemoteBranch)
      : false;
  } finally {
    restoreStash(stashRef);
  }

  if (rewroteHistory) {
    log.step("Commits de checkpoint reescritos com a mensagem informada.");
  } else if (commitMessage) {
    log.info("Nenhum commit de checkpoint local encontrado para reescrever.");
  }

  push(featureBranch, rewroteHistory && hasRemoteBranch);
  log.success(`Branch ${featureBranch} enviada para origin`);
}
