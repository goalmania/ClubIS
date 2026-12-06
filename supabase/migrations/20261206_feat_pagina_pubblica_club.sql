-- Consenso della società a pubblicare i propri dati pubblici (nome, città,
-- campi, categorie, email ufficiale, sito) sulla pagina /iscriviti/<slug>
-- e nella sitemap. Spento di default: senza consenso la pagina mostra solo
-- nome + modulo ed è noindex.
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS pagina_pubblica BOOLEAN NOT NULL DEFAULT false;
