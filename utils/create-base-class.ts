import fs from 'fs';
import path from 'path';
import { Project } from 'ts-morph';
import { ICONS } from '../constants/icons';
import * as inquirer from '@inquirer/prompts';

interface CreateBaseClassOptions {
  filePath: string;
  className: string;
  description: string;
  prompt: string;
  confirmed: boolean | undefined;
}

export async function createBaseClass({ filePath, className, description, prompt, confirmed }: CreateBaseClassOptions) {
  if (fs.existsSync(filePath)) return;

  if (confirmed === undefined) {
    confirmed = await inquirer.confirm({
      message: prompt,
      default: true,
    });
  }
  if (!confirmed) return;

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const project = new Project();
  const sourceFile = project.createSourceFile(filePath, '', { overwrite: true });

  sourceFile.addClass({
    name: className,
    isExported: true,
    isAbstract: true,
    docs: [description],
  });

  await sourceFile.save();
  console.log(`${ICONS.write} Base ${className} class created at: ${filePath}`);
}
