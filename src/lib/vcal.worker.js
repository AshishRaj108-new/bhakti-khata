import { calendarFor } from './vcalc.js'
onmessage = e => postMessage(calendarFor(...e.data))
