import path from "path";

export function getAppClassPath(app: string) {
  return path.resolve('page-objects', app, 'app.ts')
}