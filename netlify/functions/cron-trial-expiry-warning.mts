// Sostituisce il cron di vercel.json, che Netlify ignora. Orario in UTC come su Vercel.
export default async () => {
  const path = '/api/cron/trial-expiry-warning'
  const res = await fetch(`${process.env.CRON_TARGET_URL || process.env.URL}${path}`, {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  })
  console.log(path, res.status, (await res.text()).slice(0, 500))
  if (!res.ok) throw new Error(`${path} -> ${res.status}`)
}

export const config = { schedule: '0 9 * * *' }
