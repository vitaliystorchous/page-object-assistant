import { Project } from 'ts-morph';
import path from 'path';
import fs from 'fs';
import { URL } from 'url';
import { PoaOptions } from '../interfaces/poa-options';
import { ICONS } from '../constants/icons';
import { getPOInfo } from './utils/get-po-info';
import { loadConfig } from '../utils/load-config';
import { printResult } from './utils/print-result';
import { createAppClass } from '../utils/create-app-class';
import { ensureClassExtends } from '../utils/ensure-class-extends';
import { openFileInIDE } from '../utils/open-fiile-in-ide';
import { writeObjectToJsonFile } from '../utils/write-object-to-json-file';
import { createBaseClass } from '../utils/create-base-class';
import { initializePageInApp } from '../utils/initialize-page-in-app';
import * as inquirer from '@inquirer/prompts';
import { resolveDynamicPathTemplate } from '../utils/resolve-dynamic-path-template';

export async function runFindCommand(url: string, cliOptions: PoaOptions) {
  const configOptions = loadConfig(cliOptions.config);
  const options: PoaOptions = {
    ...configOptions,
    ...cliOptions,
    format: cliOptions.format || configOptions.format || 'plain',
    editor: cliOptions.editor || configOptions.editor || 'default',
    maxNameSegments: cliOptions.maxNameSegments || configOptions.maxNameSegments || 3,
  };

  const parsedUrl = new URL(url);

  const { segments, dynamicIndexes } = await resolveDynamicPathTemplate(url);

  let finalPathSegments: string[] = [...segments];

  let app = options.app;
  const appsRoot = path.resolve('page-objects', 'apps');
  const knownApps = fs.existsSync(appsRoot)
    ? fs.readdirSync(appsRoot).filter(name => fs.statSync(path.join(appsRoot, name)).isDirectory())
    : [];

  const cachePath = path.resolve('.poa.cache.json');
  let appCache: Record<string, string[]> = {};
  if (fs.existsSync(cachePath)) {
    try {
      appCache = JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
    } catch {}
  }

  if (!app) {
    const origin = parsedUrl.origin;
    for (const [cachedApp, origins] of Object.entries(appCache)) {
      if (origins.includes(origin)) {
        app = cachedApp;
        break;
      }
    }
  }

  if (!app) {
    console.log(`${ICONS.search} No app detected from URL.`);
    let answer = await inquirer.search({
      message: `${ICONS.bot} Select existing or create new app for this page:`,
      source: (term) => {
        if (term) {
          let exactMatchExists = false;
          const filteredKnownApps = knownApps.filter((item) => {
            if (item.includes(term)) {
              if (item === term) exactMatchExists = true;
              return true;
            }
          });
          if (filteredKnownApps.length > 0) {
            if (exactMatchExists) {
              return [term, ...filteredKnownApps.filter((item) => item !== term)]
            } else {
              return [`New app: ${term}`, ...filteredKnownApps]
            }
          } else {
            return [`New app: ${term}`];
          }
        } else {
          return knownApps;
        }
      },
      validate: (value: string) => typeof value == 'string' && value.length > 0
    })
    answer = answer.replace("New app: ", "");

    const origin = parsedUrl.origin;
    if (knownApps.includes(answer)) {
      app = answer;
      if (!appCache[app]) appCache[app] = [];
      if (!appCache[app].includes(origin)) appCache[app].push(origin);
      fs.writeFileSync(cachePath, JSON.stringify(appCache, null, 2));
      console.log(`${ICONS.write} App '${app}' associated with '${origin}'`);
    } else {
      app = answer;
      const newAppDir = path.join(appsRoot, app);
      fs.mkdirSync(newAppDir, { recursive: true });
      console.log(`${ICONS.write} Created new app folder at: ${newAppDir}`);
      if (!appCache[app]) appCache[app] = [];
      if (!appCache[app].includes(origin)) appCache[app].push(origin);
      fs.writeFileSync(cachePath, JSON.stringify(appCache, null, 2));
      console.log(`${ICONS.write} App '${app}' associated with '${origin}'`);
    }
  }


  const baseAppClassPath = path.resolve('page-objects', 'app.ts');
  await createBaseClass({
    filePath: baseAppClassPath,
    className: 'App',
    description: 'Common methods for all applications can go here',
    prompt: `${ICONS.bot} Base App class is missing. Do you want to create it?`,
    confirmed: options.createBaseApp,
  });

  const basePageObjectPath = path.resolve('page-objects', 'page-object.ts');
  await createBaseClass({
    filePath: basePageObjectPath,
    className: 'PageObject',
    description: 'Common methods for all page objects can go here',
    prompt: `${ICONS.bot} Base PageObject class is missing. Do you want to create it?`,
    confirmed: options.createBasePageObject,
  });


  const appClassPath = path.resolve('page-objects', 'apps', app!, 'app.ts');
  await createAppClass(app!, appClassPath, baseAppClassPath, options.createApp, options.extendBaseApp);

  const result = getPOInfo(finalPathSegments, app, options.maxNameSegments, dynamicIndexes);

  if (options.output) {
    writeObjectToJsonFile(result, options.output);
  }

  if (result.fileExists) {
    printResult(result, options.format);
  if (fs.existsSync(basePageObjectPath)) {
    const project = new Project();
    const sourceFile = project.addSourceFileAtPath(result.filePath);
    const classDecl = sourceFile.getClass(result.className);
    const extendedClass = classDecl?.getExtends()?.getText();

    let isExtendingShared = false;
    const sharedDir = path.resolve('page-objects', 'apps', app, 'shared', 'pages');
    if (extendedClass && fs.existsSync(sharedDir)) {
      const sharedClassNames: string[] = [];

      const sharedPageDirs = fs.readdirSync(sharedDir).filter(name => {
        const fullPath = path.join(sharedDir, name);
        return fs.statSync(fullPath).isDirectory();
      });

      for (const dir of sharedPageDirs) {
        const sharedPagePath = path.join(sharedDir, dir, 'page.ts');
        if (fs.existsSync(sharedPagePath)) {
          const sharedSource = project.addSourceFileAtPath(sharedPagePath);
          const cls = sharedSource.getClass(() => true);
          const className = cls?.getName();
          if (className) sharedClassNames.push(className);
        }
      }

      isExtendingShared = sharedClassNames.includes(extendedClass);
    
    }

    if (extendedClass !== 'PageObject' && !isExtendingShared) {
      await ensureClassExtends({
        filePath: result.filePath,
        className: result.className,
        baseClassName: 'PageObject',
        importFrom: basePageObjectPath,
        promptMessage: `${ICONS.bot} This page object does not extend the base PageObject class. Do you want to update it?`,
      });
    }

    await initializePageInApp(appClassPath, result.filePath, result.className, options.initPageInApp);
    }
  }

  if (!result.fileExists) {
    printResult(result, options.format);
    let shouldCreate = false;
    if (options.createPageObject) {
      shouldCreate = true;
    } else if (!options.noPrompt) {
      shouldCreate = await inquirer.confirm({
        message: `${ICONS.bot} Page object does not exist. Do you want to create it?`
      });
    }

    if (shouldCreate) {
      // Ask for param names only when file does not exist
      for (const index of dynamicIndexes) {
        const defaultName = `param${index + 1}`;
        const name = await inquirer.input({
          message: `${ICONS.bot} Enter name for dynamic segment "${segments[index]}":`,
          default: defaultName
        });
        finalPathSegments[index] = `[${name}]`;
      }
  
      const result = getPOInfo(finalPathSegments, app, options.maxNameSegments, []);
      fs.mkdirSync(path.dirname(result.filePath), { recursive: true });

      const relativeImportPath = path.relative(path.dirname(result.filePath), path.resolve('page-objects', 'page-object.ts')).replace(/\\/g, '/').replace(/\.ts$/, '');
      if (options.extendBasePageObject === undefined && fs.existsSync(basePageObjectPath)) {
        options.extendBasePageObject = await inquirer.confirm({
          message: `${ICONS.bot} Do you want this page object to extend base PageObject class?`,
          default: true,
        });
      }

      const project = new Project();
      const sourceFile = project.createSourceFile(result.filePath, '', { overwrite: true });

      if (options.extendBasePageObject) {
        sourceFile.addImportDeclaration({
          namedImports: ['PageObject'],
          moduleSpecifier: relativeImportPath
        });
      }

      sourceFile.addClass({
        name: result.className,
        isExported: true,
        extends: options.extendBasePageObject ? 'PageObject' : undefined,
      });

      await sourceFile.save();
      console.log(`${ICONS.write} ${result.className} created at: ${result.filePath}`);

      await initializePageInApp(appClassPath, result.filePath, result.className, options.initPageInApp);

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
  } else {
    if (options.open === undefined) {
      options.open = await inquirer.confirm({
        message: `${ICONS.bot} Would you like me to open page object file?`
      })
    }

    if (options.open) {
      openFileInIDE(result.filePath, options.editor);
    }
  }
}
