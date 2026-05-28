export const DEFAULT_LOCALE = "pt-BR";
export const LOCALE_CHOICES = Object.freeze([
  {
    name: "Portugues (Brasil)",
    value: "pt-BR",
  },
  {
    name: "English",
    value: "en",
  },
]);

type Messages = Readonly<Record<string, string>>;
type MessageCatalog = Readonly<Record<string, Messages>>;

const MESSAGES: MessageCatalog = Object.freeze({
  "pt-BR": Object.freeze({
    "cli.description": "CLI para automacao do fluxo xtreme-git-flow",
    "cli.helpOption": "exibe a ajuda do comando",
    "cli.versionOption": "exibe a versao atual",
    "cli.error.legacyFormat": ' ou o formato legado "{{legacyUsage}}"',
    "cli.error.invalidUsage":
      'Uso invalido para "xgf {{commandName}}". Use "{{preferredUsage}}"{{legacyMessage}}.',
    "cli.error.unexpected": "Erro inesperado ao executar o comando.",
    "cli.bootstrap.buildMissing":
      'Build da CLI nao encontrada. Execute "npm run build".',
    "cli.command.config.description":
      "Configura os nomes das branches principais do repositorio atual",
    "cli.command.config.option.show": "Exibe a configuracao atual",
    "cli.command.config.option.output":
      'Define o modo de output: "full" ou "compact"',
    "cli.command.config.option.locale":
      'Define o idioma do CLI: "pt-BR" ou "en"',
    "cli.command.checkpoint.description":
      "Cria um commit automatico com mensagem gerada pelo CLI",
    "cli.command.fs.description":
      "Atalho simples para xgf feature start; tambem aceita o formato legado com 3 argumentos",
    "cli.command.fp.description":
      "Atalho simples para xgf feature push; sem argumentos usa a feature atual, permite selecionar arquivos/pastas em TUI e tambem aceita o formato legado com 2 argumentos",
    "cli.command.fp.option.message":
      "Mensagem final para o commit selecionado e para substituir checkpoints locais antes do push",
    "cli.command.fd.description":
      "Atalho simples para xgf feature promote-dev; sem argumentos usa a feature atual e tambem aceita o formato legado com 2 argumentos",
    "cli.command.fq.description":
      "Atalho simples para xgf feature promote-qa; sem argumentos usa a feature atual e tambem aceita o formato legado com 2 argumentos",
    "cli.command.fa.description":
      "Atalho simples para xgf feature approve; tambem aceita o formato legado com 3 argumentos",
    "cli.command.mb.description":
      "Atalho simples para xgf merge-back; tambem aceita o formato legado com 3 argumentos",
    "cli.command.hf.description":
      "Atalho simples para xgf hotfix; tambem aceita o formato legado com 2 ou 3 argumentos",
    "cli.command.ss.description": "Atalho simples para xgf sprint start",
    "cli.command.sc.description": "Atalho simples para xgf sprint close",
    "cli.command.rc.description": "Atalho simples para xgf recreate",
    "cli.group.sprint.description": "Comandos de sprint",
    "cli.command.sprint.start.description":
      "Prepara o inicio da sprint: alinha qa, develop e cria release",
    "cli.command.sprint.start.option.sprint":
      "Nome da sprint (ex: 2026.05-sprint-10)",
    "cli.command.sprint.close.description":
      "Fecha a sprint: PR release→main, tag",
    "cli.command.sprint.close.option.sprint": "Nome da sprint",
    "cli.command.sprint.close.option.tag": "Tag da versao (ex: v1.0.0)",
    "cli.group.feature.description": "Comandos de feature",
    "cli.command.feature.start.description":
      "Cria branch de feature a partir da release",
    "cli.command.feature.push.description":
      "Seleciona arquivos/pastas para commitar na feature atual e envia a branch para origin",
    "cli.command.feature.promoteDev.description":
      "Promove feature para ambiente de desenvolvimento",
    "cli.command.feature.promoteQa.description":
      "Promove feature para ambiente de homologacao",
    "cli.command.feature.approve.description":
      "Aprova feature e faz merge na release",
    "cli.command.feature.option.id": "ID da task",
    "cli.command.feature.option.desc": "Descricao curta da feature",
    "cli.command.feature.option.sprint": "Nome da sprint/release vigente",
    "cli.command.feature.push.option.message":
      "Mensagem final para o commit selecionado e para substituir checkpoints locais antes do push",
    "cli.command.mergeBack.description":
      "Propaga versao oficial da release para develop e qa",
    "cli.command.hotfix.description": "Cria e gerencia hotfix a partir de main",
    "cli.command.hotfix.option.id": "ID do hotfix",
    "cli.command.hotfix.option.desc": "Descricao do hotfix",
    "cli.command.hotfix.option.sprint": "Sprint vigente para propagacao",
    "cli.command.delta.description": "Calcula divergencia entre develop e qa",
    "cli.command.recreate.description":
      "Recria branches develop e/ou qa a partir de main",
    "cli.command.recreate.option.develop": "Recriar develop",
    "cli.command.recreate.option.qa": "Recriar qa",
    "cli.command.recreate.option.all": "Recriar ambas",
    "config.choice.output.full": "Completo (titulos, passos e mensagens)",
    "config.choice.output.compact": "Compacto (menos ruido visual, estilo RTK)",
    "config.warn.recreateFile": "{{message}} O arquivo sera recriado.",
    "config.error.readFailure":
      "Falha ao ler a configuracao em {{configFilePath}}: {{message}}",
    "config.error.invalidConfig": "Configuracao invalida em {{configFilePath}}",
    "config.error.invalidBranches": "Configuracao de branches invalida.",
    "config.error.invalidOutput":
      'Modo de output invalido. Use "full" ou "compact".',
    "config.error.invalidLocale": 'Locale invalido. Use "pt-BR" ou "en".',
    "config.error.missingBranches":
      'Configuracao de branches nao encontrada. Execute "xgf config" primeiro.',
    "config.prompt.title": "Configuracao das branches principais",
    "config.prompt.savedAt": "Configuracao salva em: {{configFilePath}}",
    "config.prompt.detectedBranches": "Branches detectadas: {{branches}}",
    "config.prompt.main": "Nome da branch principal:",
    "config.prompt.develop": "Nome da branch de desenvolvimento:",
    "config.prompt.qa": "Nome da branch de QA/homologacao:",
    "config.prompt.outputMode": "Modo de output do CLI:",
    "config.prompt.locale": "Idioma do CLI:",
    "config.prompt.branchRequired": "Informe um nome de branch.",
    "config.success.saved": "Configuracao salva.",
    "config.success.outputUpdated": "Modo de output atualizado: {{mode}}",
    "config.success.localeUpdated": "Idioma atualizado: {{locale}}",
    "config.info.main": "Principal: {{branch}}",
    "config.info.develop": "Desenvolvimento: {{branch}}",
    "config.info.qa": "QA: {{branch}}",
    "config.info.outputMode": "Modo de output: {{mode}}",
    "config.info.locale": "Idioma: {{locale}}",
    "config.current.none":
      "Nenhuma configuracao encontrada para este repositorio.",
    "config.current.hintCreate":
      'Execute "xgf config" para cadastrar as branches principais.',
    "config.current.title": "Configuracao atual",
    "config.current.file": "Arquivo: {{configFilePath}}",
    "config.current.hintRecreate":
      'Execute "xgf config" para recriar a configuracao.',
    "config.warn.missingBranchConfig":
      "Configuracao de branches nao encontrada para este repositorio.",
    "checkpoint.message.single": "1 arquivo alterado",
    "checkpoint.message.multiple": "{{count}} arquivos alterados",
    "checkpoint.warn.noChanges":
      "Nenhuma alteracao pendente para criar checkpoint.",
    "checkpoint.title": "Criando checkpoint",
    "checkpoint.step.stage": "Adicionando alteracoes ao commit...",
    "checkpoint.step.commit": "Criando commit automatico...",
    "checkpoint.success.created": "Checkpoint criado: {{message}}",
    "featureBranch.error.requireFeatureOrArgs":
      'Voce precisa estar em uma branch feature/... ou informar "--id" e "--desc".',
    "featureBranch.error.invalidPattern":
      "A branch {{featureBranch}} nao segue o padrao feature/<id>-<descricao>.",
    "featureBranch.error.requireIdAndDescTogether":
      'Informe "--id" e "--desc" juntos, ou nao informe nenhum deles.',
    "featureBranch.error.localBranchMissing":
      "A branch {{featureBranch}} nao existe localmente.",
    "git.error.commandFailed": "git {{cmd}} falhou: {{message}}",
    "git.pending.details": " Arquivos pendentes: {{preview}}{{remaining}}.",
    "git.pending.remaining": " e mais {{count}} arquivo(s)",
    "git.pending.error":
      'Existem alteracoes locais pendentes. Faca commit, rode "xgf ck" ou use stash antes de {{action}}.{{details}}',
    "featureStart.title": "Criando feature: {{featureBranch}}",
    "featureStart.action.create": "criar a feature {{featureBranch}}",
    "featureStart.error.releaseMissing":
      "A release {{releaseBranch}} nao existe localmente nem em origin.",
    "featureStart.error.branchExists": "A branch {{featureBranch}} ja existe.",
    "featureStart.step.from": "Partindo de {{releaseRef}}...",
    "featureStart.success.created":
      "Branch {{featureBranch}} criada a partir de {{releaseBranch}}",
    "featureStart.info.openFrozenPr":
      "Lembre-se de abrir o PR congelado: {{featureBranch}} → {{releaseBranch}}",
    "featurePromoteDev.title": "Promovendo para DEV: {{featureBranch}}",
    "featurePromoteDev.step.create":
      "Criando {{releaseBranch}} a partir de {{featureBranch}}...",
    "featurePromoteDev.step.sync": "Sincronizando com {{branch}}...",
    "featurePromoteDev.success.ready": "Branch {{releaseBranch}} pronta",
    "featurePromoteDev.info.openPr":
      "Abra o PR: {{releaseBranch}} → {{branch}}",
    "featurePromoteQa.title": "Promovendo para QA: {{featureBranch}}",
    "featurePromoteQa.step.create":
      "Criando {{releaseBranch}} a partir de {{featureBranch}}...",
    "featurePromoteQa.step.sync": "Sincronizando com {{branch}}...",
    "featurePromoteQa.success.ready": "Branch {{releaseBranch}} pronta",
    "featurePromoteQa.info.openPr": "Abra o PR: {{releaseBranch}} → {{branch}}",
    "featureApprove.title": "Aprovando feature: {{featureBranch}}",
    "featureApprove.step.merge":
      "Fazendo merge de {{featureBranch}} em {{releaseBranch}}...",
    "featureApprove.success.integrated":
      "Feature {{featureBranch}} integrada a {{releaseBranch}}",
    "featureApprove.info.mergeBack":
      'Execute "xgf merge-back" para propagar para {{develop}} e {{qa}}.',
    "mergeBack.title": "Merge-back: feature {{featureRef}}",
    "mergeBack.step.create": "Criando {{branch}}...",
    "mergeBack.success.ready": "Branch {{branch}} pronta",
    "mergeBack.info.openPr": "Abra o PR: {{branch}} → {{target}}",
    "mergeBack.complete": "Merge-back concluido!",
    "hotfix.title": "Hotfix: {{hotfixBranch}}",
    "hotfix.step.create": "Criando branch de hotfix a partir de {{main}}...",
    "hotfix.success.created": "Branch {{hotfixBranch}} criada",
    "hotfix.info.implement": "Implemente a correcao e depois execute:",
    "hotfix.info.propagate":
      "Apos merge em {{main}}, propague para os ambientes:",
    "delta.title": "Delta entre {{develop}} e {{qa}}",
    "delta.step.layerExclusive": "Camada 1: Commits exclusivos",
    "delta.info.exclusiveCount":
      "  Commits exclusivos em {{branch}}: {{count}}",
    "delta.step.missingCommits":
      "Commits em {{source}} ausentes em {{target}}:",
    "delta.warn.moreCommits": "    ... e mais {{count}} commits",
    "delta.step.layerFiles": "Camada 2: Arquivos divergentes",
    "delta.info.totalFiles": "  Total de arquivos divergentes: {{count}}",
    "delta.warn.moreFiles": "    ... e mais {{count}} arquivos",
    "delta.success.noFiles": "  Nenhuma divergencia de arquivos encontrada",
    "delta.step.layerSummary": "Camada 3: Resumo funcional",
    "delta.success.aligned": "  {{develop}} e {{qa}} estao alinhadas",
    "delta.warn.detected":
      "  Divergencia detectada. Classifique manualmente as diferencas:",
    "delta.info.category.dev": "    - feature em desenvolvimento",
    "delta.info.category.qa": "    - feature em homologacao",
    "delta.info.category.hotfix": "    - hotfix propagado parcialmente",
    "delta.info.category.mergeBack": "    - merge-back pendente",
    "delta.info.category.history": "    - residuo historico",
    "delta.info.category.invalid": "    - divergencia indevida",
    "delta.complete": "Analise de delta concluida",
    "sprintStart.error.baseMissing":
      "A branch base {{branch}} nao existe localmente nem em origin.",
    "sprintStart.warn.branchCreated":
      "Branch {{branch}} nao existia e foi criada a partir de {{baseBranch}}.",
    "sprintStart.error.mainMissing":
      "A branch principal configurada ({{main}}) nao existe localmente nem em origin.",
    "sprintStart.title": "Iniciando sprint: {{sprint}}",
    "sprintStart.step.align": "Alinhando {{target}} com {{source}}...",
    "sprintStart.success.aligned": "{{target}} alinhada com {{source}}",
    "sprintStart.step.createRelease": "Criando branch {{releaseBranch}}...",
    "sprintStart.success.releaseCreated":
      "Branch {{releaseBranch}} criada a partir de {{main}}",
    "sprintStart.complete": "Sprint preparada com sucesso!",
    "sprintClose.title": "Fechando sprint: {{sprint}}",
    "sprintClose.step.verify": "Verificando branch {{releaseBranch}}...",
    "sprintClose.step.merge": "Fazendo merge da release em {{main}}...",
    "sprintClose.success.merged": "Release mergeada em {{main}}",
    "sprintClose.step.tag": "Criando tag {{versionTag}}...",
    "sprintClose.success.tagCreated": "Tag {{versionTag}} criada",
    "sprintClose.complete": "Sprint fechada com sucesso!",
    "sprintClose.info.deploy":
      "Lembre-se de realizar o deploy e comunicar o time.",
    "recreate.error.missingTarget": "Especifique --develop, --qa ou --all",
    "recreate.title": "Recriacao estrutural de branches",
    "recreate.warn.destructive":
      "ATENCAO: Esta operacao e destrutiva e requer comunicacao previa ao time!",
    "recreate.step.recreate": "Recriando {{branch}}...",
    "recreate.success.recreated": "{{branch}} recriada a partir de {{main}}",
    "recreate.complete": "Recriacao concluida!",
    "recreate.info.notify": "Comunique o time sobre a recriacao.",
    "featurePush.label.singleFile": "1 arquivo",
    "featurePush.label.multipleFiles": "{{count}} arquivos",
    "featurePush.choice.allChanged":
      "Todos os arquivos alterados ({{fileLabel}})",
    "featurePush.prompt.selectPaths":
      "Selecione os arquivos, pastas ou todos os arquivos para o commit do push:",
    "featurePush.prompt.selectPathsRequired":
      'Selecione ao menos um item ou "Todos os arquivos alterados".',
    "featurePush.error.resolveNoFiles":
      "Nao foi possivel resolver nenhum arquivo a partir da selecao informada.",
    "featurePush.error.restoreStash":
      "O push foi executado, mas falhou ao restaurar as alteracoes locais guardadas em {{stashRef}}: {{message}}",
    "featurePush.error.noStagedFiles":
      "Nenhum arquivo foi preparado para commit a partir da selecao informada.",
    "featurePush.step.commitCreated":
      "Commit criado com os itens selecionados na TUI do push.",
    "featurePush.prompt.commitMessage": "Mensagem final do commit/push:",
    "featurePush.prompt.commitMessageRequired":
      "Informe uma mensagem de commit.",
    "featurePush.error.invalidCommitMessage":
      "Informe uma mensagem de commit valida.",
    "featurePush.error.mergeCommit":
      "Nao foi possivel reescrever os checkpoints porque {{sha}} e um commit de merge. Simplifique o historico da feature antes de usar xgf fp.",
    "featurePush.error.rewriteFailure":
      "Falha ao reescrever os commits de checkpoint antes do push: {{message}}",
    "featurePush.title": "Enviando feature: {{featureBranch}}",
    "featurePush.step.rewritten":
      "Commits de checkpoint reescritos com a mensagem informada.",
    "featurePush.info.noCheckpoint":
      "Nenhum commit de checkpoint local encontrado para reescrever.",
    "featurePush.success.pushed":
      "Branch {{featureBranch}} enviada para origin",
  }),
  en: Object.freeze({
    "cli.description": "CLI for xtreme-git-flow automation",
    "cli.helpOption": "display help for command",
    "cli.versionOption": "display the current version",
    "cli.error.legacyFormat": ' or the legacy format "{{legacyUsage}}"',
    "cli.error.invalidUsage":
      'Invalid usage for "xgf {{commandName}}". Use "{{preferredUsage}}"{{legacyMessage}}.',
    "cli.error.unexpected": "Unexpected error while running the command.",
    "cli.bootstrap.buildMissing": 'CLI build not found. Run "npm run build".',
    "cli.command.config.description":
      "Configure the main branch names for the current repository",
    "cli.command.config.option.show": "Show the current configuration",
    "cli.command.config.option.output":
      'Set the output mode: "full" or "compact"',
    "cli.command.config.option.locale": 'Set the CLI locale: "pt-BR" or "en"',
    "cli.command.checkpoint.description":
      "Create an automatic commit with a CLI-generated message",
    "cli.command.fs.description":
      "Simple shortcut for xgf feature start; also accepts the legacy 3-argument format",
    "cli.command.fp.description":
      "Simple shortcut for xgf feature push; without arguments it uses the current feature, lets you select files/folders in a TUI, and also accepts the legacy 2-argument format",
    "cli.command.fp.option.message":
      "Final message for the selected commit and to replace local checkpoints before push",
    "cli.command.fd.description":
      "Simple shortcut for xgf feature promote-dev; without arguments it uses the current feature and also accepts the legacy 2-argument format",
    "cli.command.fq.description":
      "Simple shortcut for xgf feature promote-qa; without arguments it uses the current feature and also accepts the legacy 2-argument format",
    "cli.command.fa.description":
      "Simple shortcut for xgf feature approve; also accepts the legacy 3-argument format",
    "cli.command.mb.description":
      "Simple shortcut for xgf merge-back; also accepts the legacy 3-argument format",
    "cli.command.hf.description":
      "Simple shortcut for xgf hotfix; also accepts the legacy 2- or 3-argument format",
    "cli.command.ss.description": "Simple shortcut for xgf sprint start",
    "cli.command.sc.description": "Simple shortcut for xgf sprint close",
    "cli.command.rc.description": "Simple shortcut for xgf recreate",
    "cli.group.sprint.description": "Sprint commands",
    "cli.command.sprint.start.description":
      "Prepare the sprint start: align qa, develop, and create a release",
    "cli.command.sprint.start.option.sprint":
      "Sprint name (for example: 2026.05-sprint-10)",
    "cli.command.sprint.close.description":
      "Close the sprint: release to main PR, tag",
    "cli.command.sprint.close.option.sprint": "Sprint name",
    "cli.command.sprint.close.option.tag": "Version tag (for example: v1.0.0)",
    "cli.group.feature.description": "Feature commands",
    "cli.command.feature.start.description":
      "Create a feature branch from the release",
    "cli.command.feature.push.description":
      "Select files/folders to commit on the current feature and push the branch to origin",
    "cli.command.feature.promoteDev.description":
      "Promote a feature to the development environment",
    "cli.command.feature.promoteQa.description":
      "Promote a feature to the QA environment",
    "cli.command.feature.approve.description":
      "Approve a feature and merge it into the release",
    "cli.command.feature.option.id": "Task ID",
    "cli.command.feature.option.desc": "Short feature description",
    "cli.command.feature.option.sprint": "Current sprint/release name",
    "cli.command.feature.push.option.message":
      "Final message for the selected commit and to replace local checkpoints before push",
    "cli.command.mergeBack.description":
      "Propagate the official release version to develop and qa",
    "cli.command.hotfix.description": "Create and manage a hotfix from main",
    "cli.command.hotfix.option.id": "Hotfix ID",
    "cli.command.hotfix.option.desc": "Hotfix description",
    "cli.command.hotfix.option.sprint": "Current sprint for propagation",
    "cli.command.delta.description":
      "Calculate divergence between develop and qa",
    "cli.command.recreate.description":
      "Recreate develop and/or qa branches from main",
    "cli.command.recreate.option.develop": "Recreate develop",
    "cli.command.recreate.option.qa": "Recreate qa",
    "cli.command.recreate.option.all": "Recreate both",
    "config.choice.output.full": "Full (titles, steps, and messages)",
    "config.choice.output.compact": "Compact (less visual noise, RTK style)",
    "config.warn.recreateFile": "{{message}} The file will be recreated.",
    "config.error.readFailure":
      "Failed to read configuration at {{configFilePath}}: {{message}}",
    "config.error.invalidConfig": "Invalid configuration in {{configFilePath}}",
    "config.error.invalidBranches": "Invalid branch configuration.",
    "config.error.invalidOutput":
      'Invalid output mode. Use "full" or "compact".',
    "config.error.invalidLocale": 'Invalid locale. Use "pt-BR" or "en".',
    "config.error.missingBranches":
      'Branch configuration not found. Run "xgf config" first.',
    "config.prompt.title": "Main branch configuration",
    "config.prompt.savedAt": "Configuration saved at: {{configFilePath}}",
    "config.prompt.detectedBranches": "Detected branches: {{branches}}",
    "config.prompt.main": "Main branch name:",
    "config.prompt.develop": "Development branch name:",
    "config.prompt.qa": "QA/staging branch name:",
    "config.prompt.outputMode": "CLI output mode:",
    "config.prompt.locale": "CLI locale:",
    "config.prompt.branchRequired": "Enter a branch name.",
    "config.success.saved": "Configuration saved.",
    "config.success.outputUpdated": "Output mode updated: {{mode}}",
    "config.success.localeUpdated": "Locale updated: {{locale}}",
    "config.info.main": "Main: {{branch}}",
    "config.info.develop": "Development: {{branch}}",
    "config.info.qa": "QA: {{branch}}",
    "config.info.outputMode": "Output mode: {{mode}}",
    "config.info.locale": "Locale: {{locale}}",
    "config.current.none": "No configuration found for this repository.",
    "config.current.hintCreate":
      'Run "xgf config" to register the main branches.',
    "config.current.title": "Current configuration",
    "config.current.file": "File: {{configFilePath}}",
    "config.current.hintRecreate":
      'Run "xgf config" to recreate the configuration.',
    "config.warn.missingBranchConfig":
      "Branch configuration not found for this repository.",
    "checkpoint.message.single": "1 changed file",
    "checkpoint.message.multiple": "{{count}} changed files",
    "checkpoint.warn.noChanges": "No pending changes to create a checkpoint.",
    "checkpoint.title": "Creating checkpoint",
    "checkpoint.step.stage": "Staging changes for the commit...",
    "checkpoint.step.commit": "Creating automatic commit...",
    "checkpoint.success.created": "Checkpoint created: {{message}}",
    "featureBranch.error.requireFeatureOrArgs":
      'You must be on a feature/... branch or provide "--id" and "--desc".',
    "featureBranch.error.invalidPattern":
      "Branch {{featureBranch}} does not match the feature/<id>-<description> pattern.",
    "featureBranch.error.requireIdAndDescTogether":
      'Provide "--id" and "--desc" together, or provide neither.',
    "featureBranch.error.localBranchMissing":
      "Branch {{featureBranch}} does not exist locally.",
    "git.error.commandFailed": "git {{cmd}} failed: {{message}}",
    "git.pending.details": " Pending files: {{preview}}{{remaining}}.",
    "git.pending.remaining": " and {{count}} more file(s)",
    "git.pending.error":
      'There are pending local changes. Commit, run "xgf ck", or use stash before {{action}}.{{details}}',
    "featureStart.title": "Creating feature: {{featureBranch}}",
    "featureStart.action.create": "create feature {{featureBranch}}",
    "featureStart.error.releaseMissing":
      "Release {{releaseBranch}} does not exist locally or on origin.",
    "featureStart.error.branchExists":
      "Branch {{featureBranch}} already exists.",
    "featureStart.step.from": "Starting from {{releaseRef}}...",
    "featureStart.success.created":
      "Branch {{featureBranch}} created from {{releaseBranch}}",
    "featureStart.info.openFrozenPr":
      "Remember to open the frozen PR: {{featureBranch}} → {{releaseBranch}}",
    "featurePromoteDev.title": "Promoting to DEV: {{featureBranch}}",
    "featurePromoteDev.step.create":
      "Creating {{releaseBranch}} from {{featureBranch}}...",
    "featurePromoteDev.step.sync": "Syncing with {{branch}}...",
    "featurePromoteDev.success.ready": "Branch {{releaseBranch}} is ready",
    "featurePromoteDev.info.openPr":
      "Open the PR: {{releaseBranch}} → {{branch}}",
    "featurePromoteQa.title": "Promoting to QA: {{featureBranch}}",
    "featurePromoteQa.step.create":
      "Creating {{releaseBranch}} from {{featureBranch}}...",
    "featurePromoteQa.step.sync": "Syncing with {{branch}}...",
    "featurePromoteQa.success.ready": "Branch {{releaseBranch}} is ready",
    "featurePromoteQa.info.openPr":
      "Open the PR: {{releaseBranch}} → {{branch}}",
    "featureApprove.title": "Approving feature: {{featureBranch}}",
    "featureApprove.step.merge":
      "Merging {{featureBranch}} into {{releaseBranch}}...",
    "featureApprove.success.integrated":
      "Feature {{featureBranch}} integrated into {{releaseBranch}}",
    "featureApprove.info.mergeBack":
      'Run "xgf merge-back" to propagate to {{develop}} and {{qa}}.',
    "mergeBack.title": "Merge-back: feature {{featureRef}}",
    "mergeBack.step.create": "Creating {{branch}}...",
    "mergeBack.success.ready": "Branch {{branch}} is ready",
    "mergeBack.info.openPr": "Open the PR: {{branch}} → {{target}}",
    "mergeBack.complete": "Merge-back completed!",
    "hotfix.title": "Hotfix: {{hotfixBranch}}",
    "hotfix.step.create": "Creating hotfix branch from {{main}}...",
    "hotfix.success.created": "Branch {{hotfixBranch}} created",
    "hotfix.info.implement": "Implement the fix and then run:",
    "hotfix.info.propagate":
      "After merging into {{main}}, propagate it to the environments:",
    "delta.title": "Delta between {{develop}} and {{qa}}",
    "delta.step.layerExclusive": "Layer 1: exclusive commits",
    "delta.info.exclusiveCount": "  Exclusive commits on {{branch}}: {{count}}",
    "delta.step.missingCommits":
      "Commits in {{source}} missing from {{target}}:",
    "delta.warn.moreCommits": "    ... and {{count}} more commits",
    "delta.step.layerFiles": "Layer 2: divergent files",
    "delta.info.totalFiles": "  Total divergent files: {{count}}",
    "delta.warn.moreFiles": "    ... and {{count}} more files",
    "delta.success.noFiles": "  No divergent files found",
    "delta.step.layerSummary": "Layer 3: functional summary",
    "delta.success.aligned": "  {{develop}} and {{qa}} are aligned",
    "delta.warn.detected":
      "  Divergence detected. Classify the differences manually:",
    "delta.info.category.dev": "    - feature in development",
    "delta.info.category.qa": "    - feature in QA",
    "delta.info.category.hotfix": "    - partially propagated hotfix",
    "delta.info.category.mergeBack": "    - pending merge-back",
    "delta.info.category.history": "    - historical residue",
    "delta.info.category.invalid": "    - invalid divergence",
    "delta.complete": "Delta analysis completed",
    "sprintStart.error.baseMissing":
      "Base branch {{branch}} does not exist locally or on origin.",
    "sprintStart.warn.branchCreated":
      "Branch {{branch}} did not exist and was created from {{baseBranch}}.",
    "sprintStart.error.mainMissing":
      "The configured main branch ({{main}}) does not exist locally or on origin.",
    "sprintStart.title": "Starting sprint: {{sprint}}",
    "sprintStart.step.align": "Aligning {{target}} with {{source}}...",
    "sprintStart.success.aligned": "{{target}} aligned with {{source}}",
    "sprintStart.step.createRelease": "Creating branch {{releaseBranch}}...",
    "sprintStart.success.releaseCreated":
      "Branch {{releaseBranch}} created from {{main}}",
    "sprintStart.complete": "Sprint prepared successfully!",
    "sprintClose.title": "Closing sprint: {{sprint}}",
    "sprintClose.step.verify": "Checking branch {{releaseBranch}}...",
    "sprintClose.step.merge": "Merging release into {{main}}...",
    "sprintClose.success.merged": "Release merged into {{main}}",
    "sprintClose.step.tag": "Creating tag {{versionTag}}...",
    "sprintClose.success.tagCreated": "Tag {{versionTag}} created",
    "sprintClose.complete": "Sprint closed successfully!",
    "sprintClose.info.deploy": "Remember to deploy and notify the team.",
    "recreate.error.missingTarget": "Specify --develop, --qa, or --all",
    "recreate.title": "Structural branch recreation",
    "recreate.warn.destructive":
      "WARNING: This operation is destructive and requires prior communication with the team!",
    "recreate.step.recreate": "Recreating {{branch}}...",
    "recreate.success.recreated": "{{branch}} recreated from {{main}}",
    "recreate.complete": "Recreation completed!",
    "recreate.info.notify": "Notify the team about the recreation.",
    "featurePush.label.singleFile": "1 file",
    "featurePush.label.multipleFiles": "{{count}} files",
    "featurePush.choice.allChanged": "All changed files ({{fileLabel}})",
    "featurePush.prompt.selectPaths":
      "Select the files, folders, or all files for the push commit:",
    "featurePush.prompt.selectPathsRequired":
      'Select at least one item or "All changed files".',
    "featurePush.error.resolveNoFiles":
      "Could not resolve any file from the selected items.",
    "featurePush.error.restoreStash":
      "The push finished, but restoring local changes saved in {{stashRef}} failed: {{message}}",
    "featurePush.error.noStagedFiles":
      "No file was staged for commit from the selected items.",
    "featurePush.step.commitCreated":
      "Commit created with the items selected in the push TUI.",
    "featurePush.prompt.commitMessage": "Final commit/push message:",
    "featurePush.prompt.commitMessageRequired": "Enter a commit message.",
    "featurePush.error.invalidCommitMessage": "Enter a valid commit message.",
    "featurePush.error.mergeCommit":
      "Could not rewrite checkpoints because {{sha}} is a merge commit. Simplify the feature history before using xgf fp.",
    "featurePush.error.rewriteFailure":
      "Failed to rewrite checkpoint commits before push: {{message}}",
    "featurePush.title": "Pushing feature: {{featureBranch}}",
    "featurePush.step.rewritten":
      "Checkpoint commits were rewritten with the provided message.",
    "featurePush.info.noCheckpoint":
      "No local checkpoint commit was found to rewrite.",
    "featurePush.success.pushed": "Branch {{featureBranch}} pushed to origin",
  }),
});

let currentLocale: string = DEFAULT_LOCALE;

function interpolate(
  template: string,
  params: Record<string, unknown>,
): string {
  return String(template).replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
    String(params[key] ?? ""),
  );
}

export function normalizeLocale(value: unknown): string | null {
  const normalized =
    typeof value === "string"
      ? value
          .trim()
          .toLowerCase()
          .replace(/_/g, "-")
          .split(".")[0]
          .split("@")[0]
      : "";

  if (!normalized) {
    return DEFAULT_LOCALE;
  }

  if (normalized === "pt" || normalized.startsWith("pt-")) {
    return "pt-BR";
  }

  if (normalized === "en" || normalized.startsWith("en-")) {
    return "en";
  }

  return null;
}

export function resolveLocaleFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): string | null {
  const envLocale = env["XGF_LOCALE"] ?? env["XTREME_FLOW_CLI_LOCALE"];

  if (typeof envLocale !== "string" || !envLocale.trim()) {
    return null;
  }

  return normalizeLocale(envLocale);
}

export function setLocale(locale: unknown): string {
  currentLocale = normalizeLocale(locale) ?? DEFAULT_LOCALE;
  return currentLocale;
}

export function getLocale(): string {
  return currentLocale;
}

export function t(key: string, params: Record<string, unknown> = {}): string {
  const localeMessages = MESSAGES[currentLocale] ?? MESSAGES[DEFAULT_LOCALE];
  const fallbackMessages = MESSAGES[DEFAULT_LOCALE];
  const message =
    (localeMessages as Messages)[key] ?? (fallbackMessages as Messages)[key];

  if (typeof message === "string") {
    return interpolate(message, params);
  }

  return key;
}
