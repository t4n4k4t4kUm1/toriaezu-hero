// 焚き火の大きさの段階（今日がんばった時間で決まる）

/** 今日の合計時間（秒）から、火の大きさの段階（0〜3）を出す */
export function fireStage(todaySec: number): 0 | 1 | 2 | 3 {
  if (todaySec < 60) return 0
  if (todaySec < 30 * 60) return 1
  if (todaySec < 90 * 60) return 2
  return 3
}

export const FIRE_STAGE_LABEL = ['おき火', 'たき火', '大きなたき火', 'キャンプファイヤー']
