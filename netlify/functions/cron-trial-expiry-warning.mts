import { callCron } from '../call-cron.mts'

export default () => callCron('/api/cron/trial-expiry-warning')

export const config = { schedule: '0 9 * * *' }
