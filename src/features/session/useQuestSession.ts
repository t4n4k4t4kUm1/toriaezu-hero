// クエスト挑戦中（タイマー）と、帰還後の報酬受け取りを管理する「フック」
//
// v0.4：経過時間の計算（毎秒の更新）は、挑戦中の画面の中だけで行うようにした。
// 以前はここで毎秒「今の時刻」を更新していたので、ホーム全体が毎秒描き直されていた。
// 2時間での自動帰還は、毎秒の見張りではなく「その時刻に1回だけ鳴る目覚まし」（setTimeout）で行う。
import { useCallback, useEffect, useRef, useState } from 'react'
import { backend } from '../../backend'
import { MAX_SESSION_SEC } from '../../config/quest'
import { todayLocal } from '../../lib/date'
import { friendlyError } from '../../lib/errors'
import { serverNow, syncServerClock } from '../../lib/serverClock'
import type { ClaimResult, SessionWithTitle } from '../../types/quest'

/** onChange：挑戦・帰還・受け取りでデータが変わったときに呼ばれる（一覧の読み直し用）。useCallback で作った関数を渡すこと */
export function useQuestSession(onChange?: () => void, onError?: (message: string) => void) {
  const [active, setActive] = useState<SessionWithTitle | null>(null) // 挑戦中
  const [unclaimed, setUnclaimed] = useState<SessionWithTitle | null>(null) // 報酬の受け取り待ち
  const [loading, setLoading] = useState(true)
  const endingRef = useRef(false) // 帰還処理の二重実行を防ぐ印

  const report = useCallback((e: unknown) => onError?.(friendlyError(e)), [onError])

  // 挑戦中のクエストと、受け取っていない報酬を読み直す（起動時・画面に戻ってきたとき）
  const refresh = useCallback(async () => {
    try {
      const [, act, unc] = await Promise.all([
        syncServerClock(), // 時計のずれも同時に測る
        backend.getActiveSession(),
        backend.getUnclaimedSession(),
      ])
      setActive(act)
      setUnclaimed(unc)
    } catch (e) {
      report(e)
    }
    setLoading(false)
  }, [report])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    void refresh()
  }, [refresh])

  // クエストに挑戦
  const start = useCallback(
    async (title: string) => {
      try {
        // 挑戦の開始と同時に、時計のずれも測り直す（スマホのスリープ明けなどに備えて）
        const [, s] = await Promise.all([syncServerClock(), backend.startQuest(title, todayLocal())])
        setActive({ ...s, title: title.trim() })
      } catch (e) {
        report(e)
        return false
      }
      onChange?.()
      return true
    },
    [onChange, report],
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
      report(e)
    }
    endingRef.current = false
  }, [active, onChange, report])

  // 2時間たったら自動で帰還する（その時刻に1回だけ動く目覚ましをかけておく）
  useEffect(() => {
    if (!active) return
    const ms = Date.parse(active.started_at) + MAX_SESSION_SEC * 1000 - serverNow()
    const id = setTimeout(() => void end(), Math.max(0, ms))
    return () => clearTimeout(id)
  }, [active, end])

  // 報酬を受け取る（宝箱を開ける）。結果を返す
  const claim = useCallback(
    async (memo: string | null, declaredSec: number | null): Promise<ClaimResult | null> => {
      if (!unclaimed) return null
      try {
        const r = await backend.claimReward(unclaimed.id, memo, declaredSec)
        onChange?.()
        return r
      } catch (e) {
        report(e)
        return null
      }
    },
    [unclaimed, onChange, report],
  )

  // 結果画面を閉じたら、ほかに受け取り待ちがないか確認する
  const closeReward = useCallback(async () => {
    setUnclaimed(null)
    try {
      setUnclaimed(await backend.getUnclaimedSession())
    } catch (e) {
      report(e)
    }
  }, [report])

  // デモ用：時間を早送りする（開始時刻を前にずらして、読み直す）
  const advance = backend.debugAdvance
    ? async (sec: number) => {
        backend.debugAdvance!(sec)
        setActive(await backend.getActiveSession())
      }
    : null

  return { active, unclaimed, loading, start, end, claim, closeReward, refresh, advance }
}
