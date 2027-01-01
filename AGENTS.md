# Directrices y Reglas para Antigravity en 90+5 Store

## Reglas de Redacción y Copy
1. **NO PONER AÑOS DE TEMPORADA EN COPIES NI TÍTULOS**:
   - Queda estrictamente prohibido hardcodear años o rangos de temporada (ej: `2024/25`, `2025/26`, `24/25`, `25/26`) en títulos, subtítulos, banners, héroes, badges, píldoras ni metadatos SEO.
   - En su lugar, usar siempre términos perennes: *"Nueva Colección & Novedades"*, *"Camisas y camisetas de fútbol"*, *"Versión Jugador y Aficionado"*.
   - Los años de temporada solo deben mostrarse si provienen de la base de datos de manera dinámica (`product.season`) o de textos que el dueño escribe en el admin (banners, temporada actual, marquesina, etc.). El admin SÍ puede contener años; el código NUNCA (ni en defaults, fallbacks, placeholders ni datos estructurados).
2. **NO AFIRMAR QUE LOS PRODUCTOS SON OFICIALES U ORIGINALES**:
   - Prohibido usar "oficial", "original", "auténtica" o "licenciada" para prendas, parches, dorsales o tipografías, y atribuirles tecnologías de marca (ej: Dri-FIT, HEAT.RDY), en textos, metadatos, correos o archivos para IA.
   - No declarar `brand` en los datos estructurados ni en el feed de Meta.
   - "Oficial" sí se puede usar para lo que lo es: cuentas bancarias, redes sociales o competiciones.

## Principios de Diseño y Posicionamiento
- Estética deportiva de lujo oscura: fondo `#07080a`, acentos en rojo primario, biseles superiores de luz specular (`border-white/10`, `via-white/20`).
- Modularidad estricta: componentes independientes, reutilizables y sin hardcodear datos (evitar archivos monolíticos).
- **REGLA CERO HARDCODEO (TODO MODULARIZADO)**:
  - Nada se escribe "a mano" dentro de componentes o páginas: dominios/URLs, textos de marca, teléfonos, redes, precios, plazos, listas de categorías/ligas, colores de marca, claves SEO, etc. viven en una sola fuente (`src/lib/config/*`, settings del admin en `store_settings`, o la base de datos) y se importan.
  - La URL del sitio se obtiene SIEMPRE de `SITE_URL` (`src/lib/config/site.ts`); jamás concatenar dominios ni `localhost` en el código.
  - Si un dato se repite en dos lugares, se extrae a un módulo/constante/helper compartido antes de duplicarlo.
- **IMÁGENES OPTIMIZADAS (SIN VERCEL IMAGE OPTIMIZATION)**:
  - Toda subida de imágenes desde el admin usa `uploadToStorage()` (`src/lib/images/uploadToStorage.ts`), que genera las versiones WebP (`variants/w{ancho}/…`) antes de devolver la URL. Nunca llamar `supabase.storage.upload()` directo para fotos públicas.
  - `next/image` usa el cargador propio `src/lib/images/imageLoader.ts`; anchos y reglas viven en `src/lib/images/variants.ts`. Si se cambian los anchos, re-ejecutar `POST /api/admin/images/variants/backfill` hasta `remaining: 0`.
- Filosofía Apple Design: física de resortes, controles táctiles y feedback claro.
- **REGLA MOBILE-FIRST Y PARIDAD MÓVIL/PC**:
  - Todo componente se diseña primero para móvil y luego se escala a PC (`base` → `sm:` → `md:` → `lg:`).
  - Móvil y PC deben tener **la misma estructura, el mismo contenido y las mismas acciones**; PC solo gana espacio y tamaño, nunca bloques extra ni contenido distinto. Evitar `hidden md:block` / `md:hidden` para contenido (se permite solo en navegación global).
  - Eliminar todo lo que no aporte valor funcional: adornos, textos de relleno, contadores decorativos. Cada bloque debe decirle al cliente **dónde está, qué hay y cuál es el siguiente paso**.
- **REGLA ESTRICTA DE POSICIONAMIENTO RELATIVO (CERO BARRAS SOBREPUESTAS)**:
  - Todas las secciones internas, barras de filtros, selectores de tallas/marcas, carruseles y columnas de producto **deben usar `position: relative`** en el flujo natural del documento.
  - Queda prohibido usar `sticky` o `fixed` en barras secundarias de catálogo/colecciones, carruseles de tallas o columnas de galería que provoquen elementos flotantes sobrepuestos al hacer scroll (`fixed` se reserva exclusivamente para el `Header` global, `MobileBottomNav` y modales/drawers).
  - En ficha de producto (PDP), mantener arquitectura proporcional `7/5` (`max-w-7xl`, 100% `relative`): en móvil foto a ancho completo `aspect-[1/1.05]` con `touch-action: pan-y` y ficha unificada debajo lista para screenshot; en PC visor protagonista `aspect-[4/4.5]` (`max-h-[600px]`), siempre con la prenda completa (`object-contain`, nunca recortada) con miniaturas verticales `w-16`, lupa óptica fiel al aspect ratio real (`naturalWidth/naturalHeight`), y descripción + sellos debajo de la galería para equilibrar ambas columnas.
- **REGLA DE DESATURACIÓN VISUAL (CERO PÍLDORAS SOBRE PÍLDORAS NI CAJAS ANIDADAS)**:
  - Queda prohibido saturar vistas con múltiples píldoras/badges por ítem o anidar píldoras dentro de píldoras (ej. contadores en cápsula dentro de tabs) y subcajas con borde dentro de tarjetas contenedoras.
  - Reservar badges con borde exclusivamente para **un estado principal por bloque** (ej. `OrderStatusBadge`); el resto de metadatos (talla, versión, parches, banco, referencia, fecha, saldo complementario, contadores) debe presentarse en **tipografía limpia separada con `·`** y listas con divisores finos (`divide-y divide-white/[0.06]`) en lugar de cajas individuales.
- **JERARQUÍA ESTRICTA DE ACCIONES Y LEY DE PROXIMIDAD (CERO COMPETENCIA VISUAL)**:
  - Mantener **una sola acción principal** dominante por pantalla o bloque (`bg-white text-black font-extrabold`).
  - Las **acciones secundarias** deben usar peso visual calmado (`bg-white/[0.06]` sin bordes fuertes) y las **acciones terciarias/utilitarias** deben ser enlaces de texto o botones ghost discretos (`text-neutral-400 hover:text-white`) para no competir con el CTA principal.
  - **Ley de Proximidad**: ubicar cada control exactamente junto al dato que modifica (ej. `Editar precio` pegado al precio del artículo, `Editar` pegado al costo de envío, `Verificar` / `Rechazar` junto al pago pendiente) y agrupar bloques relacionados con espaciado y líneas divisorias finas en vez de múltiples bordes.

## Estándar Homologado de Diseño para el Panel Admin
Para asegurar 100% de coherencia visual en todas las pantallas del admin:
1. **Encabezado de Página (Header)**:
   - Contenedor: `p-4 sm:p-5 md:p-6 rounded-2xl sm:rounded-3xl bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent flex flex-col md:flex-row md:items-center justify-between gap-4`.
   - Icono: `p-2 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0`.
   - Título: `text-xl sm:text-2xl md:text-3xl font-black text-white tracking-tight`.
   - Subtítulo: `text-xs sm:text-sm text-neutral-400 mt-0.5`.
2. **Superficie / Card Contenedor**:
   - `bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-7 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent`.
   - Subheader de sección: `flex items-center justify-between pb-3.5 border-b border-white/[0.06] mb-4`.
3. **Tarjetas KPI**:
   - `bg-[#0a0c10]/80 backdrop-blur-xl border border-white/[0.08] p-4 sm:p-5 rounded-2xl relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent`.
   - Título/Etiqueta: `text-[11px] font-bold uppercase tracking-wider text-neutral-400 flex items-center justify-between`.
   - Indicador: punto sutil de 2x2 (`w-2 h-2 rounded-full [color]`).
   - Valor: `text-2xl sm:text-3xl font-black text-white font-mono tracking-tight mt-2`.
   - Leyenda: `text-[11px] text-neutral-500 mt-1 truncate`.
4. **Controles Segmentados (Filtros Rápidos)**:
   - Barra: `inline-flex items-center gap-1 bg-white/[0.04] p-1 rounded-xl sm:rounded-2xl border border-white/[0.06] overflow-x-auto`.
   - Botón Activo: `bg-white text-black font-extrabold text-xs px-3 py-1.5 rounded-lg sm:rounded-xl shadow-xs active:scale-[0.98]`.
   - Botón Inactivo: `text-neutral-300 hover:text-white hover:bg-white/5 font-semibold text-xs px-3 py-1.5 rounded-lg sm:rounded-xl transition-all`.
5. **Formularios & Buscadores (Inputs)**:
   - `bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-neutral-500 outline-none focus:border-white/30 focus:ring-1 focus:ring-white/20 transition-all`.
6. **Badges de Estado**:
   - Sin cajas fluorescentes. Tono sobre tono suave (`bg-[color]/10 text-[color] border border-[color]/20`) con punto de color sutil (`w-1.5 h-1.5 rounded-full [color]`).
7. **Botones de Acción**:
   - Primario: `bg-white text-black font-extrabold hover:bg-neutral-200 active:scale-[0.98] rounded-xl px-4 py-2.5 text-xs sm:text-sm transition-all shadow-sm`.
   - Secundario: `bg-white/5 hover:bg-white/10 active:scale-[0.98] text-neutral-300 hover:text-white border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs sm:text-sm transition-all`.
   - WhatsApp / Success: `bg-emerald-500/10 hover:bg-emerald-500/20 active:scale-[0.98] text-emerald-400 border border-emerald-500/20 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-all`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
