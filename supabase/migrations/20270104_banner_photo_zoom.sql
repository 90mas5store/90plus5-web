-- Acercamiento de la foto de cada colección, por pantalla. 100 = la foto justa para llenar el espacio.
--
-- Aplicar ANTES de desplegar el código que la acompaña: la portada y las colecciones leen estas columnas.
-- La versión anterior del sitio sigue funcionando igual con esta migración aplicada.
ALTER TABLE public.special_banners
    ADD COLUMN IF NOT EXISTS image_zoom_mobile smallint NOT NULL DEFAULT 100 CHECK (image_zoom_mobile BETWEEN 100 AND 300),
    ADD COLUMN IF NOT EXISTS image_zoom_desktop smallint NOT NULL DEFAULT 100 CHECK (image_zoom_desktop BETWEEN 100 AND 300);
