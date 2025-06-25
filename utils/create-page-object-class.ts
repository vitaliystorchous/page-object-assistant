import * as inquirer from "@inquirer/prompts";
import { ICONS } from "../constants/icons";
import fs from "fs";
import path from "path";
import { PoaOptions } from "../interfaces/poa-options";
import { Project } from "ts-morph";
import { pascalCase } from "change-case";
import { basePageObjectPath } from "../constants/paths";

export async function createPageObject(
  segments: string[],
  dynamicIndexes: number[],
  filePath: string,
  options: PoaOptions,
) {
  const project = new Project();
  // Ask for param names only when file does not exist
  for (const index of dynamicIndexes) {
    const defaultName = `param${index + 1}`;
    const name = await inquirer.input({
      message: `${ICONS.bot} Enter name for dynamic segment "${segments[index]}":`,
      default: defaultName
    });
    segments[index] = `[${name}]`;
  }

  for (let i = 0; i <= segments.length; i++) {
    filePath = path.dirname(filePath);
  }
  filePath = path.join(filePath, ...segments, 'page.ts');

  fs.mkdirSync(path.dirname(filePath), { recursive: true });

  const sourceFile = project.createSourceFile(filePath, '', { overwrite: true });

  const suggestedClassNames: string[] = []
  const reversedSegments = [...segments].reverse()
  for (const segment of reversedSegments) {
    if (suggestedClassNames.length > 0) {
      const lastSuggestedClassName = suggestedClassNames[suggestedClassNames.length - 1]
      const suggestedClassName = pascalCase(segment.replace(/\[|\]/, '') + lastSuggestedClassName)
      suggestedClassNames.push(suggestedClassName)
    } else {
      const suggestedClassName = pascalCase(segment + 'Page')
      suggestedClassNames.push(suggestedClassName)
    }
  }

  let className = await inquirer.search({
    message: `${ICONS.bot} Create page object class name:`,
    validate: (value: string) => typeof value === 'string' && value.length > 0,
    source: (term) => {
      if (term) {
        const customName = pascalCase(term + `Page`)
        const filteredSuggestedClassName = suggestedClassNames
          .filter(className => className !== customName && className.includes(term))
        return [
          customName,
          ...filteredSuggestedClassName
        ]
      } else {
        return suggestedClassNames
      }
    }
  })
  
  if (options.useBasePageObjectClass === undefined) {
    options.useBasePageObjectClass = await inquirer.confirm({
      message: `${ICONS.bot} Do you it to extend base PageObject class?`,
      default: true,
    });
  }

  if (options.useBasePageObjectClass) {
    const pageObjectSourceFile = fs.existsSync(basePageObjectPath)
      ? project.addSourceFileAtPath(basePageObjectPath)
      : project.createSourceFile(basePageObjectPath, '', { overwrite: true });
    
    if (!pageObjectSourceFile.getClass("PageObject")) {
      pageObjectSourceFile.addClass({
        name: "PageObject",
        isExported: true,
        isAbstract: true,
        docs: ["Common methods for all page objects can go here"]
      });
      await pageObjectSourceFile.save();
      console.log(`${ICONS.write} Base "PageObject" class created at: ${basePageObjectPath}`);
    }

    const relativeImportPath = path.relative(path.dirname(filePath), path.resolve('page-objects', 'page-object.ts')).replace(/\\/g, '/').replace(/\.ts$/, '');
    sourceFile.addImportDeclaration({
      namedImports: ['PageObject'],
      moduleSpecifier: relativeImportPath
    });
  }

  sourceFile.addClass({
    name: className,
    isExported: true,
    extends: options.useBasePageObjectClass ? 'PageObject' : undefined,
  });

  await sourceFile.save();
  console.log(`${ICONS.write} ${className} created at: ${filePath}`);

  return {
    className,
    filePath,
  }
}