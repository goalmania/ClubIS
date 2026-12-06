import { callCron } from '../call-cron.mts'

export default () => callCron('/api/cron/expire-trials')

export const config = { schedule: '0 3 * * *' }
