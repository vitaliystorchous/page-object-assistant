#!/usr/bin/env node

import { program } from 'commander';
import { runFindCommand } from './commands/find';
import { ICONS } from './constants/icons';

program
  .name('poa')
  .description(`👋${ICONS.bot} Hi, I\'m Poa — Page Object Architecture Assistant! 🚀`);

program
  .command('find')
  .description('Find the corresponding page object from a URL')
  .argument('<url>', 'The full application page URL')
  .option('--app <app>', 'Application name')
  .option('--create-page-object', 'Create page object if it does not exist (no prompt)')
  .option('--format <format>', 'Output format: json or plain')
  .option('--output <file>', 'Export output to a .json file')
  .option('--open', 'Open the file in the selected editor or viewer after creation')
  .option('--editor <editor>', 'Preferred editor: vscode, jetbrains, default')
  .option('--no-prompt', 'Do not prompt to create file if it does not exist')
  .option('--config <path>', 'Path to config file')
  .option('--create-base-app', 'Create base application class if it does not exist (no prompt)')
  .option('--create-base-page-object', 'Create base page object class if it does not exist (no prompt)')
  .option('--create-app', 'Create application class if it does not exist (no prompt)')
  .option('--extend-base-app', 'Extend base application class if it exists (no prompt)')
  .option('--extend-base-page-object', 'Extend base page object class if it exists (no prompt)')
  .option('--init-page-in-app', 'Initialize page object in application class if it exists (no prompt)')
  .action(runFindCommand);

program.parseAsync();
