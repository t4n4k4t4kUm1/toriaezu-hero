// 画像素材の置き場所と、選び方
// 元の大きな画像は assets/ に、Web用に小さくしたもの（WebP）は public/assets/ にある。

export const AVATAR_IMG = {
  sit: '/assets/user-sit.webp', // オンライン・挑戦中（挑戦中は薄暗くして表示）
  sleep: '/assets/user-sleep.webp', // オフライン（薄暗くして表示）
}

export type MonsterState = 'normal' | 'pressed' | 'surrender'

/** モンスターの数（monster1〜3） */
export const MONSTER_COUNT = 3

/** モンスターの名前（図鑑に出す。仮の名前なので、好きに変えてOK） */
export const MONSTER_NAMES: Record<number, string> = {
  1: 'ぽっちゃりデビル',
  2: 'カニこうら',
  3: 'どやバード',
}

export function monsterImg(no: number, state: MonsterState): string {
  return `/assets/monster${no}-${state}.webp`
}

/**
 * 挑戦（セッション）ごとのモンスター。
 * 挑戦を始めたときに DB がランダムに決めて monster_no に保存する。
 * 古い記録（monster_no がない）は、セッションIDから計算する（再読み込みしても同じモンスターが出る）。
 */
export function monsterForSession(sessionId: string, monsterNo?: number | null): number {
  if (monsterNo && monsterNo >= 1 && monsterNo <= MONSTER_COUNT) return monsterNo
  let sum = 0
  for (const ch of sessionId) sum = (sum + ch.charCodeAt(0)) % 9973
  return (sum % MONSTER_COUNT) + 1
}
