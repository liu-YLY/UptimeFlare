// Use the last persisted check, not a narrow wall-clock window. Persist the first
// eligible failure even during cooldown so a later check cannot announce it twice.
export function downNotice(
  start: number,
  lastUpdate: number,
  now: number,
  changed: boolean,
  graceMinutes = 0,
  skipChanges = false
) {
  const due = noticeTime(start, graceMinutes)
  if (now < due) return false
  return lastUpdate < due || (changed && !skipChanges)
}

export function noticeTime(start: number, graceMinutes = 0) {
  // The scheduler runs once per minute and can drift by up to half a tick.
  return start + Math.max(0, graceMinutes * 60 - 30)
}
