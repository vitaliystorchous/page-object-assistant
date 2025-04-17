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
  .option('--create-page-object', 'Create page object if it does not exist (no prompt)')
  .option('--format <format>', 'Output format: json or plain', 'plain')
  .option('--output <file>', 'Export output to a .json file')
  .option('--open', 'Open the file in the selected editor or viewer after creation')
  .option('--editor <editor>', 'Preferred editor: vscode, jetbrains, default')
  .option('--no-prompt', 'Do not prompt to create file if it does not exist')
  .option('--config <path>', 'Path to config file')
  .option('--use-base-page-object-class', 'Extend base PageObject class by all page objects')
  .option('--use-app-class', 'Initialize all page objects that belong to the same application in respective app class')
  .option('--use-base-app-class', 'Extend base App class by all apps')
  .action(runFindCommand);

program.parseAsync();
