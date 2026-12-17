// クエストの種類と予約をまとめて管理する「フック」
import { useCallback, useEffect, useState } from 'react'
import { backend } from '../../backend'
import { todayLocal } from '../../lib/date'
import { friendlyError } from '../../lib/errors'
import type { Quest, QuestReservation, ReservationWithTitle, ReserveInput } from '../../types/quest'

/** 入力のときに出す「最近のクエスト」の数 */
const RECENT_COUNT = 5

/** onError：失敗したときに、画面に出す文を受け取る（トーストで出す） */
export function useQuests(onError?: (message: string) => void) {
  const [quests, setQuests] = useState<Quest[]>([])
  const [reservations, setReservations] = useState<QuestReservation[]>([])
  const [loading, setLoading] = useState(true)

  const report = useCallback((e: unknown) => onError?.(friendlyError(e)), [onError])

  // 読み直す（挑戦・帰還・予約のあと、画面に戻ってきたときにも呼ぶ）
  const refresh = useCallback(async () => {
    try {
      const [q, r] = await Promise.all([backend.listQuests(), backend.listReservations(todayLocal())])
      setQuests(q)
      setReservations(r)
    } catch (e) {
      report(e)
    }
    setLoading(false)
  }, [report])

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
        report(e)
        return false
      }
      await refresh()
      return true
    },
    [refresh, report],
  )

  const cancelReservation = useCallback(
    async (id: string) => {
      try {
        await backend.cancelReservation(id)
        setReservations((prev) => prev.filter((r) => r.id !== id))
        return true
      } catch (e) {
        report(e)
        return false
      }
    },
    [report],
  )

  const togglePin = useCallback(
    async (quest: Quest) => {
      try {
        await backend.setPinned(quest.id, !quest.is_pinned)
        setQuests((prev) => prev.map((q) => (q.id === quest.id ? { ...q, is_pinned: !q.is_pinned } : q)))
      } catch (e) {
        report(e)
      }
    },
    [report],
  )

  /** 一覧から「しまう」（archived=false で戻す）。記録は消えない */
  const setArchived = useCallback(
    async (quest: Quest, archived: boolean) => {
      try {
        await backend.setArchived(quest.id, archived)
        setQuests((prev) =>
          prev.map((q) =>
            q.id === quest.id ? { ...q, is_archived: archived, is_pinned: archived ? false : q.is_pinned } : q,
          ),
        )
        return true
      } catch (e) {
        report(e)
        return false
      }
    },
    [report],
  )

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

  const visible = quests.filter((q) => !q.is_archived)
  const archivedQuests = quests.filter((q) => q.is_archived)
  const pinnedQuests = visible.filter((q) => q.is_pinned)
  // 「最近」にはピン留めしたものを入れない（同じボタンが2回並ばないように）
  const recentQuests = visible.filter((q) => q.attempt_count > 0 && !q.is_pinned).slice(0, RECENT_COUNT)

  return {
    quests: visible,
    archivedQuests,
    pinnedQuests,
    recentQuests,
    todayReservations,
    upcomingReservations,
    missedReservations,
    loading,
    refresh,
    reserve,
    cancelReservation,
    togglePin,
    setArchived,
  }
}
