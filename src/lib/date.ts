// 日付の小道具

/** 日時を、端末の時刻での 'YYYY-MM-DD' にする */
export function toYmd(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** 利用者の端末の時刻で「今日」を 'YYYY-MM-DD' の形で返す */
export function todayLocal(): string {
  return toYmd(new Date())
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土']

/** 'YYYY-MM-DD' を「11/21(土)」の形にする */
export function formatDateJa(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return `${m}/${d}(${WEEKDAYS[date.getDay()]})`
}

/** 'HH:MM:SS' を「21:00」の形にする */
export function formatTime(hms: string): string {
  return hms.slice(0, 5)
}

/** 端末の時刻で、その日の0時 */
export function startOfLocalDay(d: Date = new Date()): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

/** n 日後（マイナスなら n 日前）の同じ時刻 */
export function addDays(d: Date, n: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

/** 曜日の1文字（日〜土） */
export function weekdayJa(d: Date): string {
  return WEEKDAYS[d.getDay()]
}
