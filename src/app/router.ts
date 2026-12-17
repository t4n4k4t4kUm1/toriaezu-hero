// 画面（ページ）の切り替えを、URL の「#」のうしろで管理する
//
//   #/            → ホーム（焚き火）
//   #/quests      → クエスト一覧
//   #/collection  → 図鑑
//   #/journal     → 冒険日誌
//   #/settings    → 設定
//
// v0.3 までは画面の切り替えを「状態」だけで持っていたので、スマホの「戻る」を押すと
// アプリそのものから出てしまっていた。URL に載せることで、ブラウザの「戻る」がそのまま使える。
import { useCallback, useEffect, useState } from 'react'

export type Route = 'home' | 'quests' | 'collection' | 'journal' | 'settings'

const ROUTES: readonly Route[] = ['home', 'quests', 'collection', 'journal', 'settings']

/** '#/journal' のような文字列から、どのページかを読む（知らない値はホーム） */
export function parseRoute(hash: string): Route {
  const name = hash.replace(/^#\/?/, '').split(/[?/]/)[0]
  return (ROUTES as readonly string[]).includes(name) ? (name as Route) : 'home'
}

export function routeHash(route: Route): string {
  return route === 'home' ? '#/' : `#/${route}`
}

/** ホームから開いたページかどうかの印（「キャンプに戻る」を「戻る」と同じ動きにするため） */
const FROM_HOME = 'fromHome'

export function useRoute(): [Route, (route: Route) => void] {
  const [route, setRoute] = useState<Route>(() => parseRoute(location.hash))

  useEffect(() => {
    const onChange = () => setRoute(parseRoute(location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const navigate = useCallback((next: Route) => {
    const current = parseRoute(location.hash)
    if (next === current) return
    if (next === 'home') {
      // ホームから開いたページなら、ブラウザの「戻る」と同じにする（履歴が増え続けないように）
      if ((history.state as Record<string, unknown> | null)?.[FROM_HOME]) history.back()
      else location.replace(routeHash('home'))
      return
    }
    if (current === 'home') {
      history.pushState({ [FROM_HOME]: true }, '', routeHash(next))
    } else {
      // ページからページへは、履歴を積まずに置き換える（戻るでホームに帰れるように）
      history.replaceState(history.state, '', routeHash(next))
    }
    setRoute(next)
  }, [])

  return [route, navigate]
}
