import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import nextEnv from "@next/env";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());
const dbUrl = process.env.SUPABASE_DB_URL;
if (!dbUrl) throw new Error("Falta SUPABASE_DB_URL en .env.local");
const executable = process.platform === "win32" ? "npx.cmd" : "npx";
const result = spawnSync(executable, ["--yes", "supabase", "gen", "types", "typescript", "--db-url", dbUrl, "--schema", "public"], { encoding: "utf8", windowsHide: true, shell: process.platform === "win32" });
if (result.error) throw result.error;
if (result.status !== 0) {
  if (result.stderr) process.stderr.write(result.stderr);
  process.exit(result.status ?? 1);
}
mkdirSync("src/lib/supabase", { recursive: true });
writeFileSync("src/lib/supabase/database.types.ts", result.stdout, "utf8");
