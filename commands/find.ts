import path from 'path';
import fs from 'fs';
import { URL } from 'url';
import { PoaOptions } from '../interfaces/poa-options';
import { ICONS } from '../constants/icons';
import { getPOInfo } from './utils/get-po-info';
import { loadConfig } from '../utils/load-config';
import { printResult } from './utils/print-result';
import { openFileInIDE } from '../utils/open-fiile-in-ide';
import { writeObjectToJsonFile } from '../utils/write-object-to-json-file';
import { initializePageInApp } from '../utils/initialize-page-in-app';
import * as inquirer from '@inquirer/prompts';
import { resolveDynamicPathTemplate } from '../utils/resolve-dynamic-path-template';
import { createPageObject } from '../utils/create-page-object-class';
import { kebabCase } from 'change-case';

export async function runFindCommand(url: string, cliOptions: PoaOptions) {
  const configOptions = loadConfig(cliOptions.config);
  const options: PoaOptions = {
    ...configOptions,
    ...cliOptions,
    format: cliOptions.format || configOptions.format || 'plain',
    editor: cliOptions.editor || configOptions.editor || 'default',
  };

  const parsedUrl = new URL(url);
  const origin = parsedUrl.origin;

  const { segments, dynamicIndexes } = await resolveDynamicPathTemplate(url);

  const appsRoot = path.resolve('page-objects', 'apps');
  const createdApps = fs.existsSync(appsRoot)
    ? fs.readdirSync(appsRoot).filter(name => fs.statSync(path.join(appsRoot, name)).isDirectory())
    : [];

  const cachePath = path.resolve('.poa.cache.json');
  let appCache: Record<string, string[]> = {};
  if (fs.existsSync(cachePath)) {
    try {
      appCache = JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
    } catch {}
  }
  const cachedApps = Object.keys(appCache);

  const knownApps = Array.from(new Set([...createdApps, ...cachedApps]))

  let app = Object.entries(appCache)
    .find(([_cachedApp, origins]) => origins.includes(origin))
    ?.[0]

  if (!app) {
    console.log(`${ICONS.search} No app detected from URL.`);
    let answer = await inquirer.search({
      message: `${ICONS.bot} What app this page belongs to:`,
      source: (term) => {
        if (term) {
          const termKebabCase = kebabCase(term);
          let exactMatchExists = false;
          const filteredKnownApps = knownApps.filter((item) => {
            if (item.includes(termKebabCase)) {
              if (item === termKebabCase) exactMatchExists = true;
              return true;
            }
          });
          if (filteredKnownApps.length > 0) {
            if (exactMatchExists) {
              return [termKebabCase, ...filteredKnownApps.filter((item) => item !== termKebabCase)]
            } else {
              return [`New app: ${termKebabCase}`, ...filteredKnownApps]
            }
          } else {
            return [`New app: ${termKebabCase}`];
          }
        } else {
          return knownApps;
        }
      },
      validate: (value: string) => typeof value == 'string' && value.length > 0
    })
    app = answer.replace("New app: ", "");
    if (!appCache[app]) appCache[app] = [];
    if (!appCache[app].includes(origin)) appCache[app].push(origin);
    fs.writeFileSync(cachePath, JSON.stringify(appCache, null, 2));
    console.log(`${ICONS.write} App '${app}' associated with '${origin}'`);
  }

  const result = getPOInfo(segments, app, dynamicIndexes);

  if (options.output) {
    writeObjectToJsonFile(result, options.output);
  }

  if (result.fileExists) {
    printResult(result, options.format);

    if (options.open === undefined) {
      options.open = await inquirer.confirm({
        message: `${ICONS.bot} Would you like me to open page object file?`
      })
    }

    if (options.open) {
      openFileInIDE(result.filePath, options.editor);
    }
  } else {
    printResult(result, options.format);
    if (options.createPageObject === undefined && !options.noPrompt) {
      options.createPageObject = await inquirer.confirm({
        message: `${ICONS.bot} Page object does not exist. Do you want to create it?`
      });
    }

    if (options.createPageObject) {
      const {
        className
      } = await createPageObject(segments, dynamicIndexes, result.filePath, options)

      if (options.useAppClass === undefined) {
        options.useAppClass = await inquirer.confirm({
          message: `${ICONS.bot} Would you like to initialize page object in app class?`
        })
      }
      if (options.useAppClass) {
        await initializePageInApp(app, result.filePath, className, options);
      }

      if (options.open === undefined) {
        options.open = await inquirer.confirm({
          message: `${ICONS.bot} Would you like me to open page object file?`
        })
      }

      if (options.open) {
        openFileInIDE(result.filePath, options.editor);
      }
    } else {
      console.log(`${ICONS.hint} File not created.`);
    }
  }
}
