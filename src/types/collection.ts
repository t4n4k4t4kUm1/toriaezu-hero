// 集めるもの（アイテム・モンスター図鑑）のデータの形

/** 持っているアイテム1種類分 */
export type UserItem = {
  item_id: string
  count: number // 何個手に入れたか（重複するほどパワーアップ）
  first_got_at: string
}

/** モンスター図鑑の1行：何回降参させたか */
export type BestiaryEntry = {
  monster_no: number
  count: number
}

/** 宝箱から出たアイテム1個分 */
export type DroppedItem = {
  item_id: string
  /** 受け取ったあとの個数 */
  count: number
  /** 初めて手に入れたか */
  is_new: boolean
  /** この1個でレベルが上がったか */
  leveled_up: boolean
}

/** 今日の冒険のまとめ（焚き火の大きさに使う） */
export type TodayStats = {
  sec: number // 1分以上の挑戦の合計時間
  count: number // 1分以上の挑戦の回数
}
