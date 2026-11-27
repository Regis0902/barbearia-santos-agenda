export function toMinutes(value) {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}
export function toTime(value) {
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}
export function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && aEnd > bStart;
}
export function isSlotAvailable({ start, duration, open, close, breakStart, breakEnd, busy = [] }) {
  const end = start + duration;
  if (!Number.isFinite(duration) || duration <= 0 || start < open || end > close) return false;
  if (breakStart != null && breakEnd != null && overlaps(start, end, breakStart, breakEnd)) return false;
  return !busy.some(item => overlaps(start, end, item.start, item.end));
}
export function findAvailableStarts({ duration, open, close, breakStart, breakEnd, busy = [], step = 10 }) {
  const starts = [];
  for (let start = open; start + duration <= close; start += step) {
    if (isSlotAvailable({ start, duration, open, close, breakStart, breakEnd, busy })) starts.push(start);
  }
  return starts;
}
