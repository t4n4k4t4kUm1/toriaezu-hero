// 画像素材の置き場所と、選び方
// 元の大きな画像は assets/ に、Web用に小さくしたもの（WebP）は public/assets/ にある。

export const AVATAR_IMG = {
  sit: '/assets/user-sit.webp', // オンライン・挑戦中（挑戦中は薄暗くして表示）
  sleep: '/assets/user-sleep.webp', // オフライン
}

export type MonsterState = 'normal' | 'pressed' | 'surrender'

/** モンスターの数（monster1〜3） */
export const MONSTER_COUNT = 3

export function monsterImg(no: number, state: MonsterState): string {
  return `/assets/monster${no}-${state}.webp`
}

/**
 * 挑戦（セッション）ごとにモンスターを決める。
 * セッションIDから計算するので、再読み込みしても同じモンスターが出る。
 */
export function monsterForSession(sessionId: string): number {
  let sum = 0
  for (const ch of sessionId) sum = (sum + ch.charCodeAt(0)) % 9973
  return (sum % MONSTER_COUNT) + 1
}
