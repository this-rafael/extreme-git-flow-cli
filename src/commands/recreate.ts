import { log } from "../log.js";
import { ensureBranchConfig } from "../config.js";
import { t } from "../i18n.js";
import { checkout, pull, push, deleteBranchLocal, fetchAll } from "../git.js";

export interface RecreateOpts {
  develop?: boolean;
  qa?: boolean;
  all?: boolean;
}

export async function recreate(opts: RecreateOpts): Promise<void> {
  const { develop, qa, all } = opts;
  const recreateDev = develop || all;
  const recreateQa = qa || all;
  const {
    main,
    develop: developBranch,
    qa: qaBranch,
  } = await ensureBranchConfig();

  if (!recreateDev && !recreateQa) {
    log.error(t("recreate.error.missingTarget"));
    process.exit(1);
  }

  log.title(t("recreate.title"));
  log.warn(t("recreate.warn.destructive"));
  fetchAll();

  // Partir de main
  checkout(main);
  pull();

  if (recreateDev) {
    log.step(t("recreate.step.recreate", { branch: developBranch }));
    deleteBranchLocal(developBranch);
    checkout(developBranch, true);
    push(developBranch, true);
    log.success(
      t("recreate.success.recreated", { branch: developBranch, main }),
    );
    checkout(main);
  }

  if (recreateQa) {
    log.step(t("recreate.step.recreate", { branch: qaBranch }));
    deleteBranchLocal(qaBranch);
    checkout(qaBranch, true);
    push(qaBranch, true);
    log.success(t("recreate.success.recreated", { branch: qaBranch, main }));
    checkout(main);
  }

  log.title(t("recreate.complete"));
  log.info(t("recreate.info.notify"));
}
