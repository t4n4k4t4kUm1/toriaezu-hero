// どちらの窓口を使うかを決める
//   ・URL に ?demo=1 が付いている → デモモード（次からも覚えておく。?demo=0 で解除）
//   ・Supabase の設定（.env.local）がない → デモモード
//   ・それ以外 → 本番（Supabase）
import { isSupabaseConfigured } from '../lib/supabase'
import { localBackend } from './localBackend'
import { supabaseBackend } from './supabaseBackend'
import type { Backend } from './types'

const DEMO_KEY = 'toriaezu-hero:demo-mode'

function wantsDemo(): boolean {
  try {
    const q = new URLSearchParams(location.search).get('demo')
    if (q === '1') localStorage.setItem(DEMO_KEY, '1')
    if (q === '0') localStorage.removeItem(DEMO_KEY)
    return localStorage.getItem(DEMO_KEY) === '1'
  } catch {
    return false
  }
}

export const backend: Backend = !isSupabaseConfigured || wantsDemo() ? localBackend : supabaseBackend

export const isDemo = backend.kind === 'local'
