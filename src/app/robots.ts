import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/pagina-pubblica-club'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/iscriviti/', disallow: ['/dashboard', '/admin', '/api', '/auth'] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
