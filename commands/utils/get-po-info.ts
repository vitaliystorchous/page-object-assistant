import path from "path";
import fg from 'fast-glob';
import { ICONS } from "../../constants/icons";
import { Project } from 'ts-morph';

export function getPOInfo(segments: string[], app: string, dynamicIndexes: number[]): {
  appProperty?: string;
  route: string;
  filePath: string;
} & ({
  className: string;
  fileExists: true;
} | {
  className: undefined;
  fileExists: false;
}) {
  const segemntsCopy = [...segments]
  for (const dynamicIndex of dynamicIndexes) {
    segemntsCopy[dynamicIndex] = `[dynamic]`
  }
  
  const relativeRegexPath = [
    'page-objects',
    'apps',
    app,
    ...segemntsCopy.map(segment => segment === '[dynamic]' ? '[[]*[]]' : segment),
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
    const filePath = path.resolve(process.cwd(), foundFile)
    const staticSegments = foundFile
      .split(path.sep)
      .slice(0, -1)
      .slice(-segemntsCopy.length)
    const project = new Project()
    const sourceFile = project.addSourceFileAtPath(filePath)
    const classes = sourceFile.getClasses()
    if (classes.length > 1) {
      console.error(`${ICONS.failed} Page object file contains more than one class declaration`);
      console.error(`  File: ${filePath}`);
      console.error(`  Classes: ${classes.map(_class => _class.getName()).join(', ')}`);
      console.error(`${ICONS.bot} Make sure page object file contains only one class declaration`);
      process.exit(1);
    } else if (classes.length === 0) {
      console.error(`${ICONS.failed} Page object file does not contain class declaration`);
      console.error(`  File: ${filePath}`);
      console.error(`${ICONS.bot} Make sure page object file contains class declaration`);
      process.exit(1);
    } else {
      const className = classes[0].getName()!;
      return {
        route: '/' + staticSegments.join('/'),
        filePath,
        className,
        fileExists: true,
      };
    }
  } else {
    const relativeDynamicPath = [
      'page-objects',
      'apps',
      app,
      ...segemntsCopy,
      'page.ts'
    ].join('/')
    const fullRegexPath = path.join(process.cwd(), relativeDynamicPath)
    return {
      route: '/' + segemntsCopy.join('/'),
      filePath: fullRegexPath,
      className: undefined,
      fileExists: false,
    };
  }
}