import { cache } from 'react'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { getClubPubblico, faqClub, SITE_URL, CLUBIS_MARKETING_URL, type ClubPubblico } from '@/lib/pagina-pubblica-club'
import FormIscrizionePublic from './FormIscrizionePublic'

// cache(): generateMetadata e la pagina condividono le stesse query per richiesta.
const getModulo = cache(async (slug: string) => {
  const supabase = createClient()
  const { data: modulo } = await supabase
    .from('moduli_iscrizione')
    .select('*, clubs(nome, logo_url, citta)')
    .eq('slug', slug)
    .eq('attivo', true)
    .maybeSingle()
  return modulo
})
const getClub = cache(getClubPubblico)

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const modulo = await getModulo(slug)
  if (!modulo) return { title: 'Modulo non trovato — ClubIS', robots: { index: false } }
  const club = await getClub(modulo.club_id)
  const nome = club?.nome ?? modulo.clubs?.nome ?? 'Società sportiva'
  const pubblica = !!club?.pagina_pubblica
  const luogo = [club?.citta, club?.provincia && `(${club.provincia})`].filter(Boolean).join(' ')
  const description = pubblica
    ? `Iscrizioni online a ${nome}${luogo ? `, ${luogo}` : ''}: ${modulo.titolo}.`
      + (club!.categorie.length ? ` Categorie: ${club!.categorie.join(', ')}.` : '')
      + (club!.campi.length ? ` Campo: ${club!.campi[0].nome}.` : '')
    : `Modulo di iscrizione online di ${nome}.`
  const url = `${SITE_URL}/iscriviti/${slug}`
  return {
    metadataBase: new URL(SITE_URL),
    title: `${nome} — iscrizioni, contatti e sede`,
    description,
    alternates: { canonical: url },
    // Senza consenso della società la pagina resta raggiungibile ma non indicizzata.
    robots: pubblica ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title: `${nome} — iscrizioni`, description, url, type: 'website', ...(club?.logo_url ? { images: [club.logo_url] } : {}) },
  }
}

const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c')

function SchedaPubblica({ club, url, titoloModulo }: { club: ClubPubblico | null; url: string; titoloModulo: string }) {
  const footer = (
    <footer style={{ textAlign: 'center', marginTop: 32, fontSize: 12, color: '#666' }}>
      <a href={CLUBIS_MARKETING_URL} style={{ color: '#888' }}>Gestito con ClubIS</a>
    </footer>
  )
  if (!club?.pagina_pubblica) return footer
  const faq = faqClub(club, titoloModulo)
  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'SportsOrganization',
      name: club.nome,
      url,
      sport: 'Calcio',
      ...(club.logo_url && { logo: club.logo_url }),
      ...(club.email_ufficiale && { email: club.email_ufficiale }),
      ...(club.sito_web && { sameAs: [club.sito_web] }),
      ...(!!club.anno_fondazione && { foundingDate: String(club.anno_fondazione) }),
      ...(club.citta && { address: { '@type': 'PostalAddress', addressLocality: club.citta, ...(club.provincia && { addressRegion: club.provincia }), addressCountry: 'IT' } }),
      ...(club.campi.length > 0 && { location: club.campi.map(c => ({ '@type': 'SportsActivityLocation', name: c.nome, ...(c.indirizzo && { address: c.indirizzo }) })) }),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ]
  const row: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', gap: 16, padding: '8px 0', borderBottom: '1px solid var(--separator)', fontSize: 13 }
  return (
    <section style={{ maxWidth: 520, margin: '32px auto 0', color: '#ddd' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <h2 style={{ ...headingStyle, fontSize: 18 }}>Informazioni su {club.nome}</h2>
      <dl style={{ margin: 0 }}>
        {club.citta && <div style={row}><dt style={{ color: '#888' }}>Sede</dt><dd style={{ margin: 0, textAlign: 'right' }}>{club.citta}{club.provincia ? ` (${club.provincia})` : ''}</dd></div>}
        {!!club.anno_fondazione && <div style={row}><dt style={{ color: '#888' }}>Fondazione</dt><dd style={{ margin: 0 }}>{club.anno_fondazione}</dd></div>}
        {club.campi.map(c => (
          <div key={c.nome} style={row}><dt style={{ color: '#888' }}>Campo</dt><dd style={{ margin: 0, textAlign: 'right' }}>{c.nome}{c.indirizzo ? ` — ${c.indirizzo}` : ''}</dd></div>
        ))}
        {club.categorie.length > 0 && <div style={row}><dt style={{ color: '#888' }}>Categorie</dt><dd style={{ margin: 0, textAlign: 'right' }}>{club.categorie.join(', ')}</dd></div>}
        {club.email_ufficiale && <div style={row}><dt style={{ color: '#888' }}>Email</dt><dd style={{ margin: 0 }}><a href={`mailto:${club.email_ufficiale}`} style={{ color: '#c8f000' }}>{club.email_ufficiale}</a></dd></div>}
        {club.sito_web && <div style={row}><dt style={{ color: '#888' }}>Sito</dt><dd style={{ margin: 0 }}><a href={club.sito_web} rel="noopener" style={{ color: '#c8f000' }}>{club.sito_web.replace(/^https?:\/\//, '')}</a></dd></div>}
      </dl>
      <h2 style={{ ...headingStyle, fontSize: 18, marginTop: 28 }}>Domande frequenti</h2>
      {faq.map(f => (
        <div key={f.q} style={{ marginBottom: 14 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>{f.q}</h3>
          <p style={{ ...subStyle, color: '#aaa', lineHeight: 1.6 }}>{f.a}</p>
        </div>
      ))}
      {footer}
    </section>
  )
}

function ChiusoPage({ club }: { club: { nome: string } }) {
  return (
    <div style={centeredStyle}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>📅</div>
        <h1 style={headingStyle}>Iscrizioni chiuse</h1>
        <p style={subStyle}>Il periodo di iscrizione per <strong>{club.nome}</strong> è terminato.</p>
        <p style={subStyle}>Contatta la segreteria per informazioni.</p>
      </div>
    </div>
  )
}

function EsauritoPage({ club }: { club: { nome: string } }) {
  return (
    <div style={centeredStyle}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>⚠</div>
        <h1 style={headingStyle}>Posti esauriti</h1>
        <p style={subStyle}>Tutti i posti disponibili per <strong>{club.nome}</strong> sono stati occupati.</p>
        <p style={subStyle}>Contatta la segreteria per essere messo/a in lista d'attesa.</p>
      </div>
    </div>
  )
}

const centeredStyle: React.CSSProperties = {
  minHeight: '100vh', display: 'flex', alignItems: 'center',
  justifyContent: 'center', background: '#0a0a0a', color: '#f5f3ee',
  padding: 24,
}
const headingStyle: React.CSSProperties = {
  fontFamily: 'var(--font-display)', fontWeight: 700,
  fontSize: 28, textTransform: 'none', marginBottom: 8, letterSpacing: '-0.01em',
}
const subStyle: React.CSSProperties = { color: '#888', fontSize: 14, marginBottom: 6 }

export default async function PaginaIscrizione({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = createClient()
  const modulo = await getModulo(slug)

  if (!modulo) {
    return (
      <div style={centeredStyle}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
          <h1 style={headingStyle}>Modulo non trovato</h1>
          <p style={subStyle}>Il link non è valido o il modulo è stato chiuso.</p>
        </div>
      </div>
    )
  }

  const club = await getClub(modulo.club_id)
  // clubs ha RLS per utenti autenticati: per i visitatori anonimi il join è vuoto.
  if (club) modulo.clubs = { nome: club.nome, logo_url: club.logo_url, citta: club.citta }

  const oggi = new Date().toISOString().split('T')[0]
  if (modulo.data_chiusura && modulo.data_chiusura < oggi) {
    return <ChiusoPage club={modulo.clubs} />
  }

  if (modulo.max_iscrizioni) {
    const { count } = await supabase
      .from('richieste_iscrizione')
      .select('*', { count: 'exact', head: true })
      .eq('modulo_id', modulo.id)
      .neq('stato', 'rifiutata')
    if ((count ?? 0) >= modulo.max_iscrizioni) {
      return <EsauritoPage club={modulo.clubs} />
    }
  }

  return (
    <FormIscrizionePublic modulo={modulo}>
      <SchedaPubblica club={club} url={`${SITE_URL}/iscriviti/${slug}`} titoloModulo={modulo.titolo} />
    </FormIscrizionePublic>
  )
}
