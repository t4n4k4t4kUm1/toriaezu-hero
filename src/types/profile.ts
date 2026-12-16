// profiles テーブル1行分の形
export type Profile = {
  id: string
  name: string
  avatar_type: string
  xp: number
  hide_quest_title: boolean // ほかの人にクエスト名を見せない
  decor: Record<string, string> // ホームの飾り：飾り場所 → アイテムID
  created_at: string
  last_active_at: string
}
