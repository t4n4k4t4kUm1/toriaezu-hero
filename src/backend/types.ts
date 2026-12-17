// データの出し入れの「窓口」の約束ごと。
//
// アプリの画面やフックは、Supabase を直接さわらずに、この窓口（Backend）を通してデータを読み書きする。
// 窓口の中身は2種類ある：
//   ・supabaseBackend … 本番。データは Supabase（クラウドのDB）に保存し、みんなと焚き火を囲める
//   ・localBackend    … デモモード。データはこのブラウザの中（localStorage）だけに保存する
// 画面側から見ると同じ窓口なので、どちらを使っているかを気にせずに作れる。
import type { BestiaryEntry, TodayStats, UserItem } from '../types/collection'
import type { Profile } from '../types/profile'
import type {
  ClaimResult,
  Quest,
  QuestReservation,
  QuestSession,
  ReserveInput,
  SessionWithTitle,
} from '../types/quest'

/** 焚き火の名簿に載せる自分の状態 */
export type PresencePayload = {
  user_id: string
  name: string
  quest_title: string | null // 隠す設定なら null
  quest_started_at: string | null // 挑戦中でなければ null
}

/** オフラインの人（最近来た人） */
export type RecentCamper = { id: string; name: string; last_active_at: string }

/** 焚き火への接続（名簿の購読） */
export type CampfireConnection = {
  /** 自分の状態を名簿に載せる（載せ直す） */
  track: (p: PresencePayload) => void
  close: () => void
}

export type CampfireHandlers = {
  onStatus: (status: string) => void
  /** 名簿が変わった（user_id → 状態） */
  onPresence: (online: Map<string, PresencePayload>) => void
  /** 誰かが抜けた */
  onLeave: () => void
}

export interface Backend {
  kind: 'supabase' | 'local'

  // ---- 時計 ----
  /** サーバーの今の時刻（ISO文字列）。取れなければ null */
  fetchServerTime(): Promise<string | null>

  // ---- ログイン・プロフィール ----
  /** 前回のログインがあれば、そのプロフィールを返す */
  loadMe(): Promise<Profile | null>
  /** 名前を決めて冒険を始める */
  register(name: string): Promise<Profile>
  /** 最終オンライン時刻を更新する */
  touch(): Promise<void>
  setHideQuestTitle(hide: boolean): Promise<void>
  /** 名前を変える */
  rename(name: string): Promise<void>
  /** ホームの飾り場所にアイテムを置く（null で外す） */
  setDecor(slot: string, itemId: string | null): Promise<Record<string, string>>

  // ---- クエスト・予約 ----
  listQuests(): Promise<Quest[]>
  /** 未達成の予約すべて＋今日の達成済み予約 */
  listReservations(today: string): Promise<QuestReservation[]>
  reserve(input: ReserveInput): Promise<void>
  cancelReservation(id: string): Promise<void>
  setPinned(questId: string, pinned: boolean): Promise<void>
  /** クエストを一覧から「しまう」（false で戻す）。挑戦の記録は消えない */
  setArchived(questId: string, archived: boolean): Promise<void>

  // ---- 挑戦 ----
  getActiveSession(): Promise<SessionWithTitle | null>
  /** 帰還したのに報酬を受け取っていない挑戦（古い順に1つ） */
  getUnclaimedSession(): Promise<SessionWithTitle | null>
  startQuest(title: string, today: string): Promise<QuestSession>
  endQuest(sessionId: string): Promise<QuestSession>
  claimReward(sessionId: string, memo: string | null, declaredSec: number | null): Promise<ClaimResult>

  // ---- 冒険日誌 ----
  /** その時刻以降に始めて、報酬を受け取った挑戦（新しい順） */
  listJournal(sinceIso: string): Promise<SessionWithTitle[]>

  // ---- 集めたもの ----
  listMyItems(): Promise<UserItem[]>
  bestiary(): Promise<BestiaryEntry[]>
  /** 今日（端末の日付）の冒険のまとめ */
  todayStats(dayStartIso: string): Promise<TodayStats>

  // ---- 焚き火 ----
  recentCampers(limit: number): Promise<RecentCamper[]>
  connectCampfire(myId: string, handlers: CampfireHandlers): CampfireConnection

  // ---- デモモードだけ ----
  /** 挑戦中のクエストの開始時刻を、その秒数だけ前にずらす（＝早送り。発表のデモ用） */
  debugAdvance?(sec: number): void
}
