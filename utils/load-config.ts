import path from 'path'
import fs from 'fs'
import { validateConfig } from './validate-config';
import { ICONS } from '../constants/icons';

export function loadConfig(configPath?: string): Record<string, any> {
  const defaultPath = path.resolve(process.cwd(), 'poa.config.json');
  const resolvedPath = configPath ? path.resolve(configPath) : defaultPath;
  try {
    if (fs.existsSync(resolvedPath)) {
      const raw = fs.readFileSync(resolvedPath, 'utf-8');
      const parsed = JSON.parse(raw);
      return validateConfig(parsed);
    }
  } catch (err) {
    console.warn(`${ICONS.hint} Warning: Failed to load config from ${resolvedPath}`);
  }
  return {};
}