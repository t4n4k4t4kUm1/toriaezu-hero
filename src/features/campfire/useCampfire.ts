// 焚き火（ほかのユーザーの表示）を管理する「フック」
//
//  ・オンラインの人：名簿（Presence）で共有する。
//    Presence は「今この部屋にいる人の名簿」のようなもの。部屋に入ると自分の名前が全員の名簿に載り、
//    タブを閉じると自動で消える。名簿の各行には「何のクエストに挑戦中か」も書いておける。
//    （デモモードでは、NPC の仲間が名簿に載る）
//  ・オフラインの人：最近アクセスした人を取り出して、寝ている姿で表示する。
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { backend } from '../../backend'
import type { CampfireConnection, PresencePayload, RecentCamper } from '../../backend/types'
import type { Profile } from '../../types/profile'
import type { SessionWithTitle } from '../../types/quest'

/** 焚き火に表示する人数の上限（自分を含む）。頭の上の文字が読めるのは5人まで */
const MAX_CAMPERS = 5
/** 「最近来た人」を読み込む人数 */
const RECENT_LIMIT = 15
/** 最終オンライン時刻を更新する間隔・オフラインの人を読み直す間隔 */
const REFRESH_MS = 60 * 1000

export type Camper = {
  id: string
  name: string
  isMe: boolean
  status: 'questing' | 'online' | 'offline'
  questTitle: string | null
  questStartedAt: string | null
  lastActiveAt: string | null
}

export function useCampfire(profile: Profile, active: SessionWithTitle | null) {
  const connRef = useRef<CampfireConnection | null>(null)
  const [status, setStatus] = useState<string>('CONNECTING')
  const [online, setOnline] = useState<Map<string, PresencePayload>>(new Map())
  const [recent, setRecent] = useState<RecentCamper[]>([])
  const subscribed = status === 'SUBSCRIBED'

  // 名簿に載せる自分の状態（挑戦中のクエストなど）
  const payload = useMemo<PresencePayload>(
    () => ({
      user_id: profile.id,
      name: profile.name,
      quest_title: active && !profile.hide_quest_title ? active.title : null,
      quest_started_at: active ? active.started_at : null,
    }),
    [profile.id, profile.name, profile.hide_quest_title, active],
  )
  const payloadRef = useRef(payload)
  useEffect(() => {
    payloadRef.current = payload
  }, [payload])

  // オフラインの人（最近来た人）を読み込む
  const refreshRecent = useCallback(async () => {
    try {
      setRecent(await backend.recentCampers(RECENT_LIMIT))
    } catch {
      // 読めなくても、焚き火はオンラインの人だけで表示できる
    }
  }, [])

  // 1) 焚き火に入る（ページを開いている間ずっと）
  useEffect(() => {
    const conn = backend.connectCampfire(profile.id, {
      onStatus: setStatus,
      onPresence: setOnline,
      onLeave: () => void refreshRecent(),
    })
    conn.track(payloadRef.current)
    connRef.current = conn
    return () => {
      connRef.current = null
      conn.close()
    }
  }, [profile.id, refreshRecent])

  // 2) 自分の状態が変わったら、名簿の自分の行を書き換える
  useEffect(() => {
    connRef.current?.track(payload)
  }, [subscribed, payload])

  // 3) 自分の最終オンライン時刻を更新＋オフラインの人を読み直す（1分ごと）
  useEffect(() => {
    const tick = () => {
      void backend.touch()
      void refreshRecent()
    }
    tick()
    const id = setInterval(tick, REFRESH_MS)
    return () => clearInterval(id)
  }, [profile.id, refreshRecent])

  // 4) 表示用にまとめる：自分 → 挑戦中 → オンライン → オフライン（最近の順）
  //    ※ フレンド機能ができたら「挑戦中のフレンド → 挑戦中のほかの人 → オンラインのフレンド
  //       → オンラインのほかの人 → オフラインのフレンド」の順にする
  const everyone = useMemo<Camper[]>(() => {
    const me: Camper = {
      id: profile.id,
      name: profile.name,
      isMe: true,
      status: active ? 'questing' : 'online',
      questTitle: active?.title ?? null,
      questStartedAt: active?.started_at ?? null,
      lastActiveAt: null,
    }
    const others: Camper[] = []
    for (const p of online.values()) {
      if (p.user_id === profile.id) continue
      others.push({
        id: p.user_id,
        name: p.name,
        isMe: false,
        status: p.quest_started_at ? 'questing' : 'online',
        questTitle: p.quest_title,
        questStartedAt: p.quest_started_at,
        lastActiveAt: null,
      })
    }
    const rank = { questing: 0, online: 1, offline: 2 }
    others.sort((a, b) => rank[a.status] - rank[b.status])
    for (const r of recent) {
      if (online.has(r.id)) continue
      others.push({
        id: r.id,
        name: r.name,
        isMe: false,
        status: 'offline',
        questTitle: null,
        questStartedAt: null,
        lastActiveAt: r.last_active_at,
      })
    }
    return [me, ...others]
  }, [profile.id, profile.name, active, online, recent])

  // 焚き火に座る5人
  const campers = everyone.slice(0, MAX_CAMPERS)
  // 自分以外でオンラインの人全員（「みんなの様子」の一覧用）
  const onlineOthers = everyone.filter((c) => !c.isMe && c.status !== 'offline')
  // 焚き火に入りきらなかった、挑戦中の人の数
  const shownIds = new Set(campers.map((c) => c.id))
  const hiddenQuestingCount = onlineOthers.filter(
    (c) => c.status === 'questing' && !shownIds.has(c.id),
  ).length

  return { campers, onlineOthers, hiddenQuestingCount, connected: subscribed, status }
}
