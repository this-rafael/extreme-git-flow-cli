import type { Command } from "commander";

export type CommandAction = (...args: unknown[]) => void | Promise<void>;

export type OptionsHandler<TOptions> = (
  options: TOptions,
) => void | Promise<void>;

export interface CommandOptionDefinition {
  flags: string;
  description: string;
  required?: boolean;
}

export interface CommandDefinition {
  name: string;
  alias?: string;
  description: string;
  usage?: string;
  options?: CommandOptionDefinition[];
  action: CommandAction;
}

export interface ParsedActionContext {
  args: unknown[];
  command?: Command;
}

export type ParsedActionParser<TOptions> = (
  context: ParsedActionContext,
) => TOptions;

export interface ConfigCommandOptions {
  show?: boolean;
  output?: string;
  locale?: string;
}

export interface SprintStartOptions {
  sprint: string;
}

export interface SprintCloseOptions {
  sprint: string;
  tag?: string;
}

export interface FeatureIdentityOptions {
  id: string;
  desc: string;
}

export interface OptionalFeatureIdentityOptions {
  id?: string;
  desc?: string;
}

export interface FeatureIdentityWithSprintOptions extends FeatureIdentityOptions {
  sprint: string;
}

export interface HotfixOptions extends FeatureIdentityOptions {
  sprint?: string;
}

export interface FeaturePushOptions extends OptionalFeatureIdentityOptions {
  message?: string;
}

export interface RecreateCommandOptions {
  develop?: boolean;
  qa?: boolean;
  all?: boolean;
}

export interface CliHandlers {
  config: OptionsHandler<ConfigCommandOptions>;
  checkpoint: CommandAction;
  sprintStart: OptionsHandler<SprintStartOptions>;
  sprintClose: OptionsHandler<SprintCloseOptions>;
  featureStart: OptionsHandler<FeatureIdentityWithSprintOptions>;
  featurePush: OptionsHandler<FeaturePushOptions>;
  featurePromoteDev: OptionsHandler<OptionalFeatureIdentityOptions>;
  featurePromoteQa: OptionsHandler<OptionalFeatureIdentityOptions>;
  featureApprove: OptionsHandler<FeatureIdentityWithSprintOptions>;
  mergeBack: OptionsHandler<FeatureIdentityWithSprintOptions>;
  hotfix: OptionsHandler<HotfixOptions>;
  delta: CommandAction;
  recreate: OptionsHandler<RecreateCommandOptions>;
}
