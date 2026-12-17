// 焚き火の大きさの段階（今日がんばった時間で決まる）

export type FireStage = 0 | 1 | 2 | 3

/** 今日の合計時間（秒）から、火の大きさの段階（0〜3）を出す */
export function fireStage(todaySec: number): FireStage {
  if (todaySec < 60) return 0
  if (todaySec < 30 * 60) return 1
  if (todaySec < 90 * 60) return 2
  return 3
}

export const FIRE_STAGE_LABEL: Record<FireStage, string> = {
  0: 'おき火',
  1: 'たき火',
  2: '大きなたき火',
  3: 'キャンプファイヤー',
}
