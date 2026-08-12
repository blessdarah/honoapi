import { generateSpecs } from "hono-openapi";
import { writeFileSync } from "node:fs";
import { createApp } from "../src/app";
import { specConfig } from "../src/lib/openapi/config";

const app = createApp();
const spec = await generateSpecs(app, specConfig);

writeFileSync("openapi.json", JSON.stringify(spec, null, 2) + "\n");
console.log(`Wrote openapi.json (${JSON.stringify(spec).length} bytes)`);
