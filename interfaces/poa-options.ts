export interface PoaOptions {
  format: 'plain' | 'json';
  editor: 'default' | 'vscode' | 'jetbrains';
  createPageObject: boolean;
  output: string;
  open?: boolean;
  noPrompt: boolean;
  config: string;
  maxNameSegments: number;
  app?: string;
  createBaseApp?: boolean;
  createBasePageObject?: boolean;
  createApp?: boolean;
  extendBaseApp?: boolean;
  extendBasePageObject?: boolean;
  initPageInApp?: boolean;
}