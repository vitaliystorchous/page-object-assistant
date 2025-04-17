import fs from 'fs';
import path from 'path';
import { Project } from 'ts-morph';
import { ICONS } from '../constants/icons';
import * as inquirer from '@inquirer/prompts';
import { pascalCase } from "change-case";
import { PoaOptions } from '../interfaces/poa-options';
import { getAppClassPath } from './get-app-class-path';
import { baseAppClassPath } from '../constants/paths';

export async function ensureAppClassExists(app: string, options: PoaOptions) {
  const appClassPath = getAppClassPath(app);

  if (!fs.existsSync(appClassPath)) {
    fs.mkdirSync(path.dirname(appClassPath), { recursive: true });
    fs.writeFileSync(appClassPath, '', 'utf8');
  }

  const project = new Project();
  const appClassSource = project.addSourceFileAtPath(appClassPath)
  const appClassName = `${pascalCase(app)}App`
  
  if (!appClassSource.getClass(appClassName)) {
    if (options.useBaseAppClass === undefined) {
      options.useBaseAppClass = await inquirer.confirm({
        message: `${ICONS.bot} Do you want the app to extend the base App class?`,
        default: true,
      })
    }
  
    if (options.useBaseAppClass) {
      if (!fs.existsSync(baseAppClassPath)) {
        fs.mkdirSync(path.dirname(baseAppClassPath), { recursive: true });
        fs.writeFileSync(baseAppClassPath, '', 'utf8');
      }
      const baseAppClassSource = project.addSourceFileAtPath(baseAppClassPath)
      if (!baseAppClassSource.getClass("App")) {
        baseAppClassSource.addClass({
          name: "App",
          isExported: true,
          isAbstract: true,
          docs: ["Common methods for all applications can go here"]
        })
        await baseAppClassSource.save();
        console.log(`${ICONS.write} Base App class created at: ${baseAppClassPath}`);
      }
    }
  
    fs.mkdirSync(path.dirname(appClassPath), { recursive: true });
  
    const sourceFile = project.createSourceFile(appClassPath, '', { overwrite: true });
  
    if (options.useBaseAppClass) {
      const relativePath = path.relative(path.dirname(appClassPath), baseAppClassPath).replace(/\\/g, '/').replace(/\.ts$/, '');
      sourceFile.addImportDeclaration({
        namedImports: ['App'],
        moduleSpecifier: relativePath,
      });
    }
  
    sourceFile.addClass({
      name: appClassName,
      isExported: true,
      extends: options.useBaseAppClass ? 'App' : undefined,
    });
  
    await sourceFile.save();
    console.log(`${ICONS.write} ${appClassName} class created at: ${appClassPath}`);
  }
}
