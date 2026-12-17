// 報酬まわりの決まりごと
// 実際の計算は、本番では DB の claim_reward 関数、デモモードでは lib/localBackend で行う。
// 数値を変えるときは、この表と DB の関数の両方をそろえること。
import { ITEMS, type ItemDef, type Rarity } from './items'
import { FIRST_STRIKE_SEC } from './quest'

export type ChestRank = 'none' | 'wood' | 'silver' | 'gold'

export const CHEST_LABEL: Record<ChestRank, string> = {
  none: 'なし',
  wood: '木の宝箱',
  silver: '銀の宝箱',
  gold: '金の宝箱',
}

/** 宝箱が1段上がる時間（秒） */
export const SILVER_SEC = 30 * 60
export const GOLD_SEC = 60 * 60

/** 作業時間（秒）から宝箱のランクを決める */
export function chestRankFromSec(sec: number): ChestRank {
  if (sec < FIRST_STRIKE_SEC) return 'none'
  if (sec < SILVER_SEC) return 'wood'
  if (sec < GOLD_SEC) return 'silver'
  return 'gold'
}

/** 宝箱ごとの XP */
export const CHEST_XP: Record<ChestRank, number> = { none: 0, wood: 20, silver: 25, gold: 30 }

/**
 * 1行日誌を書いたときのおまけ XP。
 * 日誌は「必ず書く」から「書くと少し得をする」に変えた（v0.4）。
 * 報酬の直前に必須の入力があると、そこで離脱しやすいため。
 */
export const MEMO_BONUS_XP = 5

/** 1行日誌の最大文字数 */
export const MEMO_MAX = 50

/** レア度の出やすさ（★1, ★2, ★3 の重み） */
type Weights = [number, number, number]

/** 宝箱ごとに、アイテムを何回引くか・どのくらいの出やすさか */
export const CHEST_ROLLS: Record<ChestRank, Weights[]> = {
  none: [],
  wood: [[70, 25, 5]],
  silver: [[45, 40, 15]],
  gold: [
    [30, 45, 25],
    [30, 45, 25],
  ],
}

/** 予約を達成したときのおまけの1回 */
export const RESERVATION_BONUS_ROLL: Weights = [70, 25, 5]

/** 挑戦の前に見せる「宝箱の中身」の説明 */
export const CHEST_PREVIEW: { rank: Exclude<ChestRank, 'none'>; at: string; text: string }[] = [
  { rank: 'wood', at: '1分', text: 'アイテム1個' },
  { rank: 'silver', at: '30分', text: 'アイテム1個（★2以上が出やすい）' },
  { rank: 'gold', at: '60分', text: 'アイテム2個（★3が出やすい）' },
]

/** 重みにしたがってレア度を1つ選ぶ（rand は 0以上1未満） */
export function pickRarity(w: Weights, rand: number): Rarity {
  const total = w[0] + w[1] + w[2]
  let x = rand * total
  if ((x -= w[0]) < 0) return 1
  if ((x -= w[1]) < 0) return 2
  return 3
}

/** そのレア度のアイテムから1つ選ぶ */
export function pickItem(r: Rarity, rand: number): ItemDef {
  const pool = ITEMS.filter((i) => i.rarity === r)
  return pool[Math.floor(rand * pool.length) % pool.length]
}

/** 自動帰還したときの「実際の作業時間」の選択肢 */
export const DECLARE_OPTIONS: { label: string; sec: number | null }[] = [
  { label: '1分〜15分', sec: 15 * 60 },
  { label: '30分', sec: 30 * 60 },
  { label: '1時間', sec: 60 * 60 },
  { label: '2時間そのまま', sec: null }, // null ＝ 記録どおり
]
