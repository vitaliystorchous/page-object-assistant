import fs from 'fs';
import path from 'path';
import { Project } from 'ts-morph';
import { ICONS } from '../constants/icons';
import * as inquirer from '@inquirer/prompts';
import { pascalCase } from "change-case";

export async function createAppClass(app: string, appClassPath: string, baseAppClassPath: string, shouldCreate: boolean | undefined, shouldExtend: boolean | undefined) {
  if (fs.existsSync(appClassPath)) return;

  if (shouldCreate === undefined) {
    shouldCreate = await inquirer.confirm({
      message: `${ICONS.bot} Application class for '${app}' is missing. Do you want to create it?`,
      default: true,
    });
  }
  if (!shouldCreate) return;

  if (shouldExtend === undefined) {
    shouldExtend = fs.existsSync(baseAppClassPath)
      ? await inquirer.confirm({
        message: `${ICONS.bot} Do you want the app to extend the base App class?`,
        default: true,
      })
      : false;
  }

  fs.mkdirSync(path.dirname(appClassPath), { recursive: true });

  const project = new Project();
  const sourceFile = project.createSourceFile(appClassPath, '', { overwrite: true });

  if (shouldExtend) {
    const relativePath = path.relative(path.dirname(appClassPath), baseAppClassPath).replace(/\\/g, '/').replace(/\.ts$/, '');
    sourceFile.addImportDeclaration({
      namedImports: ['App'],
      moduleSpecifier: relativePath,
    });
  }

  const appClassName = `${pascalCase(app)}App`;
  sourceFile.addClass({
    name: appClassName,
    isExported: true,
    extends: shouldExtend ? 'App' : undefined,
  });

  await sourceFile.save();
  console.log(`${ICONS.write} ${appClassName} class created at: ${appClassPath}`);
}
