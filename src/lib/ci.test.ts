import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const RUTA_WORKFLOW = fileURLToPath(new URL("../../.github/workflows/ci.yml", import.meta.url));

const COMANDOS = ["npm ci", "npm run typecheck", "npm run lint", "npm run test", "npm run build"];

function leerWorkflow(): string {
  return readFileSync(RUTA_WORKFLOW, "utf8");
}

describe("workflow de integración continua", () => {
  it("existe .github/workflows/ci.yml", () => {
    expect(() => leerWorkflow()).not.toThrow();
  });

  it("corre instalación, typecheck, lint, test y build", () => {
    const workflow = leerWorkflow();
    for (const comando of COMANDOS) {
      expect(workflow).toContain(comando);
    }
  });

  it("no usa secretos ni permite que un paso falle en silencio", () => {
    const workflow = leerWorkflow();
    expect(workflow).not.toContain("secrets.");
    expect(workflow).not.toContain("continue-on-error");
  });

  it("declara permisos de solo lectura sobre el contenido", () => {
    expect(leerWorkflow()).toContain("contents: read");
  });
});
