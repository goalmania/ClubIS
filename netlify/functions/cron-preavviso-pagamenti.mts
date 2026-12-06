import { callCron } from '../call-cron.mts'

export default () => callCron('/api/cron/preavviso-pagamenti')

export const config = { schedule: '0 8 * * *' }
