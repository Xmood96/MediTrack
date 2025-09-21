export function fmtDate(v: any) {
  if (!v) return ''
  const d = (v instanceof Date) ? v : (typeof v === 'object' && v && typeof v.toDate === 'function' ? v.toDate() : new Date(v))
  if (!d || Number.isNaN(d.getTime())) return ''
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}/${m}/${day}`
}

export function fmtDateTime(v: any) {
  if (!v) return ''
  const d = (v instanceof Date) ? v : (typeof v === 'object' && v && typeof v.toDate === 'function' ? v.toDate() : new Date(v))
  if (!d || Number.isNaN(d.getTime())) return ''
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  let hours = d.getHours()
  const minutes = String(d.getMinutes()).padStart(2, '0')
  const ampm = hours >= 12 ? 'PM' : 'AM'
  hours = hours % 12
  if (hours === 0) hours = 12
  const hh = String(hours).padStart(2, '0')
  return `${y}/${m}/${day} ${hh}:${minutes} ${ampm}`
}
