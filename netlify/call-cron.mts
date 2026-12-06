// Sostituisce i "crons" di vercel.json, che Netlify ignora.
export async function callCron(path: string) {
  const base = process.env.CRON_TARGET_URL || process.env.URL
  const res = await fetch(`${base}${path}`, {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  })
  const body = await res.text()
  console.log(path, res.status, body.slice(0, 500))
  if (!res.ok) throw new Error(`${path} -> ${res.status}`)
}
