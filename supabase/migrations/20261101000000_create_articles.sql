-- Media-Pulse articles table for Supabase PostgreSQL.
-- Apply once in the Supabase SQL Editor or through Supabase CLI migrations.

BEGIN;

CREATE TABLE IF NOT EXISTS public.articles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source TEXT NOT NULL,
    title TEXT NOT NULL,
    link TEXT NOT NULL UNIQUE,
    published_date TIMESTAMPTZ,
    category TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;

-- Remove broad/default table privileges before granting the intended access.
REVOKE ALL ON TABLE public.articles FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE public.articles TO anon, authenticated;
GRANT INSERT, UPDATE ON TABLE public.articles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.articles TO service_role;

DROP POLICY IF EXISTS articles_select_public ON public.articles;
CREATE POLICY articles_select_public
    ON public.articles
    FOR SELECT
    TO anon, authenticated
    USING (TRUE);

DROP POLICY IF EXISTS articles_insert_authenticated ON public.articles;
CREATE POLICY articles_insert_authenticated
    ON public.articles
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS articles_update_authenticated ON public.articles;
CREATE POLICY articles_update_authenticated
    ON public.articles
    FOR UPDATE
    TO authenticated
    USING (auth.uid() IS NOT NULL)
    WITH CHECK (auth.uid() IS NOT NULL);

COMMIT;
