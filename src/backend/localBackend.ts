// デモモードの窓口：データをこのブラウザの中（localStorage）だけに保存する
//
// ・Supabase の設定がないとき、または URL に ?demo=1 を付けたときに使う
// ・DB の関数（start_quest / end_quest / claim_reward など）と同じルールを、ここで TypeScript で再現している
//   → ルールを変えるときは supabase/migrations の SQL と、ここの両方をそろえる
// ・焚き火の仲間は NPC（コンピューターが動かす仲間）。時刻に合わせて挑戦したり休んだりする
import { MONSTER_COUNT } from '../config/assets'
import { ITEM_BY_ID, itemLevel } from '../config/items'
import { MAX_SESSION_SEC } from '../config/quest'
import {
  CHEST_ROLLS,
  CHEST_XP,
  MEMO_BONUS_XP,
  MEMO_MAX,
  RESERVATION_BONUS_ROLL,
  chestRankFromSec,
  pickItem,
  pickRarity,
} from '../config/rewards'
import type { DroppedItem, UserItem } from '../types/collection'
import type { Profile } from '../types/profile'
import type { ClaimResult, Quest, QuestReservation, QuestSession, SessionWithTitle } from '../types/quest'
import type { Backend, PresencePayload, RecentCamper } from './types'

const KEY = 'toriaezu-hero:demo-data'

type Data = {
  profile: Profile | null
  quests: Quest[]
  reservations: QuestReservation[]
  sessions: QuestSession[]
  items: Record<string, UserItem>
}

const empty = (): Data => ({ profile: null, quests: [], reservations: [], sessions: [], items: {} })

function load(): Data {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return empty()
    const d = { ...empty(), ...(JSON.parse(raw) as Partial<Data>) }
    // 古いデモデータ（v0.3）には is_archived がないので、補う
    d.quests = d.quests.map((q) => ({ ...q, is_archived: q.is_archived ?? false }))
    if (d.profile) d.profile = { ...d.profile, decor: d.profile.decor ?? {} }
    return d
  } catch {
    return empty()
  }
}

let data = load()

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    // 保存できなくても、開いている間は動く
  }
}

const nowIso = () => new Date().toISOString()
const uid = () => crypto.randomUUID()
/** 通信しているように、少しだけ待つ（画面の「読み込み中」の確認にもなる） */
const tick = () => new Promise((r) => setTimeout(r, 60))

function withTitle(s: QuestSession): SessionWithTitle {
  return { ...s, title: data.quests.find((q) => q.id === s.quest_id)?.title ?? '' }
}

/** 名前からクエストを探し、なければ作る。しまってあったクエストは、使ったら一覧に戻す */
function ensureQuest(title: string): Quest {
  let q = data.quests.find((x) => x.title === title)
  if (!q) {
    q = {
      id: uid(),
      user_id: data.profile!.id,
      title,
      is_pinned: false,
      is_archived: false,
      total_duration_sec: 0,
      attempt_count: 0,
      last_attempted_at: null,
      created_at: nowIso(),
    }
    data.quests.push(q)
  }
  q.is_archived = false
  return q
}

function validTitle(t: string): string {
  const title = t.trim()
  if (!title || title.length > 50) throw new Error('クエスト名は1〜50文字で入力してください')
  return title
}

function validName(n: string): string {
  const name = n.trim()
  if (!name || name.length > 20) throw new Error('名前は1〜20文字で入力してください')
  return name
}

/** アイテムを1個もらう */
function giveItem(itemId: string): DroppedItem {
  const before = data.items[itemId]?.count ?? 0
  const count = before + 1
  data.items[itemId] = { item_id: itemId, count, first_got_at: data.items[itemId]?.first_got_at ?? nowIso() }
  return { item_id: itemId, count, is_new: before === 0, leveled_up: itemLevel(count) > itemLevel(before) }
}

// ---- 焚き火の NPC ----
// 時刻から状態を決めるので、ページを開き直しても同じように見える
type Npc = { id: string; name: string; quest: string; cycleMin: number; questMin: number; offset: number }
const NPCS: Npc[] = [
  { id: 'npc-warrior', name: 'ねむい戦士', quest: '洗濯物をたたむ', cycleMin: 40, questMin: 28, offset: 3 },
  { id: 'npc-mage', name: 'みならい魔法使い', quest: '英単語を10個', cycleMin: 30, questMin: 12, offset: 17 },
  { id: 'npc-bard', name: 'さすらい吟遊詩人', quest: 'ギターの練習', cycleMin: 55, questMin: 20, offset: 41 },
]

function npcPresence(): Map<string, PresencePayload> {
  const map = new Map<string, PresencePayload>()
  const nowMin = Date.now() / 60000
  for (const n of NPCS) {
    const inCycle = (nowMin + n.offset) % n.cycleMin
    const questing = inCycle < n.questMin
    map.set(n.id, {
      user_id: n.id,
      name: n.name,
      quest_title: questing ? n.quest : null,
      quest_started_at: questing ? new Date(Date.now() - inCycle * 60000).toISOString() : null,
    })
  }
  return map
}

export const localBackend: Backend = {
  kind: 'local',

  async fetchServerTime() {
    return nowIso()
  },

  async loadMe() {
    await tick()
    return data.profile
  },

  async register(name) {
    await tick()
    const valid = validName(name) // 先に確かめる（だめな名前で、今のデータを消さないように）
    data = empty()
    data.profile = {
      id: uid(),
      name: valid,
      avatar_type: 'hero',
      xp: 0,
      hide_quest_title: false,
      decor: {},
      created_at: nowIso(),
      last_active_at: nowIso(),
    }
    save()
    return data.profile
  },

  async touch() {
    if (data.profile) {
      data.profile.last_active_at = nowIso()
      save()
    }
  },

  async setHideQuestTitle(hide) {
    if (data.profile) data.profile.hide_quest_title = hide
    save()
  },

  async rename(name) {
    await tick()
    if (data.profile) data.profile.name = validName(name)
    save()
  },

  async setDecor(slot, itemId) {
    const decor = { ...(data.profile?.decor ?? {}) }
    if (itemId === null) delete decor[slot]
    else {
      const def = ITEM_BY_ID.get(itemId)
      if (!def || def.slot !== slot || !data.items[itemId]) throw new Error('そのアイテムはここに飾れません')
      decor[slot] = itemId
    }
    if (data.profile) data.profile.decor = decor
    save()
    return decor
  },

  async listQuests() {
    await tick()
    return [...data.quests].sort(
      (a, b) =>
        (b.last_attempted_at ?? '').localeCompare(a.last_attempted_at ?? '') ||
        b.created_at.localeCompare(a.created_at),
    )
  },

  async listReservations(today) {
    return data.reservations
      .filter((r) => !r.fulfilled_at || r.scheduled_date === today)
      .sort(
        (a, b) =>
          a.scheduled_date.localeCompare(b.scheduled_date) ||
          (a.scheduled_time ?? '99').localeCompare(b.scheduled_time ?? '99'),
      )
  },

  async reserve(input) {
    await tick()
    const q = ensureQuest(validTitle(input.title))
    const trigger = input.trigger?.trim() || null
    if (trigger && trigger.length > 30) throw new Error('合図は30文字までです')
    data.reservations.push({
      id: uid(),
      user_id: data.profile!.id,
      quest_id: q.id,
      scheduled_date: input.date,
      scheduled_time: input.time ? `${input.time}:00` : null,
      trigger_text: trigger,
      fulfilled_at: null,
      fulfilled_session_id: null,
      created_at: nowIso(),
    })
    save()
  },

  async cancelReservation(id) {
    data.reservations = data.reservations.filter((r) => r.id !== id || r.fulfilled_at)
    save()
  },

  async setPinned(questId, pinned) {
    const q = data.quests.find((x) => x.id === questId)
    if (q) q.is_pinned = pinned
    save()
  },

  async setArchived(questId, archived) {
    const q = data.quests.find((x) => x.id === questId)
    if (q) {
      q.is_archived = archived
      if (archived) q.is_pinned = false // しまったクエストはピン留めも外す
    }
    save()
  },

  async getActiveSession() {
    const s = data.sessions.find((x) => !x.ended_at)
    return s ? withTitle(s) : null
  },

  async getUnclaimedSession() {
    const s = data.sessions
      .filter((x) => x.ended_at && !x.claimed_at)
      .sort((a, b) => a.ended_at!.localeCompare(b.ended_at!))[0]
    return s ? withTitle(s) : null
  },

  async startQuest(title, today) {
    await tick()
    const t = validTitle(title)
    if (data.sessions.some((s) => !s.ended_at)) throw new Error('すでにクエストに挑戦中です')
    const q = ensureQuest(t)
    const res = data.reservations.find(
      (r) => r.quest_id === q.id && r.scheduled_date === today && !r.fulfilled_at,
    )
    const s: QuestSession = {
      id: uid(),
      user_id: data.profile!.id,
      quest_id: q.id,
      reservation_id: res?.id ?? null,
      monster_no: 1 + Math.floor(Math.random() * MONSTER_COUNT),
      started_at: nowIso(),
      ended_at: null,
      recorded_duration_sec: null,
      declared_duration_sec: null,
      is_auto_returned: false,
      memo_log: null,
      reward_rarity: null,
      earned_xp: null,
      claimed_at: null,
    }
    data.sessions.push(s)
    q.attempt_count += 1
    q.last_attempted_at = s.started_at
    save()
    return s
  },

  async endQuest(sessionId) {
    await tick()
    const s = data.sessions.find((x) => x.id === sessionId && !x.ended_at)
    if (!s) throw new Error('挑戦中のクエストが見つかりません')
    const now = Date.now()
    const limit = Date.parse(s.started_at) + MAX_SESSION_SEC * 1000
    const end = Math.min(now, limit)
    s.ended_at = new Date(end).toISOString()
    s.is_auto_returned = now >= limit
    s.recorded_duration_sec = Math.floor((end - Date.parse(s.started_at)) / 1000)
    if (s.reservation_id && s.recorded_duration_sec >= 60) {
      const r = data.reservations.find((x) => x.id === s.reservation_id && !x.fulfilled_at)
      if (r) {
        r.fulfilled_at = s.ended_at
        r.fulfilled_session_id = s.id
      }
    }
    save()
    return s
  },

  async claimReward(sessionId, memo, declaredSec): Promise<ClaimResult> {
    await tick()
    const s = data.sessions.find((x) => x.id === sessionId && x.ended_at && !x.claimed_at)
    if (!s) throw new Error('受け取れる報酬が見つかりません')
    const p = data.profile!
    let sec = s.recorded_duration_sec ?? 0
    const m = memo?.trim() || null
    if (m && m.length > MEMO_MAX) throw new Error(`1行日誌は${MEMO_MAX}文字までです`)

    // 1分未満：報酬なしで閉じる
    if (sec < 60) {
      Object.assign(s, { declared_duration_sec: sec, memo_log: m, reward_rarity: 'none', earned_xp: 0, claimed_at: nowIso() })
      save()
      return {
        earned_xp: 0, chest: 'none', honest: false, declared_sec: sec, xp: p.xp, items: [],
        reservation_bonus: false, memo_bonus_xp: 0, decor: p.decor,
      }
    }

    // 自動帰還のときだけ、自己申告で作業時間を短くできる（1分〜記録時間の範囲）
    let honest = false
    if (s.is_auto_returned && declaredSec !== null) {
      sec = Math.max(60, Math.min(declaredSec, sec))
      honest = sec < (s.recorded_duration_sec ?? 0)
    }
    const chest = chestRankFromSec(sec)
    const memoBonus = m ? MEMO_BONUS_XP : 0
    const xp = CHEST_XP[chest] + memoBonus
    const reservationBonus = s.reservation_id !== null

    const rolls = [...CHEST_ROLLS[chest], ...(reservationBonus ? [RESERVATION_BONUS_ROLL] : [])]
    const items = rolls.map((w) => giveItem(pickItem(pickRarity(w, Math.random()), Math.random()).id))
    // 空いている飾り場所には、出たアイテムを自動で飾る（帰ったらすぐキャンプに見える）
    const decor = { ...p.decor }
    for (const d of items) {
      const def = ITEM_BY_ID.get(d.item_id)
      if (def && !decor[def.slot]) decor[def.slot] = d.item_id
    }
    p.decor = decor

    Object.assign(s, { declared_duration_sec: sec, memo_log: m, reward_rarity: chest, earned_xp: xp, claimed_at: nowIso() })
    const q = data.quests.find((x) => x.id === s.quest_id)
    if (q) q.total_duration_sec += sec
    p.xp += xp
    p.last_active_at = nowIso()
    save()
    return {
      earned_xp: xp, chest, honest, declared_sec: sec, xp: p.xp, items,
      reservation_bonus: reservationBonus, memo_bonus_xp: memoBonus, decor,
    }
  },

  async listJournal(sinceIso) {
    return data.sessions
      .filter((s) => s.claimed_at && s.started_at >= sinceIso)
      .sort((a, b) => b.started_at.localeCompare(a.started_at))
      .map(withTitle)
  },

  async listMyItems() {
    return Object.values(data.items)
  },

  async bestiary() {
    const counts = new Map<number, number>()
    for (const s of data.sessions)
      if (s.claimed_at && (s.earned_xp ?? 0) > 0 && s.monster_no)
        counts.set(s.monster_no, (counts.get(s.monster_no) ?? 0) + 1)
    return [...counts].map(([monster_no, count]) => ({ monster_no, count }))
  },

  async todayStats(dayStartIso) {
    const list = data.sessions.filter(
      (s) => s.claimed_at && (s.earned_xp ?? 0) > 0 && s.started_at >= dayStartIso,
    )
    return { sec: list.reduce((a, s) => a + (s.declared_duration_sec ?? 0), 0), count: list.length }
  },

  async recentCampers(): Promise<RecentCamper[]> {
    return [{ id: 'npc-traveler', name: 'たび人', last_active_at: new Date(Date.now() - 3 * 3600_000).toISOString() }]
  },

  connectCampfire(_myId, handlers) {
    handlers.onStatus('SUBSCRIBED')
    const push = () => handlers.onPresence(npcPresence())
    push()
    const id = setInterval(push, 20_000)
    return { track: () => {}, close: () => clearInterval(id) }
  },

  debugAdvance(sec) {
    // 早送り＝挑戦中のクエストの開始時刻を前にずらす（2時間を超えない範囲で）。
    // v0.3 では「デモ全体の時計」を進めていたため、早送りのずれがほかの記録にまで残っていた。
    const s = data.sessions.find((x) => !x.ended_at)
    if (!s) return
    const started = Date.parse(s.started_at)
    const earliest = Date.now() - MAX_SESSION_SEC * 1000
    s.started_at = new Date(Math.max(earliest, started - sec * 1000)).toISOString()
    save()
  },
}

/** デモのデータを全部消して、最初からやり直す */
export function resetDemoData() {
  data = empty()
  save()
}

/** テスト用：保存されているデータを読み直す */
export function reloadDemoData() {
  data = load()
}
