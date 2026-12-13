// Copies the shared contracts (single source in /contracts) into src/generated for the site build.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..", "..", "..");
const out = join(here, "..", "src", "generated");
mkdirSync(out, { recursive: true });
copyFileSync(join(repo, "contracts", "catalog", "apps.json"), join(out, "apps.json"));
console.log("contracts synced -> src/generated");
