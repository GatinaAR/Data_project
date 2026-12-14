BEGIN;

ALTER TABLE public.articles
    ADD COLUMN IF NOT EXISTS sentiment TEXT;

ALTER TABLE public.articles
    DROP CONSTRAINT IF EXISTS articles_sentiment_check;

ALTER TABLE public.articles
    ADD CONSTRAINT articles_sentiment_check
    CHECK (sentiment IS NULL OR sentiment IN ('Positive', 'Neutral', 'Negative'));

GRANT SELECT, UPDATE ON TABLE public.articles TO service_role;

COMMIT;
