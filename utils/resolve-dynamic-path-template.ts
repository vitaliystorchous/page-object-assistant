import { URL } from 'url';
import { isUUID } from 'validator';
import * as inquirer from '@inquirer/prompts';

function isNumeric(segment: string): boolean {
  return /^\d+$/.test(segment);
}

function isTokenLike(segment: string): boolean {
  return /^[a-zA-Z0-9_-]{12,}$/.test(segment);
}

export async function resolveDynamicPathTemplate(fullUrl: string): Promise<{ segments: string[]; dynamicIndexes: number[] }> {
  const parsed = new URL(fullUrl);
  const pathSegments = parsed.pathname.split('/').filter(Boolean);

  const preselected = pathSegments.filter(s => isUUID(s) || isNumeric(s) || isTokenLike(s));

  const selected = await inquirer.checkbox({
    message: '🤖 Which segments are dynamic?',
    choices: pathSegments.map((segment, index) => ({
      name: segment,
      value: index,
      checked: preselected.includes(segment)
    }))
  });

  return {
    segments: pathSegments,
    dynamicIndexes: selected.sort((a, b) => a - b)
  };
}
