import type { Command } from "commander";
import { t } from "../i18n.js";
import { CommandFactory } from "./command-factory.js";
import {
  normalizeShortcutArg,
  parseFeatureIdDescOptionalSprintArgs,
  parseFeatureIdDescSprintArgs,
  parseOptionalFeatureIdDescArgs,
  parseRecreateTarget,
} from "./shortcut-parsers.js";
import type {
  CliHandlers,
  CommandDefinition,
  CommandOptionDefinition,
  FeaturePushOptions,
  OptionsHandler,
  ParsedActionContext,
  ParsedActionParser,
  RecreateCommandOptions,
  SprintCloseOptions,
  SprintStartOptions,
} from "./types.js";

type ParsedCommandDefinition<TOptions> = Omit<CommandDefinition, "action"> & {
  parser: ParsedActionParser<TOptions>;
  handler: OptionsHandler<TOptions>;
};

type OptionsCommandDefinition<TOptions> = Omit<CommandDefinition, "action"> & {
  handler: OptionsHandler<TOptions>;
};

function getTrimmedString(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim();
  return normalized || undefined;
}

function composeParsedCommand<TOptions>(
  parent: Command,
  factory: CommandFactory,
  definition: ParsedCommandDefinition<TOptions>,
): void {
  const { parser, handler, ...commandDefinition } = definition;
  factory.createCommand(parent, {
    ...commandDefinition,
    action: factory.createParsedAction(parser, handler),
  });
}

function composeOptionsCommand<TOptions>(
  parent: Command,
  factory: CommandFactory,
  definition: OptionsCommandDefinition<TOptions>,
): void {
  const { handler, ...commandDefinition } = definition;
  factory.createCommand(parent, {
    ...commandDefinition,
    action: factory.createOptionsAction(handler),
  });
}

function parseSprintStartShortcut({
  args,
}: ParsedActionContext): SprintStartOptions {
  return {
    sprint: normalizeShortcutArg(args[0], "ss", "xgf ss <sprint>"),
  };
}

function parseSprintCloseShortcut({
  args,
}: ParsedActionContext): SprintCloseOptions {
  const sprint = normalizeShortcutArg(args[0], "sc", "xgf sc <sprint> [tag]");
  const tag = getTrimmedString(args[1]);

  return tag ? { sprint, tag } : { sprint };
}

function parseFeaturePushShortcut({
  args,
  command,
}: ParsedActionContext): FeaturePushOptions {
  const message = getTrimmedString(command?.opts().message);
  const parsedArgs = parseOptionalFeatureIdDescArgs("fp", args[0], args[1]);

  return message ? { ...parsedArgs, message } : parsedArgs;
}

function parseFeatureStartShortcut({ args }: ParsedActionContext) {
  return parseFeatureIdDescSprintArgs(
    "fs",
    args[0],
    args[1],
    getTrimmedString(args[2]),
  );
}

function parseFeatureApproveShortcut({ args }: ParsedActionContext) {
  return parseFeatureIdDescSprintArgs(
    "fa",
    args[0],
    args[1],
    getTrimmedString(args[2]),
  );
}

function parseMergeBackShortcut({ args }: ParsedActionContext) {
  return parseFeatureIdDescSprintArgs(
    "mb",
    args[0],
    args[1],
    getTrimmedString(args[2]),
  );
}

function parseHotfixShortcut({ args }: ParsedActionContext) {
  return parseFeatureIdDescOptionalSprintArgs(
    "hf",
    args[0],
    args[1],
    getTrimmedString(args[2]),
  );
}

function parseRecreateShortcut({
  args,
}: ParsedActionContext): RecreateCommandOptions {
  return parseRecreateTarget(args[0]);
}

function composeSetupCommands(
  program: Command,
  factory: CommandFactory,
  handlers: CliHandlers,
): void {
  composeOptionsCommand(program, factory, {
    name: "config",
    alias: "cfg",
    description: t("cli.command.config.description"),
    options: [
      { flags: "--show", description: t("cli.command.config.option.show") },
      {
        flags: "--output <modo>",
        description: t("cli.command.config.option.output"),
      },
      {
        flags: "--locale <locale>",
        description: t("cli.command.config.option.locale"),
      },
    ],
    handler: handlers.config,
  });

  factory.createCommand(program, {
    name: "checkpoint",
    alias: "ck",
    description: t("cli.command.checkpoint.description"),
    action: handlers.checkpoint,
  });
}

function composeShortcutCommands(
  program: Command,
  factory: CommandFactory,
  handlers: CliHandlers,
): void {
  composeParsedCommand(program, factory, {
    name: "fs <feature> [descOrSprint] [sprint]",
    usage: "<id>/<desc> <sprint>",
    description: t("cli.command.fs.description"),
    parser: parseFeatureStartShortcut,
    handler: handlers.featureStart,
  });

  composeParsedCommand(program, factory, {
    name: "fp [feature] [desc]",
    usage: "[id/<desc>]",
    description: t("cli.command.fp.description"),
    options: [
      {
        flags: "-m, --message <mensagem>",
        description: t("cli.command.fp.option.message"),
      },
    ],
    parser: parseFeaturePushShortcut,
    handler: handlers.featurePush,
  });

  composeParsedCommand(program, factory, {
    name: "fd [feature] [desc]",
    usage: "[id/<desc>]",
    description: t("cli.command.fd.description"),
    parser: ({ args }) =>
      parseOptionalFeatureIdDescArgs("fd", args[0], args[1]),
    handler: handlers.featurePromoteDev,
  });

  composeParsedCommand(program, factory, {
    name: "fq [feature] [desc]",
    usage: "[id/<desc>]",
    description: t("cli.command.fq.description"),
    parser: ({ args }) =>
      parseOptionalFeatureIdDescArgs("fq", args[0], args[1]),
    handler: handlers.featurePromoteQa,
  });

  composeParsedCommand(program, factory, {
    name: "fa <feature> [descOrSprint] [sprint]",
    usage: "<id>/<desc> <sprint>",
    description: t("cli.command.fa.description"),
    parser: parseFeatureApproveShortcut,
    handler: handlers.featureApprove,
  });

  composeParsedCommand(program, factory, {
    name: "mb <feature> [descOrSprint] [sprint]",
    usage: "<id>/<desc> <sprint>",
    description: t("cli.command.mb.description"),
    parser: parseMergeBackShortcut,
    handler: handlers.mergeBack,
  });

  composeParsedCommand(program, factory, {
    name: "hf <feature> [descOrSprint] [sprint]",
    usage: "<id>/<desc> [sprint]",
    description: t("cli.command.hf.description"),
    parser: parseHotfixShortcut,
    handler: handlers.hotfix,
  });

  composeParsedCommand(program, factory, {
    name: "ss <sprint>",
    description: t("cli.command.ss.description"),
    parser: parseSprintStartShortcut,
    handler: handlers.sprintStart,
  });

  composeParsedCommand(program, factory, {
    name: "sc <sprint> [tag]",
    description: t("cli.command.sc.description"),
    parser: parseSprintCloseShortcut,
    handler: handlers.sprintClose,
  });

  composeParsedCommand(program, factory, {
    name: "rc <target>",
    usage: "<develop|qa|all>",
    description: t("cli.command.rc.description"),
    parser: parseRecreateShortcut,
    handler: handlers.recreate,
  });
}

function composeSprintCommands(
  program: Command,
  factory: CommandFactory,
  handlers: CliHandlers,
): void {
  const sprint = factory.createGroup(program, {
    name: "sprint",
    description: t("cli.group.sprint.description"),
  });

  composeOptionsCommand(sprint, factory, {
    name: "start",
    description: t("cli.command.sprint.start.description"),
    options: [
      {
        flags: "-s, --sprint <nome>",
        description: t("cli.command.sprint.start.option.sprint"),
        required: true,
      },
    ],
    handler: handlers.sprintStart,
  });

  composeOptionsCommand(sprint, factory, {
    name: "close",
    description: t("cli.command.sprint.close.description"),
    options: [
      {
        flags: "-s, --sprint <nome>",
        description: t("cli.command.sprint.close.option.sprint"),
        required: true,
      },
      {
        flags: "-t, --tag <tag>",
        description: t("cli.command.sprint.close.option.tag"),
      },
    ],
    handler: handlers.sprintClose,
  });
}

function composeFeatureCommands(
  program: Command,
  factory: CommandFactory,
  handlers: CliHandlers,
): void {
  const feature = factory.createGroup(program, {
    name: "feature",
    description: t("cli.group.feature.description"),
  });
  const featureIdentityOptions: CommandOptionDefinition[] = [
    {
      flags: "-i, --id <id>",
      description: t("cli.command.feature.option.id"),
      required: true,
    },
    {
      flags: "-d, --desc <descricao>",
      description: t("cli.command.feature.option.desc"),
      required: true,
    },
  ];

  composeOptionsCommand(feature, factory, {
    name: "start",
    description: t("cli.command.feature.start.description"),
    options: [
      ...featureIdentityOptions,
      {
        flags: "-s, --sprint <nome>",
        description: t("cli.command.feature.option.sprint"),
        required: true,
      },
    ],
    handler: handlers.featureStart,
  });

  composeOptionsCommand(feature, factory, {
    name: "push",
    description: t("cli.command.feature.push.description"),
    options: [
      {
        flags: "-i, --id <id>",
        description: t("cli.command.feature.option.id"),
      },
      {
        flags: "-d, --desc <descricao>",
        description: t("cli.command.feature.option.desc"),
      },
      {
        flags: "-m, --message <mensagem>",
        description: t("cli.command.feature.push.option.message"),
      },
    ],
    handler: handlers.featurePush,
  });

  composeOptionsCommand(feature, factory, {
    name: "promote-dev",
    description: t("cli.command.feature.promoteDev.description"),
    options: [
      {
        flags: "-i, --id <id>",
        description: t("cli.command.feature.option.id"),
      },
      {
        flags: "-d, --desc <descricao>",
        description: t("cli.command.feature.option.desc"),
      },
    ],
    handler: handlers.featurePromoteDev,
  });

  composeOptionsCommand(feature, factory, {
    name: "promote-qa",
    description: t("cli.command.feature.promoteQa.description"),
    options: [
      {
        flags: "-i, --id <id>",
        description: t("cli.command.feature.option.id"),
      },
      {
        flags: "-d, --desc <descricao>",
        description: t("cli.command.feature.option.desc"),
      },
    ],
    handler: handlers.featurePromoteQa,
  });

  composeOptionsCommand(feature, factory, {
    name: "approve",
    description: t("cli.command.feature.approve.description"),
    options: [
      ...featureIdentityOptions,
      {
        flags: "-s, --sprint <nome>",
        description: t("cli.command.feature.option.sprint"),
        required: true,
      },
    ],
    handler: handlers.featureApprove,
  });
}

function composeFlowCommands(
  program: Command,
  factory: CommandFactory,
  handlers: CliHandlers,
): void {
  composeOptionsCommand(program, factory, {
    name: "merge-back",
    description: t("cli.command.mergeBack.description"),
    options: [
      {
        flags: "-i, --id <id>",
        description: t("cli.command.feature.option.id"),
        required: true,
      },
      {
        flags: "-d, --desc <descricao>",
        description: t("cli.command.feature.option.desc"),
        required: true,
      },
      {
        flags: "-s, --sprint <nome>",
        description: t("cli.command.feature.option.sprint"),
        required: true,
      },
    ],
    handler: handlers.mergeBack,
  });

  composeOptionsCommand(program, factory, {
    name: "hotfix",
    description: t("cli.command.hotfix.description"),
    options: [
      {
        flags: "-i, --id <id>",
        description: t("cli.command.hotfix.option.id"),
        required: true,
      },
      {
        flags: "-d, --desc <descricao>",
        description: t("cli.command.hotfix.option.desc"),
        required: true,
      },
      {
        flags: "-s, --sprint <nome>",
        description: t("cli.command.hotfix.option.sprint"),
      },
    ],
    handler: handlers.hotfix,
  });

  factory.createCommand(program, {
    name: "delta",
    alias: "dt",
    description: t("cli.command.delta.description"),
    action: handlers.delta,
  });

  composeOptionsCommand(program, factory, {
    name: "recreate",
    description: t("cli.command.recreate.description"),
    options: [
      {
        flags: "--develop",
        description: t("cli.command.recreate.option.develop"),
      },
      { flags: "--qa", description: t("cli.command.recreate.option.qa") },
      { flags: "--all", description: t("cli.command.recreate.option.all") },
    ],
    handler: handlers.recreate,
  });
}

export function composeCli(
  program: Command,
  factory: CommandFactory,
  handlers: CliHandlers,
): Command {
  composeSetupCommands(program, factory, handlers);
  composeShortcutCommands(program, factory, handlers);
  composeSprintCommands(program, factory, handlers);
  composeFeatureCommands(program, factory, handlers);
  composeFlowCommands(program, factory, handlers);
  return program;
}
