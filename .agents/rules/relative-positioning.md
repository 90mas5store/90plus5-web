# Regla Estricta: Posicionamiento Relativo en Flujo Normal (Cero Capas Secundarias Sobrepuestas)

## 1. Mandato Principal
Todos los contenedores de sección, barras de filtros, controles de ordenamiento, carruseles de categorías/marcas/tallas y columnas internas de contenido en la tienda **DEBEN usar posicionamiento `relative`** dentro del flujo normal del documento:
- **PROHIBIDO** aplicar `sticky` o `fixed` en barras de control secundarias (`CatalogControlBar`, `CollectionToolbar`), rieles de filtros (`ShoeSizeFilterChips`, `BrandFilterChips`, `ActiveFilterChips`), encabezados de tablas internas o columnas de galería en página de producto.
- **PROHIBIDO** usar márgenes negativos horizontales (`-mx-4`) sin contención `relative` que provoquen desbordes o colisiones visuales sobre elementos vecinos.

## 2. Motivo de Experiencia de Usuario
Apilar barras `sticky` debajo del `Header` principal genera colisiones de `z-index`, elementos flotantes sobrepuestos al hacer scroll (especialmente cuando cambia la altura del header por banners en vivo) y pérdida de área útil de lectura en móviles.

## 3. Únicas Excepciones Permitidas para `fixed`
El posicionamiento fuera del flujo normal (`fixed`) se reserva **única y exclusivamente** para:
1. Navegación global superior (`Header`) e inferior móvil (`MobileBottomNav`).
2. Capas superpuestas de sistema: modales centrados (`createPortal`), *drawers* laterales (`CartDrawer`, `CatalogFilterModal`) y barras flotantes dedicadas de acción de compra cuando el botón primario no está en pantalla.

## 4. Proporciones Ideales en Ficha de Producto (PDP)
- **Móvil (`< 1024px`):** Visor principal a ancho completo útil (`w-full`, `aspect-[1/1.05]`, `rounded-2xl`) con `touch-action: pan-y` cuando no hay zoom activo, seguido inmediatamente por la ficha unificada (Escudo + Equipo + Modelo + Precio + Entrega + Variantes/Tallas) para que la primera captura de pantalla incluya toda la información clave sin franjas negras laterales.
- **Desktop (`≥ 1024px`):** Distribución proporcional `7 / 5` columnas (`max-w-7xl`): columna izquierda con miniaturas verticales `w-16` + visor protagonista `aspect-[4/4.5]` (`max-h-[600px]`, lupa óptica proyectada sobre `naturalWidth / naturalHeight`) seguido por descripción y 3 sellos de confianza; columna derecha con encabezado unificado, selectores, acordeón compacto de dorsal/parches y botón `AGREGAR AL PEDIDO` visible en el primer pantallazo.
