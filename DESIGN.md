---
name: Minerva
description: Afiche de velada. Hueso, tinta y un solo bermellón para lo urgente.
colors:
  hueso: "oklch(0.93 0.012 80)"
  hueso-claro: "oklch(0.965 0.007 80)"
  hueso-hundido: "oklch(0.895 0.013 80)"
  tinta: "oklch(0.18 0.004 60)"
  concreto: "oklch(0.46 0.008 70)"
  borde: "oklch(0.85 0.014 80)"
  borde-input: "oklch(0.8 0.014 80)"
  marca-bermellon: "oklch(0.57 0.21 29)"
  peligro: "oklch(0.52 0.2 29)"
  estado-ok: "oklch(0.47 0.11 150)"
  estado-aviso: "oklch(0.55 0.13 65)"
typography:
  titular:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(3rem, 14vw, 5.5rem)"
    fontWeight: 800
    lineHeight: 0.9
    letterSpacing: "-0.005em"
  rotulo:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.16em"
  cuerpo:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
rounded:
  sm: "2.4px"
  md: "4px"
spacing:
  pagina-movil: "16px"
  pagina-escritorio: "40px"
  bloque: "20px"
components:
  button-primary:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.hueso-claro}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "0 16px"
  button-outline:
    backgroundColor: "{colors.hueso}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.md}"
    height: "44px"
  input:
    backgroundColor: "{colors.hueso-claro}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.md}"
    height: "44px"
  encabezado-app:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.hueso}"
    height: "56px"
  nav-item-activo:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.hueso}"
    rounded: "{rounded.md}"
---

# Design System: Minerva

## Overview
**Afiche de velada.** Cada pantalla es un cartel de pelea sobrio: papel hueso, tinta casi negra y un solo trazo bermellón para lo que importa. Nace de las referencias del fundador (afiches de MMA), pero sin su textura ni su caos en las pantallas de trabajo: de ellas se toman la tipografía condensada como estructura, la paleta corta y el contraste alto.

Dos registros:
- **Pantallas de trabajo** (Hoy, Socios, Pagos, Panel, Ajustes): modo operar. El mundo aporta tipografía, paleta, densidad y un gesto distintivo; la navegación y los controles son los estándar. La puerta manda: todo se resuelve con un pulgar y de un vistazo.
- **Superficies de marca** (login, landing, redes): el afiche completo, con grano de impresión y titulares enormes.

**Marca madre multi-rubro.** La base (hueso, tinta, concreto, Archivo) es de Minerva. `--marca` es el acento del rubro: gimnasios = bermellón. Cuando lleguen clínicas o enfermerías, se cambia solo `--marca` por rubro; la base no se toca.

## Colors
Estrategia contenida: neutros cálidos del mundo y un solo acento.

### Primary
- **Tinta** (`tinta`): texto, botón principal, encabezado de la app, ítem de navegación activo. Es la voz fuerte; no es un color de acento.

### Secondary
- **Bermellón** (`marca-bermellon`): el trazo de pincel, la marca, y en el futuro "vencido". Escaso a propósito.
- **Peligro** (`peligro`): versión más oscura del bermellón para texto de error chico (contraste 4,5:1 sobre hueso).

### Neutral
- **Hueso** (`hueso`): fondo. **Hueso claro** (`hueso-claro`): campos, popovers, superficies. **Hueso hundido** (`hueso-hundido`): hover y esqueletos.
- **Concreto** (`concreto`): texto secundario (≈6:1 sobre hueso).
- **Borde** (`borde`, `borde-input`): líneas de 1 px.

### Estados del socio
`estado-ok` (al día), `estado-aviso` (por vencer) y `peligro`/`marca-bermellon` (vencido). **Siempre acompañados de la palabra** ("AL DÍA", "POR VENCER", "VENCIDO"); nunca solo color.

### Named Rules
- **Un solo bermellón por pantalla.** Si dos cosas compiten por el rojo, una de las dos no es urgente.
- **Nada de grises fríos.** Todo neutro está teñido hacia el hueso.

## Typography
Una sola familia, **Archivo variable** (Google Fonts vía `next/font`, eje `wdth` 62–125). El ancho es la jerarquía:

### Hierarchy
- **Titular** (`.titular`): ancho 62 %, peso 800, mayúsculas, interlineado 0,9, números tabulares. Títulos de sección, nombre del gimnasio, y en el Hito 2 los números que importan (días para vencer, montos, fechas).
- **Rótulo** (`.rotulo`): ancho 125 %, peso 600, mayúsculas, tracking 0,16em, 11 px. La palabra "Minerva", etiquetas de grupo. Nunca como eyebrow arriba de un título.
- **Cuerpo**: ancho 100 %, 16 px, interlineado 1,6, medida máxima ~36ch en textos de ayuda.
- Botones y navegación: cuerpo en semibold.

### Named Rules
- **El número es el titular.** Cuando una pantalla tiene un dato que decide (vence en 3 días, debe 250 Bs), va en titular grande, no en una tarjeta con etiqueta.

## Layout
- Celular primero (360 px). Márgenes 16 px; en escritorio 40 px.
- App: encabezado en tinta de 56 px fijo arriba; celular con navegación inferior de 64 px + `safe-area-inset-bottom`; md o más con columna lateral de 224 px en hueso.
- Contenido alineado arriba, no centrado en la pantalla.
- Login: celular con banda de marca arriba y formulario abajo; escritorio en dos columnas (marca a la izquierda, formulario a la derecha).

## Elevation & Depth
Plano. Sin sombras de tarjeta; la separación es por borde de 1 px o por cambio de tono. Única sombra: los popovers (menú de cuenta), con desplazamiento y desenfoque suaves (`0 8px 24px -12px` de tinta al 35 %).

## Shapes
Radio chico (4 px; 2,4 px para lo más chico). Nada de píldoras ni tarjetas redondeadas. El único trazo orgánico es el pincel bermellón (`Trazo`, SVG propio).

## Components
- **Botón**: 44 px de alto (48 px el grande), semibold. Principal en tinta; outline sobre hueso.
- **Input**: 44 px, fondo hueso claro, borde de 1 px.
- **Encabezado de la app**: tinta, nombre del gimnasio en titular, rótulo "Minerva" desde `sm`.
- **Navegación**: activo invertido en tinta (`aria-current="page"`); en celular el ícono va en una placa de tinta de 48×28.
- **Estado vacío**: titular grande, trazo bermellón debajo, una línea de ayuda con ícono. Sin tarjeta.
- **Trazo**: solo en marca (login, landing) y estados vacíos.
- **Grano** (`.grano`): solo en superficies de marca.
- Íconos: lucide-react, trazo 1,75 (2,25 activo).

## Do's and Don'ts
**Do**
- Escribir el estado con palabras además del color.
- Usar el titular para el dato que decide.
- Mantener 44 px en todo lo tocable.
- Cambiar solo `--marca` para un rubro nuevo.

**Don't**
- Grano, textura o trazo en pantallas de trabajo.
- Tarjetas con ícono + título + texto como estructura de página.
- Eyebrows/kickers arriba de los títulos.
- Colores sueltos de Tailwind (`bg-blue-500`, `text-red-600`): solo tokens.
- Sombras duras desplazadas, degradados, texto con degradado, glassmorphism.
- Logos de UFC, fotos de atletas o piezas del artista de las referencias: son atmósfera, no material.
- Modo oscuro por defecto: la puerta tiene luz de día. Los tokens `.dark` existen pero no se activan.
