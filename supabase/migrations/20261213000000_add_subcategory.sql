-- Media-Pulse: add subcategory column for article sub-classification.
-- Apply in the Supabase SQL Editor, or run: supabase db push

BEGIN;

ALTER TABLE public.articles
    ADD COLUMN IF NOT EXISTS subcategory TEXT;

GRANT SELECT, UPDATE ON TABLE public.articles TO service_role;

COMMIT;
