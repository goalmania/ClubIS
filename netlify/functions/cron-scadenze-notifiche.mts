import { callCron } from '../call-cron.mts'

export default () => callCron('/api/cron/scadenze-notifiche')

export const config = { schedule: '0 9 * * *' }
