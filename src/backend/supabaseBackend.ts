// 本番の窓口：Supabase にデータを保存する
import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { BestiaryEntry, TodayStats, UserItem } from '../types/collection'
import type { Profile } from '../types/profile'
import type { ClaimResult, QuestSession, SessionWithTitle } from '../types/quest'
import type { Backend, CampfireConnection, PresencePayload } from './types'

type Row = QuestSession & { quests: { title: string } | null }

const toSession = ({ quests, ...session }: Row): SessionWithTitle => ({
  ...session,
  title: quests?.title ?? '',
})

/** Supabase のエラーを、画面に出せる普通のエラーにして投げる */
function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

async function myId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession()
  return data.session?.user.id ?? null
}

async function fetchProfile(userId: string): Promise<Profile | null> {
  const p = check(await supabase.from('profiles').select('*').eq('id', userId).maybeSingle<Profile>())
  return p ? { ...p, decor: p.decor ?? {} } : null
}

/**
 * 前の画面が使っていたチャンネルの片付けが終わるのを待つための約束（Promise）。
 * supabase.channel() は同じ名前のチャンネルがまだ残っていると、それを使い回してしまう。
 * 片付け途中のチャンネルを拾うと、すぐに閉じられて「つながったりつながらなかったり」になるので、
 * 片付けが終わってから新しく作る。
 */
let pendingRemoval: Promise<unknown> = Promise.resolve()

export const supabaseBackend: Backend = {
  kind: 'supabase',

  async fetchServerTime() {
    const { data, error } = await supabase.rpc('server_now')
    return error || typeof data !== 'string' ? null : data
  },

  async loadMe() {
    const id = await myId()
    return id ? fetchProfile(id) : null
  },

  async register(name) {
    let id = await myId()
    if (!id) {
      const res = await supabase.auth.signInAnonymously()
      if (res.error) throw res.error
      id = res.data.user?.id ?? null
    }
    if (!id) throw new Error('ログインに失敗しました')
    check(await supabase.from('profiles').insert({ id, name }))
    const profile = await fetchProfile(id)
    if (!profile) throw new Error('プロフィールの作成に失敗しました')
    return profile
  },

  async touch() {
    const id = await myId()
    if (id) await supabase.from('profiles').update({ last_active_at: new Date().toISOString() }).eq('id', id)
  },

  async setHideQuestTitle(hide) {
    const id = await myId()
    check(await supabase.from('profiles').update({ hide_quest_title: hide }).eq('id', id ?? ''))
  },

  async rename(name) {
    const id = await myId()
    check(await supabase.from('profiles').update({ name: name.trim() }).eq('id', id ?? ''))
  },

  async setDecor(slot, itemId) {
    const data = check(await supabase.rpc('set_decor', { p_slot: slot, p_item_id: itemId }))
    return (data ?? {}) as Record<string, string>
  },

  async listQuests() {
    return (
      check(
        await supabase
          .from('quests')
          .select('*')
          .order('last_attempted_at', { ascending: false, nullsFirst: false })
          .order('created_at', { ascending: false }),
      ) ?? []
    )
  },

  async listReservations(today) {
    return (
      check(
        await supabase
          .from('quest_reservations')
          .select('*')
          .or(`fulfilled_at.is.null,scheduled_date.eq.${today}`)
          .order('scheduled_date')
          .order('scheduled_time', { nullsFirst: false }),
      ) ?? []
    )
  },

  async reserve(input) {
    check(
      await supabase.rpc('reserve_quest', {
        p_title: input.title,
        p_date: input.date,
        p_time: input.time,
        p_trigger: input.trigger,
      }),
    )
  },

  async cancelReservation(id) {
    check(await supabase.from('quest_reservations').delete().eq('id', id))
  },

  async setPinned(questId, pinned) {
    check(await supabase.from('quests').update({ is_pinned: pinned }).eq('id', questId))
  },

  async setArchived(questId, archived) {
    const changes = archived ? { is_archived: true, is_pinned: false } : { is_archived: false }
    check(await supabase.from('quests').update(changes).eq('id', questId))
  },

  async getActiveSession() {
    const row = check(
      await supabase.from('quest_sessions').select('*, quests(title)').is('ended_at', null).maybeSingle<Row>(),
    )
    return row ? toSession(row) : null
  },

  async getUnclaimedSession() {
    const row = check(
      await supabase
        .from('quest_sessions')
        .select('*, quests(title)')
        .not('ended_at', 'is', null)
        .is('claimed_at', null)
        .order('ended_at')
        .limit(1)
        .maybeSingle<Row>(),
    )
    return row ? toSession(row) : null
  },

  async startQuest(title, today) {
    return check(await supabase.rpc('start_quest', { p_title: title, p_today: today })) as QuestSession
  },

  async endQuest(sessionId) {
    return check(await supabase.rpc('end_quest', { p_session_id: sessionId })) as QuestSession
  },

  async claimReward(sessionId, memo, declaredSec) {
    const r = check(
      await supabase.rpc('claim_reward', {
        p_session_id: sessionId,
        p_memo: memo,
        p_declared_sec: declaredSec,
      }),
    ) as ClaimResult
    return {
      ...r,
      items: r.items ?? [],
      reservation_bonus: r.reservation_bonus ?? false,
      memo_bonus_xp: r.memo_bonus_xp ?? 0,
      decor: r.decor ?? {},
    }
  },

  async listJournal(sinceIso) {
    const rows = (check(
      await supabase
        .from('quest_sessions')
        .select('*, quests(title)')
        .not('claimed_at', 'is', null)
        .gte('started_at', sinceIso)
        .order('started_at', { ascending: false })
        .limit(300),
    ) ?? []) as Row[]
    return rows.map(toSession)
  },

  async listMyItems() {
    return (check(await supabase.from('user_items').select('item_id, count, first_got_at')) ?? []) as UserItem[]
  },

  async bestiary() {
    // 1分以上戦って報酬を受け取った挑戦を、モンスターごとに数える（自分の行しか読めない）
    const rows = (check(
      await supabase
        .from('quest_sessions')
        .select('monster_no')
        .not('claimed_at', 'is', null)
        .gt('earned_xp', 0),
    ) ?? []) as { monster_no: number | null }[]
    const counts = new Map<number, number>()
    for (const r of rows) if (r.monster_no) counts.set(r.monster_no, (counts.get(r.monster_no) ?? 0) + 1)
    return [...counts].map(([monster_no, count]): BestiaryEntry => ({ monster_no, count }))
  },

  async todayStats(dayStartIso) {
    const rows = (check(
      await supabase
        .from('quest_sessions')
        .select('declared_duration_sec')
        .gte('started_at', dayStartIso)
        .not('claimed_at', 'is', null)
        .gt('earned_xp', 0),
    ) ?? []) as { declared_duration_sec: number | null }[]
    const stats: TodayStats = { sec: 0, count: rows.length }
    for (const r of rows) stats.sec += r.declared_duration_sec ?? 0
    return stats
  },

  async recentCampers(limit) {
    const { data } = await supabase.rpc('get_recent_campers', { p_limit: limit })
    return (data ?? []) as { id: string; name: string; last_active_at: string }[]
  },

  connectCampfire(myUserId, handlers): CampfireConnection {
    let cancelled = false
    let channel: RealtimeChannel | null = null
    let latest: PresencePayload | null = null
    let subscribed = false

    ;(async () => {
      await pendingRemoval // 前のチャンネルの片付けを待つ
      await supabase.realtime.setAuth() // private チャンネルなので、ログイン情報を渡す
      if (cancelled) return

      channel = supabase.channel('campfire', {
        config: { private: true, presence: { key: myUserId } },
      })
      // 名簿が変わるたびに、オンラインの人の一覧を作り直す
      channel.on('presence', { event: 'sync' }, () => {
        const state = channel!.presenceState<PresencePayload>()
        const map = new Map<string, PresencePayload>()
        for (const [key, entries] of Object.entries(state)) {
          // 同じ人が複数のタブで開いていたら、挑戦中の情報があるものを優先する
          const best = entries.find((e) => e.quest_started_at) ?? entries[0]
          if (best) map.set(key, best)
        }
        handlers.onPresence(map)
      })
      channel.on('presence', { event: 'leave' }, () => handlers.onLeave())
      channel.subscribe((s) => {
        handlers.onStatus(s)
        subscribed = s === 'SUBSCRIBED'
        // つながった（つながり直した）ら、自分の状態を名簿に載せる
        if (subscribed && latest) void channel!.track(latest)
      })
    })()

    return {
      track(p) {
        latest = p
        if (subscribed) void channel?.track(p)
      },
      close() {
        cancelled = true
        if (channel) pendingRemoval = supabase.removeChannel(channel)
      },
    }
  },
}
