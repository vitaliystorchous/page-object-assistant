import path from 'path';
import fs from 'fs';
import { Project } from 'ts-morph';
import { ICONS } from '../constants/icons';
import * as inquirer from '@inquirer/prompts';

interface EnsureClassExtendsOptions {
  filePath: string;
  className: string;
  baseClassName: string;
  importFrom: string;
  promptMessage: string;
}

export async function ensureClassExtends({
  filePath,
  className,
  baseClassName,
  importFrom,
  promptMessage,
}: EnsureClassExtendsOptions) {
  if (!fs.existsSync(filePath)) return;

  const project = new Project();
  const sourceFile = project.addSourceFileAtPath(filePath);
  const classDecl = sourceFile.getClass(className);

  if (!classDecl) return;

  const alreadyExtends = classDecl.getExtends()?.getText() === baseClassName;
  if (alreadyExtends) return;

  const confirmed = await inquirer.confirm({
    message: promptMessage,
    default: true,
  });
  if (!confirmed) return;

  const relativeImportPath = path
    .relative(path.dirname(filePath), importFrom)
    .replace(/\\/g, '/')
    .replace(/\.ts$/, '');

  const hasImport = sourceFile.getImportDeclarations().some(decl =>
    decl.getNamedImports().some(named => named.getName() === baseClassName)
  );

  if (!hasImport) {
    sourceFile.addImportDeclaration({
      namedImports: [baseClassName],
      moduleSpecifier: relativeImportPath,
    });
  }

  classDecl.setExtends(baseClassName);
  await sourceFile.save();
  console.log(`${ICONS.write} ${baseClassName} base class added to ${filePath}`);
}
