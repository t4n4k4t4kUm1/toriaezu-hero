// クエスト挑戦中（タイマー）と、帰還後の報酬受け取りを管理する「フック」
import { useCallback, useEffect, useRef, useState } from 'react'
import { backend } from '../../backend'
import { MAX_SESSION_SEC } from '../../config/quest'
import { todayLocal } from '../../lib/date'
import { syncServerClock } from '../../lib/serverClock'
import { useNow } from '../../lib/time'
import type { ClaimResult, SessionWithTitle } from '../../types/quest'

const message = (e: unknown) => (e instanceof Error ? e.message : String(e))

/** onChange：挑戦・帰還・受け取りでデータが変わったときに呼ばれる（一覧の読み直し用）。useCallback で作った関数を渡すこと */
export function useQuestSession(onChange?: () => void) {
  const [active, setActive] = useState<SessionWithTitle | null>(null) // 挑戦中
  const [unclaimed, setUnclaimed] = useState<SessionWithTitle | null>(null) // 報酬の受け取り待ち
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const endingRef = useRef(false) // 帰還処理の二重実行を防ぐ印
  const now = useNow()

  // 起動時：挑戦中のクエストと、受け取っていない報酬を探す
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [, act, unc] = await Promise.all([
          syncServerClock(), // 時計のずれも同時に測る
          backend.getActiveSession(),
          backend.getUnclaimedSession(),
        ])
        if (cancelled) return
        setActive(act)
        setUnclaimed(unc)
      } catch (e) {
        if (!cancelled) setError(message(e))
      }
      if (!cancelled) setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const elapsedSec = active
    ? Math.min(MAX_SESSION_SEC, Math.max(0, Math.floor((now - Date.parse(active.started_at)) / 1000)))
    : 0

  // クエストに挑戦
  const start = useCallback(
    async (title: string) => {
      setError(null)
      try {
        // 挑戦の開始と同時に、時計のずれも測り直す（スマホのスリープ明けなどに備えて）
        const [, s] = await Promise.all([syncServerClock(), backend.startQuest(title, todayLocal())])
        setActive({ ...s, title: title.trim() })
      } catch (e) {
        setError(message(e))
        return false
      }
      onChange?.()
      return true
    },
    [onChange],
  )

  // 帰還（手動でも自動でもここを通る）→ 報酬の受け取り待ちにする
  const end = useCallback(async () => {
    if (!active || endingRef.current) return
    endingRef.current = true
    try {
      const s = await backend.endQuest(active.id)
      setUnclaimed({ ...s, title: active.title })
      setActive(null)
      onChange?.()
    } catch (e) {
      setError(message(e))
    }
    endingRef.current = false
  }, [active, onChange])

  // 2時間に達したら自動で帰還する
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    if (active && elapsedSec >= MAX_SESSION_SEC) void end()
  }, [active, elapsedSec, end])

  // 報酬を受け取る（宝箱を開ける）。結果を返す
  const claim = useCallback(
    async (memo: string | null, declaredSec: number | null): Promise<ClaimResult | null> => {
      if (!unclaimed) return null
      try {
        const r = await backend.claimReward(unclaimed.id, memo, declaredSec)
        onChange?.()
        return r
      } catch (e) {
        setError(message(e))
        return null
      }
    },
    [unclaimed, onChange],
  )

  // 結果画面を閉じたら、ほかに受け取り待ちがないか確認する
  const closeReward = useCallback(async () => {
    setUnclaimed(null)
    try {
      setUnclaimed(await backend.getUnclaimedSession())
    } catch (e) {
      setError(message(e))
    }
  }, [])

  // デモ用：時間を早送りする
  const advance = backend.debugAdvance
    ? async (sec: number) => {
        backend.debugAdvance!(sec)
        await syncServerClock()
      }
    : null

  return { active, elapsedSec, unclaimed, loading, error, start, end, claim, closeReward, advance }
}
