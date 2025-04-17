export interface PoaOptions {
  format: 'plain' | 'json';
  editor?: 'default' | 'vscode' | 'jetbrains';
  createPageObject?: boolean;
  useBasePageObjectClass?: boolean;
  useAppClass?: boolean;
  useBaseAppClass?: boolean;
  output?: string;
  open?: boolean;
  noPrompt?: boolean;
  config?: string;
}