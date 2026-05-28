import { checkpoint } from "../commands/checkpoint.js";
import { config } from "../commands/config.js";
import { delta } from "../commands/delta.js";
import { featureApprove } from "../commands/feature-approve.js";
import { featurePromoteDev } from "../commands/feature-promote-dev.js";
import { featurePromoteQa } from "../commands/feature-promote-qa.js";
import { featurePush } from "../commands/feature-push.js";
import { featureStart } from "../commands/feature-start.js";
import { hotfix } from "../commands/hotfix.js";
import { mergeBack } from "../commands/merge-back.js";
import { recreate } from "../commands/recreate.js";
import { sprintClose } from "../commands/sprint-close.js";
import { sprintStart } from "../commands/sprint-start.js";
import type { CliHandlers } from "./types.js";

export function createCliHandlers(): CliHandlers {
  return {
    config,
    checkpoint,
    sprintStart,
    sprintClose,
    featureStart,
    featurePush,
    featurePromoteDev,
    featurePromoteQa,
    featureApprove,
    mergeBack,
    hotfix,
    delta,
    recreate,
  };
}
