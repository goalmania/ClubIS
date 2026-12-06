// Aiuti per i job che lavorano su tutti i club insieme (cron, controlli scadenze).
import type { createAdminClient } from '@/lib/supabase/admin'

type Risposta<T> = { data: T[] | null; error: { message: string } | null }

const PAGINA = 1000 // max-rows di default di Supabase/PostgREST

// Supabase restituisce al massimo 1000 righe per richiesta: oltre, le righe in
// più spariscono senza errore. `pagina` deve ordinare in modo stabile e
// applicare .range(da, a).
export async function tutteLeRighe<T>(pagina: (da: number, a: number) => PromiseLike<Risposta<T>>): Promise<Risposta<T>> {
  const righe: T[] = []
  for (let da = 0; ; da += PAGINA) {
    const { data, error } = await pagina(da, da + PAGINA - 1)
    if (error) return { data: null, error }
    righe.push(...(data ?? []))
    if (!data || data.length < PAGINA) return { data: righe, error: null }
  }
}

// .in() con migliaia di id supera la lunghezza massima dell'URL della richiesta.
export function aBlocchi<T>(lista: T[], dimensione = 100): T[][] {
  const blocchi: T[][] = []
  for (let i = 0; i < lista.length; i += dimensione) blocchi.push(lista.slice(i, i + dimensione))
  return blocchi
}

// Tutte le righe con colonna IN ids, a blocchi e paginate.
export async function righePerIds<T>(
  ids: string[],
  query: (blocco: string[], da: number, a: number) => PromiseLike<Risposta<T>>,
): Promise<Risposta<T>> {
  const righe: T[] = []
  for (const blocco of aBlocchi(Array.from(new Set(ids)))) {
    const { data, error } = await tutteLeRighe<T>((da, a) => query(blocco, da, a))
    if (error) return { data: null, error }
    righe.push(...(data ?? []))
  }
  return { data: righe, error: null }
}

// Chiavi "destinatario|riferimento" delle notifiche già create, per non duplicarle.
export function chiaveNotifica(destinatarioId: string, riferimentoId: string) {
  return `${destinatarioId}|${riferimentoId}`
}

// Una sola lettura (a blocchi) al posto di una query per ogni coppia destinatario×riferimento.
// null se la lettura fallisce: il chiamante non inserisce nulla (meglio di duplicare).
export async function notificheGiaCreate(db: ReturnType<typeof createAdminClient>, tipo: string, riferimentoIds: string[]) {
  const { data, error } = await righePerIds(riferimentoIds, (blocco, da, a) =>
    db.from('notifiche_sistema')
      .select('id, destinatario_id, riferimento_id')
      .eq('tipo', tipo)
      .in('riferimento_id', blocco)
      .order('id')
      .range(da, a))
  if (error) {
    console.error('[notifiche] Errore lettura notifiche esistenti:', error.message)
    return null
  }
  return new Set((data ?? []).map(n => chiaveNotifica(n.destinatario_id as string, n.riferimento_id as string)))
}

// Insert a blocchi; ritorna quante righe sono state inserite.
export async function inserisciNotifiche(db: ReturnType<typeof createAdminClient>, righe: Record<string, unknown>[], etichetta: string) {
  let inserite = 0
  for (const blocco of aBlocchi(righe, 500)) {
    const { error } = await db.from('notifiche_sistema').insert(blocco)
    if (error) console.error(`${etichetta} Errore insert notifiche:`, error.message)
    else inserite += blocco.length
  }
  return inserite
}
