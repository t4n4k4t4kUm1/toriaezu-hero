// 「動きを少なくする」設定
//
// ・端末の「視差効果を減らす」がオンなら、最初からオン
// ・設定画面と、挑戦中の「静止モード」ボタンの両方から切り替えられる（同じ設定）
// ・オンのときは <html> に reduce-motion を付け、CSS で動きを止める
import { useSyncExternalStore } from 'react'

const KEY = 'toriaezu-hero:reduce-motion'
const OLD_KEY = 'toriaezu-hero:still-mode' // v0.3 の「静止モード」

const listeners = new Set<() => void>()

function systemPrefersReduced(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

function read(): boolean {
  try {
    const v = localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY)
    if (v === '1') return true
    if (v === '0') return false
  } catch {
    // 読めないときは端末の設定に合わせる
  }
  return systemPrefersReduced()
}

let current = read()

function apply() {
  document.documentElement.classList.toggle('reduce-motion', current)
}
if (typeof document !== 'undefined') apply()

export function isReducedMotion(): boolean {
  return current
}

export function setReducedMotion(on: boolean) {
  current = on
  try {
    localStorage.setItem(KEY, on ? '1' : '0')
  } catch {
    // 保存できなくても、今だけ切り替われば十分
  }
  apply()
  for (const l of listeners) l()
}

/** 画面側で「今どうなっているか」を読むフック */
export function useReducedMotion(): [boolean, (on: boolean) => void] {
  const value = useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => current,
  )
  return [value, setReducedMotion]
}
