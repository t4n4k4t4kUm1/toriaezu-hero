// ログイン状態とプロフィールを管理する「フック」。
// 画面側はこれを呼ぶだけで「今ログインしているか」「名前は何か」がわかる。
import { useCallback, useEffect, useState } from 'react'
import { backend } from '../../backend'
import { friendlyError } from '../../lib/errors'
import type { Profile } from '../../types/profile'

type AuthState =
  | { status: 'loading' }
  | { status: 'needsName' } // 初めて来た人（名前の入力が必要）
  | { status: 'ready'; profile: Profile }
  | { status: 'error'; message: string }

export function useAuth() {
  const [state, setState] = useState<AuthState>({ status: 'loading' })

  // 起動時：前回のログイン情報（ブラウザに保存されている）を確認する
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const profile = await backend.loadMe()
        if (cancelled) return
        if (profile) {
          setState({ status: 'ready', profile })
          // 最終ログイン時刻を更新（失敗しても困らないので結果は待たない）
          void backend.touch()
        } else {
          setState({ status: 'needsName' })
        }
      } catch (e) {
        if (!cancelled) setState({ status: 'error', message: friendlyError(e) })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  // 名前を決めて冒険を始める
  const register = useCallback(async (name: string) => {
    const profile = await backend.register(name)
    setState({ status: 'ready', profile })
  }, [])

  // 報酬を受け取ったあとなどに、プロフィールの値を書き換える（画面の表示用）
  const patchProfile = useCallback((changes: Partial<Profile>) => {
    setState((prev) =>
      prev.status === 'ready' ? { status: 'ready', profile: { ...prev.profile, ...changes } } : prev,
    )
  }, [])

  return { state, register, patchProfile }
}
