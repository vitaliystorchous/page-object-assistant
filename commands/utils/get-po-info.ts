import { pascalCase } from "change-case";
import path from "path";
import fg from 'fast-glob';
import { ICONS } from "../../constants/icons";

export function getPOInfo(segments: string[], app: string, maxNameSegments = 3, dynamicIndexes: number[]): {
  route: string;
  filePath: string;
  className: string;
  fileExists: boolean;
} {
  for (const dynamicIndex of dynamicIndexes) {
    segments[dynamicIndex] = `[dynamic]`
  }
  
  const relativeRegexPath = [
    'page-objects',
    'apps',
    app,
    ...segments.map(segment => segment === '[dynamic]' ? '[[]*[]]' : segment),
    'page.ts'
  ].join('/')
  const foundFiles = fg.sync(relativeRegexPath)
  if (foundFiles.length > 1) {
    console.error(`${ICONS.failed} Found more than one file matching ${relativeRegexPath}:`)
    for (const foundFile of foundFiles) {
      console.error(`  ${foundFile}`)
    }
    console.error(`${ICONS.bot} Fix the page objects`)
    process.exit(1);
  } else if (foundFiles.length === 1) {
    const foundFile = path.resolve(foundFiles[0]);
    const staticSegments = foundFile
      .split(path.sep)
      .slice(0, -1)
      .slice(-segments.length)
    const nameSegments = staticSegments.slice(-maxNameSegments);
    const className = pascalCase(nameSegments.join('/')) + 'Page';
    return {
      route: '/' + staticSegments.join('/'),
      filePath: path.resolve(process.cwd(), foundFile),
      className,
      fileExists: true,
    };
  } else {
    const nameSegments = segments.slice(-maxNameSegments);
    const relativeDynamicPath = [
      'page-objects',
      'apps',
      app,
      ...segments,
      'page.ts'
    ].join('/')
    const fullRegexPath = path.join(process.cwd(), relativeDynamicPath)
    return {
      route: '/' + segments.join('/'),
      filePath: fullRegexPath,
      className: pascalCase(nameSegments.join('/')) + 'Page',
      fileExists: false,
    };
  }
}