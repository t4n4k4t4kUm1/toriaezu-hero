// エラーを、画面に出せるやさしい日本語にする
//
// DB の関数が投げるエラー（「クエスト名は1〜50文字で…」など）は最初から日本語なので、そのまま出す。
// 通信エラーなど英語で返ってくるものだけ、言い換える。

const RULES: { test: RegExp; message: string }[] = [
  {
    test: /failed to fetch|networkerror|load failed|network request failed|fetch failed/i,
    message: '通信できませんでした。電波のいいところで、もう一度ためしてください',
  },
  {
    test: /jwt|refresh token|session.*(missing|expired)|not authenticated/i,
    message: 'ログインの期限が切れたようです。ページを読み込み直してください',
  },
  { test: /anonymous sign-ins are disabled/i, message: 'いまは新しく冒険を始められません（匿名ログインがオフ）' },
  { test: /rate limit|too many requests/i, message: '少し時間をおいてから、もう一度ためしてください' },
  { test: /row-level security|permission denied/i, message: 'この操作はできません（権限がありません）' },
  { test: /timeout|timed out/i, message: '時間がかかりすぎたので、止めました。もう一度ためしてください' },
]

/** 何かのエラー → 画面に出す文章 */
export function friendlyError(e: unknown): string {
  const raw = e instanceof Error ? e.message : typeof e === 'string' ? e : String(e)
  for (const r of RULES) if (r.test.test(raw)) return r.message
  // 日本語が入っていれば、DB の関数が出した説明なのでそのまま使う
  if (/[\u3040-\u30ff\u4e00-\u9faf]/.test(raw)) return raw
  return `うまくいきませんでした（${raw}）`
}
