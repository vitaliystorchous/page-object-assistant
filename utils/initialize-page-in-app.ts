import path from 'path';
import { Project } from 'ts-morph';
import { ICONS } from '../constants/icons';
import { camelCase } from "change-case";
import * as inquirer  from '@inquirer/prompts';

export async function initializePageInApp(appClassPath: string, pageObjectPath: string, className: string, shouldInitialize: boolean | undefined) {
  const project = new Project();
  const appClassSource = project.addSourceFileAtPath(appClassPath);
  const appClass = appClassSource.getClass(() => true);
  const pagePropertyName = camelCase(className);
  const alreadyInitialized = appClass?.getInstanceProperty(pagePropertyName);

  if (!alreadyInitialized && appClass) {
    const appClassName = appClass.getName()
    if (!appClassName) {
      console.error(`${ICONS.failed} App class does not have a name.`)
      console.error(`${ICONS.bot} Check the app class to make sure it has a name: ${appClassPath}`)
      process.exit(1)
    }
    if (shouldInitialize === undefined) {
      shouldInitialize = await inquirer.confirm({
        message: `${ICONS.bot} ${className} is not initialized in the ${appClassName} class. Do you want to add it?`,
        default: true,
      });
    }

    if (shouldInitialize) {
      let relativePOPath = path.relative(path.dirname(appClassPath), pageObjectPath).replace(/\\/g, '/').replace(/\.ts$/, '');
      if (!relativePOPath.startsWith('./')) {
        relativePOPath = './' + relativePOPath;
      }

      appClassSource.addImportDeclaration({
        namedImports: [className],
        moduleSpecifier: relativePOPath,
      });

      const properties = appClass.getProperties();

      appClass?.insertProperty(properties.length, {
        name: pagePropertyName,
        initializer: `new ${className}()`,
      });

      await appClassSource.save();
      console.log(`${ICONS.write} ${className} initialized in ${appClassName} at: ${appClassPath}`);
    }
  }
}
