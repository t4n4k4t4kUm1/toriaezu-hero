import type { DroppedItem } from './collection'

// クエストまわりのデータの形

/** クエストの種類（クエスト一覧に出るもの） */
export type Quest = {
  id: string
  user_id: string
  title: string
  is_pinned: boolean
  is_archived: boolean // 一覧から「しまった」か（記録は残る）
  total_duration_sec: number
  attempt_count: number
  last_attempted_at: string | null
  created_at: string
}

/** クエストの予約 */
export type QuestReservation = {
  id: string
  user_id: string
  quest_id: string
  scheduled_date: string // 'YYYY-MM-DD'
  scheduled_time: string | null // 'HH:MM:SS'
  trigger_text: string | null
  fulfilled_at: string | null
  fulfilled_session_id: string | null
  created_at: string
}

/** 予約にクエスト名をくっつけたもの */
export type ReservationWithTitle = QuestReservation & { title: string }

/** 1回ごとの挑戦の記録 */
export type QuestSession = {
  id: string
  user_id: string
  quest_id: string
  reservation_id: string | null
  monster_no: number | null // 出てきたモンスターの番号（1〜）
  started_at: string
  ended_at: string | null
  recorded_duration_sec: number | null
  declared_duration_sec: number | null
  is_auto_returned: boolean
  memo_log: string | null
  reward_rarity: string | null // 宝箱のランク（wood / silver / gold / none）
  earned_xp: number | null
  claimed_at: string | null
}

export type SessionWithTitle = QuestSession & { title: string }

/** 予約フォームで入力する内容 */
export type ReserveInput = {
  title: string
  date: string // 'YYYY-MM-DD'
  time: string | null // 'HH:MM'
  trigger: string | null
}

/** 報酬を受け取ったときの結果（DB の claim_reward 関数が返すもの） */
export type ClaimResult = {
  earned_xp: number
  chest: 'none' | 'wood' | 'silver' | 'gold'
  /** 自動帰還で、記録より短く正直に申告したか */
  honest: boolean
  declared_sec: number
  /** 受け取ったあとの XP の合計 */
  xp: number
  /** 宝箱から出たアイテム（1分未満なら空） */
  items: DroppedItem[]
  /** 予約を達成した挑戦だったか（おまけの宝が1個つく） */
  reservation_bonus: boolean
  /** 1行日誌を書いたときのおまけ XP（書かなければ 0） */
  memo_bonus_xp: number
  /** 受け取ったあとのホームの飾り（空いていた場所には自動で飾られる） */
  decor: Record<string, string>
}
