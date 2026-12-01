'use client'
import { useState, useEffect, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useClubId } from '@/lib/club-context'
import { matchSearch } from '@/lib/search'
import { PageHeader, FormField, EmptyState, Modal } from '@/components/ui'

type Nota = {
  id: string
  autore_nome: string
  titolo: string
  contenuto: string
  created_at: string
}

const EMPTY_FORM = { titolo: '', contenuto: '' }

function formatData(iso: string) {
  return new Date(iso).toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function NoteClubPage() {
  const supabase = createClient()
  const clubId = useClubId()
  const [note,       setNote]       = useState<Nota[]>([])
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [modalOpen,  setModalOpen]  = useState(false)
  const [form,       setForm]       = useState(EMPTY_FORM)
  const [saving,     setSaving]     = useState(false)
  const [saveError,  setSaveError]  = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      if (!clubId) return
      await reload(clubId)
      setLoading(false)
    }
    load()
  }, [clubId]) // eslint-disable-line react-hooks/exhaustive-deps

  const reload = async (cid: string) => {
    const { data } = await supabase
      .from('note_club')
      .select('id, autore_nome, titolo, contenuto, created_at')
      .eq('club_id', cid)
      .order('created_at', { ascending: false })
    setNote(data ?? [])
  }

  const apriNuova = () => {
    setForm(EMPTY_FORM)
    setSaveError(null)
    setModalOpen(true)
  }

  const salva = async () => {
    if (!clubId || !form.titolo.trim() || !form.contenuto.trim()) return
    setSaving(true)
    setSaveError(null)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setSaving(false); setSaveError('Sessione non valida — ricarica la pagina.'); return }

    const { data: utente } = await supabase.from('utenti').select('nome, cognome').eq('id', user.id).single()
    const autoreNome = utente ? `${utente.nome} ${utente.cognome}`.trim() : 'Utente'

    const { error } = await supabase.from('note_club').insert({
      club_id: clubId,
      autore_id: user.id,
      autore_nome: autoreNome,
      titolo: form.titolo.trim(),
      contenuto: form.contenuto.trim(),
    })

    setSaving(false)
    if (error) { setSaveError(error.message); return }
    await reload(clubId)
    setModalOpen(false)
  }

  const noteFiltrate = useMemo(() => {
    if (!search.trim()) return note
    return note.filter(n => matchSearch(search, n.titolo, n.contenuto, n.autore_nome))
  }, [note, search])

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, color: 'var(--gray)' }}>Caricamento...</div>

  return (
    <div>
      <PageHeader
        title="Note club"
        subtitle={`${note.length} nota${note.length === 1 ? '' : 'e'} · decisioni, convenzioni e casi gestiti, così non si perdono quando qualcuno cambia ruolo`}
        actions={<button onClick={apriNuova} className="btn btn-primary btn-sm">+ Nuova nota</button>}
      />

      <div style={{ marginBottom: 16 }}>
        <input
          className="input"
          placeholder="Cerca per titolo, contenuto o autore..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ maxWidth: 360 }}
        />
      </div>

      {noteFiltrate.length === 0 ? (
        <EmptyState
          icon="📋"
          title={search.trim() ? 'Nessuna nota trovata' : 'Ancora nessuna nota'}
          subtitle={search.trim() ? "Prova con un'altra parola di ricerca." : 'Scrivi qui le decisioni e le convenzioni del club che altrimenti restano solo in testa a qualcuno.'}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {noteFiltrate.map(n => (
            <div key={n.id} className="card" style={{ padding: '18px 22px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, marginBottom: 6 }}>
                <div style={{ fontWeight: 600, color: 'var(--white)' }}>{n.titolo}</div>
                <div style={{ fontSize: 12, color: 'var(--gray)', whiteSpace: 'nowrap' }}>{n.autore_nome} · {formatData(n.created_at)}</div>
              </div>
              <div style={{ fontSize: 14, color: 'var(--gray)', whiteSpace: 'pre-wrap' }}>{n.contenuto}</div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Nuova nota">
        <FormField label="Titolo" required>
          <input className="input" value={form.titolo} onChange={e => setForm(f => ({ ...f, titolo: e.target.value }))} placeholder="Es. Fornitore materiale sportivo — accordo pagamento" />
        </FormField>
        <FormField label="Contenuto" required error={saveError ?? undefined}>
          <textarea className="input" rows={6} value={form.contenuto} onChange={e => setForm(f => ({ ...f, contenuto: e.target.value }))} placeholder="Cosa è successo, cosa è stato deciso e perché..." />
        </FormField>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
          <button onClick={() => setModalOpen(false)} className="btn btn-secondary btn-sm" disabled={saving}>Annulla</button>
          <button onClick={salva} className="btn btn-primary btn-sm" disabled={saving || !form.titolo.trim() || !form.contenuto.trim()}>
            {saving ? 'Salvataggio...' : 'Salva nota'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
