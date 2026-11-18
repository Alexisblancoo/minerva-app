// Genera los íconos y los isotipos de la interfaz desde las imágenes fuente de
// assets/marca/. Correr con `npm run marca:imagenes` si cambia el logo.
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const source = (name) => path.join(root, "assets/marca", name);
const output = (name) => path.join(root, name);

// Íconos cuadrados con fondo. Las fuentes ya traen la cabeza centrada:
// isotipo-simple al 78 % (íconos comunes) e isotipo-hueso-sobre-tinta al 60 %,
// que es la zona segura del recorte circular (maskable).
const iconos = [
  { file: "public/icons/icon-192.png", input: "isotipo-simple.png", size: 192 },
  { file: "public/icons/icon-512.png", input: "isotipo-simple.png", size: 512 },
  { file: "public/icons/icon-maskable-512.png", input: "isotipo-hueso-sobre-tinta.png", size: 512 },
  { file: "src/app/icon.png", input: "isotipo-simple.png", size: 48 },
  { file: "src/app/apple-icon.png", input: "isotipo-simple.png", size: 180 },
];

// Isotipos para la interfaz: solo la cabeza, recortada y con fondo transparente,
// para apoyarla sobre cualquier superficie (también sobre el grano del login).
const isotipos = [
  { file: "public/marca/isotipo-hueso.png", color: { r: 236, g: 231, b: 223 }, size: 96 },
  { file: "public/marca/isotipo-tinta.png", color: { r: 19, g: 17, b: 16 }, size: 96 },
];

for (const job of iconos) {
  await mkdir(path.dirname(output(job.file)), { recursive: true });
  await sharp(source(job.input)).resize(job.size, job.size).png().toFile(output(job.file));
  console.log(`${job.file} — ${job.size}x${job.size}`);
}

// La cabeza en hueso sobre tinta: la luminancia es la máscara de la figura.
const { data, info } = await sharp(source("isotipo-hueso-sobre-tinta.png"))
  .trim({ background: "#131110", threshold: 20 })
  .greyscale()
  .raw()
  .toBuffer({ resolveWithObject: true });

for (const job of isotipos) {
  await mkdir(path.dirname(output(job.file)), { recursive: true });
  const rgba = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < info.width * info.height; i++) {
    const alfa = Math.max(0, Math.min(255, Math.round(((data[i] - 19) / (236 - 19)) * 255)));
    rgba.set([job.color.r, job.color.g, job.color.b, alfa], i * 4);
  }
  await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } })
    .resize(job.size, job.size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(output(job.file));
  console.log(`${job.file} — ${job.size}x${job.size} (transparente)`);
}
