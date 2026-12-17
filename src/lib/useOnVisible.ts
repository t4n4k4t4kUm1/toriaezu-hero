// 画面に戻ってきたとき（別のアプリやタブから戻ったとき）に呼ばれるフック。
// 開きっぱなしで日付が変わったときや、別の端末で挑戦したときに、表示を新しくするために使う。
import { useEffect, useRef } from 'react'

/** 前回の呼び出しから、少なくともこれだけ空いていたら呼ぶ（行ったり来たりで呼びすぎないように） */
const MIN_INTERVAL_MS = 15 * 1000

export function useOnVisible(callback: () => void) {
  const ref = useRef(callback)
  useEffect(() => {
    ref.current = callback
  }, [callback])

  useEffect(() => {
    let last = Date.now()
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      if (Date.now() - last < MIN_INTERVAL_MS) return
      last = Date.now()
      ref.current()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
    }
  }, [])
}
