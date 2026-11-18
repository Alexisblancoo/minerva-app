import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import manifest from "@/app/manifest";

const publicDir = fileURLToPath(new URL("../../public", import.meta.url));

describe("PWA manifest y service worker", () => {
  test("expone metadatos principales de la PWA", () => {
    const data = manifest();

    expect(data.name).toBe("Minerva");
    expect(data.short_name).toBe("Minerva");
    expect(data.start_url).toBe("/");
    expect(data.display).toBe("standalone");
    expect(data.lang).toBe("es");
    expect(data.description).toBe("Mensualidades cobradas para gimnasios");
    expect(data.background_color).toBe("#131110");
    expect(data.theme_color).toBe("#131110");
  });

  test("incluye iconos 192x192, 512x512 y maskable con archivos existentes en public/", () => {
    const data = manifest();
    const icons = data.icons ?? [];

    expect(icons.some((icon) => icon.sizes === "192x192")).toBe(true);
    expect(icons.some((icon) => icon.sizes === "512x512")).toBe(true);
    expect(icons.some((icon) => icon.purpose === "maskable")).toBe(true);

    for (const icon of icons) {
      const relativeSrc = icon.src.replace(/^\/+/, "");
      const filePath = path.join(publicDir, relativeSrc);
      expect(fs.existsSync(filePath)).toBe(true);
    }
  });

  test("public/sw.js no contiene primitivas de cacheo", () => {
    const swPath = path.join(publicDir, "sw.js");
    const swContent = fs.readFileSync(swPath, "utf8");

    expect(swContent).not.toContain("caches.");
    expect(swContent).not.toContain("respondWith");
    expect(swContent).not.toContain("addAll");
  });
});
