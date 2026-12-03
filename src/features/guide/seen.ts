// 「遊び方」をもう見たかどうかを、ブラウザに記録する

const SEEN_KEY = 'toriaezu-hero:seen-how-to-play'

/** 遊び方をもう見たかどうか（ブラウザに保存。使えない環境では「見ていない」扱い） */
export function hasSeenHowToPlay(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, '1')
  } catch {
    // 保存できなくても困らない（次回また表示されるだけ）
  }
}
