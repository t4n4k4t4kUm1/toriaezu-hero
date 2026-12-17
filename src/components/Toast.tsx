// トーストを表示する場所。アプリ全体を包んでおくと、どこからでも useToast() で出せる
import { useCallback, useRef, useState, type ReactNode } from 'react'
import { ToastContext, type ToastKind } from '../lib/toast'
import './toast.css'

type Item = { id: number; text: string; kind: ToastKind }

/** 表示しておく時間（ミリ秒）。エラーは読む時間が要るので長め */
const DURATION: Record<ToastKind, number> = { info: 2600, success: 2600, error: 5200 }

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([])
  const nextId = useRef(1)

  const show = useCallback((text: string, kind: ToastKind = 'info') => {
    const id = nextId.current++
    // 同じ文が続いたら重ねない。多くても3つまで
    setItems((prev) => [...prev.filter((t) => t.text !== text), { id, text, kind }].slice(-3))
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), DURATION[kind])
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
