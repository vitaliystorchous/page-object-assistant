import { ICONS } from "../../constants/icons";
import { getPOInfo } from "./get-po-info";

export function printResult(result: ReturnType<typeof getPOInfo>, format: 'json' | 'plain') {
  if (format === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`${ICONS.search} Route:         ${result.route}`);
    console.log(`${ICONS.folder} File Path:     ${result.filePath}`);
    if (result.className) console.log(`${ICONS.tag} Class Name:    ${result.className}`);
    console.log(`${result.fileExists ? ICONS.passed : ICONS.failed} File Exists:   ${result.fileExists}`);
  }
}