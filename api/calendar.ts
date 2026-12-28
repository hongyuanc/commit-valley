import { calendarHandler } from '../server/api.ts'

// Public deployments only read the anonymous GitHub contribution graph.
export default calendarHandler()
