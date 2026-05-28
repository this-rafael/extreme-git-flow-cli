import { log } from "../log.js";
import { ensureBranchConfig } from "../config.js";
import { t } from "../i18n.js";
import { checkout, pull, push, createTag, fetchAll } from "../git.js";

export interface HotfixOpts {
  id: string;
  desc: string;
  sprint?: string;
}

export async function hotfix(opts: HotfixOpts): Promise<void> {
  const { id, desc, sprint } = opts;
  const hotfixBranch = `hotfix/${id}-${desc}`;
  const { main } = await ensureBranchConfig();

  log.title(t("hotfix.title", { hotfixBranch }));
  fetchAll();

  // 1. Criar hotfix a partir de main
  log.step(t("hotfix.step.create", { main }));
  checkout(main);
  pull();
  checkout(hotfixBranch, true);
  push(hotfixBranch);
  log.success(t("hotfix.success.created", { hotfixBranch }));

  log.info(t("hotfix.info.implement"));
  log.info(`  git add . && git commit -m "hotfix(${id}): ${desc}"`);
  log.info(`  git push`);
  log.info("");
  log.info(t("hotfix.info.propagate", { main }));
  log.info(
    `  xgf hotfix-propagate --id ${id} --desc ${desc}${sprint ? ` --sprint ${sprint}` : ""}`,
  );
}
