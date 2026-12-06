import { createAdminClient } from '@/lib/supabase/admin'
import { CATEGORIE_SQUADRA } from '@/lib/settore-giovanile'

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://clubis.it').replace(/\/$/, '')
// clubis.it/ fa redirect al login: il link "Gestito con ClubIS" va alla pagina marketing.
export const CLUBIS_MARKETING_URL = 'https://dmfootballservices.it/clubis'

export type ClubPubblico = {
  nome: string
  logo_url: string | null
  citta: string | null
  pagina_pubblica: boolean
  provincia: string | null
  email_ufficiale: string | null
  sito_web: string | null
  anno_fondazione: number | null
  campi: { nome: string; indirizzo: string | null }[]
  categorie: string[]
}

// Client admin perché clubs ha RLS solo per utenti autenticati. Si leggono SOLO
// colonne pensate per il pubblico: mai legale rappresentante, telefono, dati
// fiscali o dati di tesserati/minori. Senza consenso torna solo nome/logo/città.
export async function getClubPubblico(clubId: string): Promise<ClubPubblico | null> {
  const db = createAdminClient()
  const { data: c } = await db
    .from('clubs')
    .select('nome, logo_url, citta, provincia, email_ufficiale, sito_web, anno_fondazione, pagina_pubblica')
    .eq('id', clubId)
    .maybeSingle()
  if (!c) return null
  const base = { nome: c.nome, logo_url: c.logo_url, citta: c.citta }
  if (!c.pagina_pubblica) {
    return { ...base, pagina_pubblica: false, provincia: null, email_ufficiale: null, sito_web: null, anno_fondazione: null, campi: [], categorie: [] }
  }
  const [{ data: campi }, { data: squadre }] = await Promise.all([
    db.from('campi').select('nome, indirizzo').eq('club_id', clubId).eq('attivo', true).order('nome'),
    db.from('squadre').select('categoria_eta').eq('club_id', clubId).eq('attiva', true),
  ])
  const cat = CATEGORIE_SQUADRA as Record<string, { label: string; ordine: number }>
  const categorie = Array.from(new Set((squadre ?? []).map(s => s.categoria_eta as string)))
    .filter(k => cat[k])
    .sort((a, b) => cat[a].ordine - cat[b].ordine)
    .map(k => cat[k].label)
  return {
    ...base,
    pagina_pubblica: true,
    provincia: c.provincia,
    email_ufficiale: c.email_ufficiale,
    // solo http(s): il valore lo scrive la società e finisce in un href
    sito_web: c.sito_web ? (/^https?:\/\//i.test(c.sito_web) ? c.sito_web : `https://${c.sito_web}`) : null,
    anno_fondazione: c.anno_fondazione,
    campi: campi ?? [],
    categorie,
  }
}

export function faqClub(club: ClubPubblico, titoloModulo: string): { q: string; a: string }[] {
  const faq = [{
    q: `Come iscriversi a ${club.nome}?`,
    a: `Compila il modulo online "${titoloModulo}" in questa pagina: la segreteria di ${club.nome} ricontatta la famiglia all'email indicata per confermare l'iscrizione.`
      + (club.email_ufficiale ? ` Per informazioni scrivi a ${club.email_ufficiale}.` : ''),
  }]
  const conIndirizzo = club.campi.filter(c => c.indirizzo)
  if (conIndirizzo.length) {
    faq.push({
      q: `Dove si allena ${club.nome}?`,
      a: `${club.nome} si allena a: ${conIndirizzo.map(c => `${c.nome}, ${c.indirizzo}`).join('; ')}.`,
    })
  }
  return faq
}
