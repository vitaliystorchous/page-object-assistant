import { ICONS } from "../constants/icons";

export function validateConfig(config: Record<string, any>): Record<string, any> {
  const validKeys = [
    'format',
    'editor',
    'createPageObject',
    'output',
    'open',
    'noPrompt',
    'maxNameSegments',
    'createBaseApp',
    'createBasePageObject',
    'createApp',
    'extendBaseApp',
    'extendBasePageObject',
    'initPageInApp',
  ];
  const errors: string[] = [];

  for (const key of Object.keys(config)) {
    if (!validKeys.includes(key)) {
      errors.push(`Unknown config key: "${key}"`);
    }
  }

  if (config.format && !['plain', 'json'].includes(config.format)) {
    errors.push(`Invalid value for 'format': must be 'plain' or 'json'`);
  }

  if (config.editor && !['default', 'vscode', 'jetbrains'].includes(config.editor)) {
    errors.push(`Invalid value for 'editor': must be 'default', 'vscode', or 'jetbrains'`);
  }

  if (config.maxNameSegments && (typeof config.maxNameSegments !== 'number' || config.maxNameSegments <= 0)) {
    errors.push(`Invalid value for 'maxNameSegments': must be a positive number`);
  }

  if (errors.length > 0) {
    console.error(`${ICONS.failed} Config validation errors:`);
    for (const err of errors) {
      console.error(`- ${err}`);
    }
    process.exit(1);
  }

  return config;
}