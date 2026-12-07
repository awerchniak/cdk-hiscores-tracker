// Helpers for plotting HiScores timestamps on a proportional time axis.
//
// The API returns timestamps as wall-clock strings in one of three shapes,
// depending on aggregation level:
//   monthly: "YYYY-MM"
//   daily:   "YYYY-MM-DD"
//   raw:     "YYYY-MM-DD HH:MM:SS"
//
// They are parsed as UTC purely as a fixed reference frame: every day is then
// exactly 24h wide on the axis (no DST jumps in the viewer's local zone), and
// formatting back with UTC getters reproduces the same strings the API sent.

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const MAX_TICKS = 10
const RAW_TICK_STEPS = [HOUR / 2, HOUR, 2 * HOUR, 3 * HOUR, 6 * HOUR, 12 * HOUR, DAY]

const pad = n => String(n).padStart(2, '0')

export function parseTimestamp(timestamp) {
  const match = timestamp.match(
    /^(\d{4})-(\d{2})(?:-(\d{2})(?: (\d{2}):(\d{2}):(\d{2}))?)?$/
  )
  if (!match) return NaN
  const [, y, mo, d = '01', hh = '00', mi = '00', ss = '00'] = match
  return Date.UTC(+y, +mo - 1, +d, +hh, +mi, +ss)
}

export function timestampUnit(timestamp) {
  if (/^\d{4}-\d{2}$/.test(timestamp)) return 'month'
  if (/^\d{4}-\d{2}-\d{2}$/.test(timestamp)) return 'day'
  return 'raw'
}

export function formatTime(ms, unit) {
  const d = new Date(ms)
  const month = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`
  if (unit === 'month') return month
  const day = `${month}-${pad(d.getUTCDate())}`
  if (unit === 'day') return day
  return `${day} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}

// Keep every k-th tick so at most MAX_TICKS remain.
function thin(ticks) {
  const k = Math.ceil(ticks.length / MAX_TICKS)
  return k <= 1 ? ticks : ticks.filter((_, i) => i % k === 0)
}

// Evenly spaced calendar ticks spanning [min, max], so a gap in the data
// still gets its days (or months, or hours) labelled on the axis.
export function buildTicks(min, max, unit) {
  const ticks = []
  if (unit === 'month') {
    const start = new Date(min)
    for (let m = start.getUTCMonth(); ; m++) {
      const t = Date.UTC(start.getUTCFullYear(), m, 1)
      if (t > max) break
      ticks.push(t)
    }
    return thin(ticks)
  }
  const step = unit === 'day'
    ? DAY
    : RAW_TICK_STEPS.find(s => (max - min) / s <= MAX_TICKS) ?? DAY
  for (let t = Math.ceil(min / step) * step; t <= max; t += step) {
    ticks.push(t)
  }
  return thin(ticks)
}

// Axis domain for the plotted data. A single point gets some padding so it
// isn't drawn on a zero-width axis.
export function buildDomain(min, max, unit) {
  if (min !== max) return [min, max]
  const padding = unit === 'month' ? 15 * DAY : unit === 'day' ? DAY / 2 : HOUR
  return [min - padding, max + padding]
}
