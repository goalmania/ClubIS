-- Note Club — repository di conoscenza libera per il club (decisioni, note su
-- fornitori/giocatori/casi gestiti) che oggi non ha un posto dove stare e si
-- perde quando chi la sa se ne va. Prima versione: solo ruolo segretario
-- (vedi feature gate 'note_club' in src/lib/features.ts).
--
-- autore_nome è denormalizzato (non un join su utenti) di proposito: il
-- flusso di cancellazione membro (src/app/api/admin/elimina-account-membro)
-- cancella davvero la riga utenti, quindi un join perderebbe il nome
-- dell'autore esattamente nel caso che questa tabella esiste per evitare.

CREATE TABLE IF NOT EXISTS note_club (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id       UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  autore_id     UUID REFERENCES utenti(id) ON DELETE SET NULL,
  autore_nome   VARCHAR(200) NOT NULL,
  titolo        VARCHAR(200) NOT NULL,
  contenuto     TEXT NOT NULL,
  entita_tipo   VARCHAR(30),
  entita_id     UUID,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS note_club_club_created ON note_club(club_id, created_at DESC);
CREATE INDEX IF NOT EXISTS note_club_entita        ON note_club(club_id, entita_tipo, entita_id);

ALTER TABLE note_club ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  DROP POLICY IF EXISTS club_isolation ON note_club;
  CREATE POLICY club_isolation ON note_club
    FOR ALL TO authenticated
    USING     (club_id = my_club_id() OR is_super_admin())
    WITH CHECK (club_id = my_club_id() OR is_super_admin());
END $$;

NOTIFY pgrst, 'reload schema';
