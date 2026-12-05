# Regla Estricta: Desaturación Visual, Jerarquía de Acciones y Ley de Proximidad

## 1. Mandato Principal — Cero Píldoras sobre Píldoras ni Cajas Anidadas
Todas las pantallas de la tienda y del panel admin **DEBEN evitar la saturación de píldoras/badges y el anidamiento excesivo de cajas con borde**:
- **PROHIBIDO** anidar píldoras dentro de píldoras (por ejemplo, contadores en cápsula dentro de botones de tabs o badges dentro de contenedores con borde).
- **PROHIBIDO** envolver cada metadato individual (talla, versión, parche, banco, referencia, fecha, saldo, contador) en su propia píldora o chip con borde.
- **PROHIBIDO** apilar subcajas con borde dentro de una tarjeta contenedora cuando una lista con divisores finos (`divide-y divide-white/[0.06]`) o una línea tipográfica limpia comunica mejor la información.

## 2. Uso Correcto de Badges y Tipografía
- Reservar badges con borde exclusivamente para **un estado principal por bloque** (por ejemplo, `OrderStatusBadge`).
- Presentar el resto de metadatos relacionados en **tipografía limpia separada con `·`** (ej.: `Jugador · Talla M · x1`, `Transferencia · BAC · Ref 1234 · 04/12/2026`, `· 100% Saldado`).
- Priorizar contraste tipográfico, peso (`font-extrabold`, `font-semibold`), `font-mono` para montos/IDs y líneas divisorias sutiles (`border-white/[0.06]`) en lugar de cajas y bordes redundantes.

## 3. Jerarquía Estricta de Acciones (Cero Competencia Visual)
Cada pantalla o bloque operativo debe dejar inequívocamente claro qué es lo principal y qué es secundario:
1. **Acción Principal (máximo 1 dominante por pantalla/contexto):** peso visual alto (`bg-white text-black font-extrabold`), reservada para el siguiente paso natural (ej.: `Avanzar estado`, `Subir comprobante de pago`, `Confirmar`).
2. **Acciones Secundarias:** peso visual calmado (`bg-white/[0.06] hover:bg-white/[0.12]`, sin bordes fuertes) para tareas de soporte (ej.: `Registrar pago`, `+ Abono`).
3. **Acciones Terciarias / Utilitarias:** enlaces de texto limpios o iconos ghost discretos (`text-neutral-400 hover:text-white`) para no competir visualmente con el CTA principal (ej.: `Rechazar`, `Llamar`, `Copiar guía`, `Google Maps`, `¿Dudas? WhatsApp`).

## 4. Ley de Proximidad
Agrupar los elementos relacionados mediante cercanía espacial y divisores finos, colocando cada control exactamente junto al dato que modifica:
- `Editar precio` ubicado pegado al precio de cada artículo.
- `Editar` ubicado en la misma línea que `Costo de envío`.
- `Verificar pago` y `Rechazar` ubicados directamente junto al movimiento pendiente correspondiente.
- Acciones de contacto (`WhatsApp`, `Llamar`) agrupadas con los datos del cliente, y utilidades de entrega (`Copiar guía`, `Google Maps`) agrupadas con la dirección.
