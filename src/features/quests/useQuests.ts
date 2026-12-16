// クエストの種類と予約をまとめて管理する「フック」
import { useCallback, useEffect, useState } from 'react'
import { backend } from '../../backend'
import { todayLocal } from '../../lib/date'
import type { Quest, QuestReservation, ReservationWithTitle, ReserveInput } from '../../types/quest'

const message = (e: unknown) => (e instanceof Error ? e.message : String(e))

export function useQuests() {
  const [quests, setQuests] = useState<Quest[]>([])
  const [reservations, setReservations] = useState<QuestReservation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 読み直す（挑戦・帰還・予約のあとにも呼ぶ）
  const refresh = useCallback(async () => {
    try {
      const [q, r] = await Promise.all([backend.listQuests(), backend.listReservations(todayLocal())])
      setQuests(q)
      setReservations(r)
      setError(null)
    } catch (e) {
      setError(message(e))
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    // 初回の読み込み（状態の更新は返事を待ってから行われる）
    // oxlint-disable-next-line react/set-state-in-effect
    void refresh()
  }, [refresh])

  const reserve = useCallback(
    async (input: ReserveInput) => {
      try {
        await backend.reserve(input)
      } catch (e) {
        setError(message(e))
        return false
      }
      await refresh()
      return true
    },
    [refresh],
  )

  const cancelReservation = useCallback(async (id: string) => {
    try {
      await backend.cancelReservation(id)
      setReservations((prev) => prev.filter((r) => r.id !== id))
    } catch (e) {
      setError(message(e))
    }
  }, [])

  const togglePin = useCallback(async (quest: Quest) => {
    try {
      await backend.setPinned(quest.id, !quest.is_pinned)
      setQuests((prev) => prev.map((q) => (q.id === quest.id ? { ...q, is_pinned: !q.is_pinned } : q)))
    } catch (e) {
      setError(message(e))
    }
  }, [])

  // ---- 画面で使いやすい形に振り分ける ----
  const today = todayLocal()
  const titleOf = new Map(quests.map((q) => [q.id, q.title]))
  const withTitle = (r: QuestReservation): ReservationWithTitle => ({
    ...r,
    title: titleOf.get(r.quest_id) ?? '',
  })

  const todayReservations = reservations.filter((r) => r.scheduled_date === today).map(withTitle)
  const upcomingReservations = reservations
    .filter((r) => r.scheduled_date > today && !r.fulfilled_at)
    .map(withTitle)
  // 予約日が過ぎても未達成のもの＝見送ったクエスト（罰はなし）
  const missedReservations = reservations
    .filter((r) => r.scheduled_date < today && !r.fulfilled_at)
    .map(withTitle)
    .reverse()

  const pinnedQuests = quests.filter((q) => q.is_pinned)
  const recentQuests = quests.filter((q) => q.attempt_count > 0).slice(0, 5)

  return {
    quests,
    pinnedQuests,
    recentQuests,
    todayReservations,
    upcomingReservations,
    missedReservations,
    loading,
    error,
    refresh,
    reserve,
    cancelReservation,
    togglePin,
  }
}
