-- Conteo anónimo de visitas: un total por día y canal, sin nada que identifique a la persona
-- 90+5 Store
--
-- Aplicar ANTES de desplegar el código que la acompaña: sin esta tabla las visitas no se cuentan.
-- La versión anterior del sitio sigue funcionando igual con esta migración aplicada.

BEGIN;

CREATE TABLE IF NOT EXISTS public.daily_visits (
    day date NOT NULL,
    source text NOT NULL CHECK (length(source) BETWEEN 1 AND 40),
    visits integer NOT NULL DEFAULT 0 CHECK (visits >= 0),
    PRIMARY KEY (day, source)
);
COMMENT ON TABLE public.daily_visits IS 'Total de visitas por día y canal. No guardar aquí IP, sesión, página, ciudad ni aparato: la política de privacidad promete que es anónimo.';

-- Los administradores leen; solo el servidor suma
ALTER TABLE public.daily_visits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.daily_visits FROM anon, authenticated;
GRANT SELECT ON public.daily_visits TO authenticated;
GRANT ALL ON public.daily_visits TO service_role;

DROP POLICY IF EXISTS "Admins leen daily_visits" ON public.daily_visits;
CREATE POLICY "Admins leen daily_visits" ON public.daily_visits FOR SELECT TO authenticated USING ((SELECT public.is_admin()));

-- Suma de un solo paso: dos visitas al mismo tiempo no se pisan
CREATE OR REPLACE FUNCTION public.count_visit(p_day date, p_source text)
RETURNS void
LANGUAGE sql
SET search_path = ''
AS $$
    INSERT INTO public.daily_visits AS v (day, source, visits)
    VALUES (p_day, p_source, 1)
    ON CONFLICT (day, source) DO UPDATE SET visits = v.visits + 1;
$$;

REVOKE ALL ON FUNCTION public.count_visit(date, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.count_visit(date, text) TO service_role;

COMMIT;
