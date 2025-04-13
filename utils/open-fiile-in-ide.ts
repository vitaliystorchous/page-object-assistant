import { ICONS } from "../constants/icons";
import { PoaOptions } from "../interfaces/poa-options";
import { exec } from 'child_process';

export function openFileInIDE(filePath: string, ide: PoaOptions['editor']) {
  let command = '';
  switch (ide) {
    case 'vscode':
      command = `code "${filePath}"`;
      break;
    case 'jetbrains':
      command = `idea "${filePath}"`;
      break;
    default:
      command = process.platform === 'win32'
        ? `start "" "${filePath}"`
        : process.platform === 'darwin'
        ? `open "${filePath}"`
        : `xdg-open "${filePath}"`;
  }
  exec(command, err => {
    if (err) {
      console.error(`${ICONS.failed} Failed to open file in editor:`, err.message);
    } else {
      console.log(`${ICONS.open} Opened file in ${ide === 'default' ? 'default viewer' : ide}`);
    }
  });
}