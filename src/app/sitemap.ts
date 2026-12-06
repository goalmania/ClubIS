import type { MetadataRoute } from 'next'
import { createAdminClient } from '@/lib/supabase/admin'
import { SITE_URL } from '@/lib/pagina-pubblica-club'

export const revalidate = 3600

// Solo moduli attivi di società che hanno acceso la pagina pubblica.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const oggi = new Date().toISOString().split('T')[0]
  const { data } = await createAdminClient()
    .from('moduli_iscrizione')
    .select('slug, created_at, data_chiusura, clubs!inner(pagina_pubblica, attivo)')
    .eq('attivo', true)
    .eq('clubs.pagina_pubblica', true)
    .eq('clubs.attivo', true)
  return (data ?? [])
    .filter(m => !m.data_chiusura || m.data_chiusura >= oggi)
    .map(m => ({ url: `${SITE_URL}/iscriviti/${m.slug}`, lastModified: m.created_at, changeFrequency: 'weekly', priority: 0.7 }))
}
