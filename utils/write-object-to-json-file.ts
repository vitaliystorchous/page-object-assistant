import fs from "fs";
import { ICONS } from "../constants/icons";

export function writeObjectToJsonFile(object: any, outputFile: string) {
  const json = JSON.stringify(object, null, 2);
  fs.writeFileSync(outputFile, json, 'utf-8');
  console.log(`${ICONS.write} Output written to ${outputFile}`);
}