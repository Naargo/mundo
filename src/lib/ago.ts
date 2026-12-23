// When something last happened, the way a person says it: "3 hours ago",
// "yesterday", "4 days ago". For the menu, where each course shows when the
// learner last wrote in it.
export function ago(t: number, now = Date.now()): string {
  const min = Math.round((now - t) / 60_000)
  if (min < 1) return 'just now'
  if (min < 60) return min === 1 ? 'a minute ago' : `${min} minutes ago`
  const hours = Math.round(min / 60)
  const midnight = (x: number) => new Date(x).setHours(0, 0, 0, 0)
  const days = Math.round((midnight(now) - midnight(t)) / 86_400_000)
  // Late last night still reads as hours: "yesterday" for 1 a.m. at 3 a.m.
  // would sound longer than it was.
  if (days === 0 || hours < 12) return hours === 1 ? 'an hour ago' : `${hours} hours ago`
  if (days === 1) return 'yesterday'
  if (days < 7) return `${days} days ago`
  if (days < 14) return 'last week'
  return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

// Whether a course counts as studied today, for the menu's check: they
// finished a session in it today, with Done for today or by telling the
// tutor, who closes it with {{end}}. Ten minutes of
// messages was tried first, and a session marked done is the plainer sign.
export function studiedToday(msgs: Array<{ at: number; done: number }>, now = Date.now()): boolean {
  const midnight = new Date(now).setHours(0, 0, 0, 0)
  return msgs.some((m) => m.done && m.at >= midnight)
}
