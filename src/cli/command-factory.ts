import { Command } from "commander";
import { t } from "../i18n.js";
import type {
  CommandAction,
  CommandDefinition,
  OptionsHandler,
  ParsedActionParser,
} from "./types.js";

interface ProgramDefinition {
  name: string;
  description: string;
  version: string;
}

interface GroupDefinition {
  name: string;
  description: string;
}

export class CommandFactory {
  createProgram(definition: ProgramDefinition): Command {
    return new Command()
      .name(definition.name)
      .description(definition.description)
      .helpOption("-h, --help", t("cli.helpOption"))
      .version(definition.version, "-V, --version", t("cli.versionOption"));
  }

  createGroup(parent: Command, definition: GroupDefinition): Command {
    return parent.command(definition.name).description(definition.description);
  }

  createCommand(parent: Command, definition: CommandDefinition): Command {
    const command = parent
      .command(definition.name)
      .description(definition.description);

    if (definition.alias) {
      command.alias(definition.alias);
    }

    if (definition.usage) {
      command.usage(definition.usage);
    }

    for (const option of definition.options ?? []) {
      if (option.required) {
        command.requiredOption(option.flags, option.description);
      } else {
        command.option(option.flags, option.description);
      }
    }

    command.action(definition.action);
    return command;
  }

  createOptionsAction<TOptions>(
    handler: OptionsHandler<TOptions>,
  ): CommandAction {
    return (options) => handler(options as TOptions);
  }

  createParsedAction<TOptions>(
    parser: ParsedActionParser<TOptions>,
    handler: OptionsHandler<TOptions>,
  ): CommandAction {
    return (...rawArgs) => {
      const command = this.getTrailingCommand(rawArgs);
      const args = command ? rawArgs.slice(0, -1) : rawArgs;
      return handler(parser({ args, command }));
    };
  }

  private getTrailingCommand(rawArgs: unknown[]): Command | undefined {
    const lastArg = rawArgs.at(-1);
    return lastArg instanceof Command ? lastArg : undefined;
  }
}
