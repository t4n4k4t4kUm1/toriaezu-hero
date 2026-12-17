// 冒険日誌のデータ（ここ30日の挑戦）を読み込むフック
import { useCallback, useEffect, useState } from 'react'
import { backend } from '../../backend'
import { addDays, startOfLocalDay } from '../../lib/date'
import { friendlyError } from '../../lib/errors'
import type { SessionWithTitle } from '../../types/quest'

/** 日誌に出す日数 */
export const JOURNAL_DAYS = 30

export function useJournal(onError?: (message: string) => void) {
  const [sessions, setSessions] = useState<SessionWithTitle[]>([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const since = addDays(startOfLocalDay(), -(JOURNAL_DAYS - 1)).toISOString()
      setSessions(await backend.listJournal(since))
    } catch (e) {
      onError?.(friendlyError(e))
    }
    setLoading(false)
  }, [onError])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    void refresh()
  }, [refresh])

  return { sessions, loading, refresh }
}
