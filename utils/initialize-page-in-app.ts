import path from 'path';
import { Project } from 'ts-morph';
import { ICONS } from '../constants/icons';
import { camelCase } from "change-case";
import { getAppClassPath } from './get-app-class-path';
import { ensureAppClassExists } from './ensure-app-class-exists';
import { PoaOptions } from '../interfaces/poa-options';

export async function initializePageInApp(app: string, pageObjectPath: string, className: string, options: PoaOptions) {
  await ensureAppClassExists(app, options)
  const project = new Project();
  const appClassFilePath = getAppClassPath(app);
  const appClassSource = project.addSourceFileAtPath(appClassFilePath);

  const appClass = appClassSource.getClass(() => true);
  const pagePropertyName = camelCase(className);
  const alreadyInitialized = appClass?.getInstanceProperty(pagePropertyName);

  if (!alreadyInitialized && appClass) {
    const appClassName = appClass.getName()
    if (!appClassName) {
      console.error(`${ICONS.failed} App class does not have a name.`)
      console.error(`${ICONS.bot} Check the app class to make sure it has a name: ${appClassFilePath}`)
      process.exit(1)
    }

    let relativePOPath = path.relative(path.dirname(appClassFilePath), pageObjectPath).replace(/\\/g, '/').replace(/\.ts$/, '');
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
    console.log(`${ICONS.write} ${className} initialized in ${appClassName} at: ${appClassFilePath}`);
  }
}
