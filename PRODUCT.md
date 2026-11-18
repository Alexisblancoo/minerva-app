# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Primaria: la recepcionista en la puerta.** Usa Minerva con el celular, de pie, mientras entra gente. Su trabajo: buscar a un socio en segundos, ver si está al día, registrar un pago o una renovación. Es la que más horas pasa en la app.
- **Secundaria: el dueño del gimnasio.** Paga Minerva y mira el panel un par de veces al día: cuánto entró este mes, quién venció, quién está por vencer. En negocios chicos también atiende la puerta.
- Negocios objetivo hoy: gimnasios chicos y medianos, boxes de crossfit, estudios de pilates y academias (baile, artes marciales) de Santa Cruz de la Sierra, Bolivia.

## Product Purpose
Minerva no vende "software para gimnasios": vende **mensualidades cobradas**. El dueño sabe en 10 segundos quién debe, y el sistema avisa por WhatsApp antes de cada vencimiento. Éxito: negocios que lo usan 4 semanas seguidas sin ayuda del fundador y pagan la suscripción.

## Positioning
Pensado para la puerta de un negocio boliviano: celular primero, en español de Bolivia, vencimientos calculados en hora de La Paz, cobro por QR, y avisos por WhatsApp incluidos. Reemplaza el cuaderno, el Excel y la memoria, no a un ERP.

## Operating Context
- Recepción: celular en la mano, luz variable, interrupciones, gente esperando. Cada pantalla tiene que resolverse con un pulgar y de un vistazo.
- Dueño: celular o computadora, sin apuro, mirando números.
- El fundador muestra el sistema real en su celular durante las visitas comerciales (10 visitas en la Fase 0).
- Roles: `dueno` (todo) y `recepcion` (no ve Panel ni Ajustes ni ingresos totales).

## Capabilities and Constraints
- Next.js + Tailwind 4 + shadcn/ui, PWA instalable, mobile-first. Supabase con aislamiento por gimnasio (RLS).
- Hito 1 (hecho): login, roles, navegación por rol y pantallas vacías: Panel, Hoy, Socios, Pagos, Ajustes.
- Hito 2 (siguiente): socios, planes por fecha y pagos de período completo. Hito 3: control de puerta y panel del dueño. Hito 4: avisos por WhatsApp.
- Precio: 250 Bs/mes hasta 200 socios activos; 350 Bs/mes hasta 500.
- Sin facturación SIAT, inventario ni datos clínicos en el MVP.

## Brand Commitments
- Nombre: **Minerva**. Existe un logo `[PENDIENTE: ruta del archivo]`.
- **Marca madre multi-rubro:** una sola marca para gimnasios hoy y clínicas, consultorios y enfermerías después; cada rubro lleva su propio acento sin cambiar la base.
- Voz: español de Bolivia con voseo ("Revisá", "Probá"), directa y cálida, sin tecnicismos.
- La marca también vive en la landing, las redes sociales y la demo de las visitas.

## Evidence on Hand
- Referencias visuales del fundador en `C:\Users\juice\OneDrive\Desktop\diseño` (31 imágenes únicas): afiches de MMA de un artista de TikTok. Son referencia de atmósfera, **no material propio**: tienen marcas de UFC, fotos de atletas reales y el trabajo de otro artista. Nada de eso se usa ni se imita literalmente.
- Sin clientes, testimonios, cifras de uso ni capturas reales todavía (0 visitas, 0 pilotos). No inventar ninguno.

## Product Principles
1. **La puerta manda.** Si una decisión ayuda al dueño pero frena a la recepcionista en la puerta, gana la puerta.
2. **Plata primero.** Lo que se ve primero es quién debe y cuánto entró; todo lo demás espera.
3. **De un vistazo.** Estado del socio legible en menos de un segundo, con luz mala y un pulgar.
4. **Una marca, varios rubros.** Lo que se diseña para gimnasios no puede impedir que la misma Minerva sirva a una clínica.
5. **Velocidad primero.** Menos piezas y menos pantallas; nada decorativo que cueste rendimiento en un celular de gama media.

## Accessibility & Inclusion
- Celulares de gama media y conexiones irregulares: liviana y rápida.
- Uso a pleno sol y con prisa: contraste alto y áreas táctiles de 44 px o más.
- El estado del socio (al día, por vencer, vencido) nunca se comunica solo con color.
