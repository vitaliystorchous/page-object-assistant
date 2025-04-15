import { URL } from 'url';
import {
  isUUID,
  isNumeric,
  isJWT,
  isDate
} from 'validator';
import * as inquirer from '@inquirer/prompts';

export async function resolveDynamicPathTemplate(fullUrl: string): Promise<{ segments: string[]; dynamicIndexes: number[] }> {
  const parsed = new URL(fullUrl);
  const pathSegments = parsed.pathname.split('/').filter(Boolean);

  const preselected = pathSegments.filter(s => isNumeric(s)
    || isUUID(s)
    || isJWT(s)
    || isDate(s));

  if (pathSegments.length > 0) {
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
  } else {
    return {
      segments: pathSegments,
      dynamicIndexes: []
    }
  }
}
