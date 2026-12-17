// 画面の上に重ねて出す小窓（ダイアログ）
//
// ・Esc キーで閉じる（閉じられるダイアログだけ）
// ・開いたら中にフォーカスを移し、閉じたら元のボタンに戻す（キーボード・読み上げで迷子にならない）
// ・開いている間は、うしろの画面がスクロールしない
import { useEffect, useId, useRef, type ReactNode } from 'react'
import './modal.css'

type Props = {
  title: string
  /** 渡さないと「×」・Esc・外側タップで閉じられなくなる（必ず最後まで進めてほしいとき） */
  onClose?: () => void
  /**
   * 外側（暗いところ）をタップで閉じるか。入力欄があるダイアログでは false にする
   * （打ちかけの文字が、うっかりのタップで消えないように）
   */
  closeOnBackdrop?: boolean
  children: ReactNode
}

export function Modal({ title, onClose, closeOnBackdrop = true, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()

  // 開いたとき：フォーカスを中へ・うしろのスクロールを止める。閉じたとき：元に戻す
  useEffect(() => {
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const el = ref.current
    if (el && !el.contains(document.activeElement)) el.focus()
    document.body.classList.add('modal-open')
    return () => {
      document.body.classList.remove('modal-open')
      prev?.focus()
    }
  }, [])

  useEffect(() => {
    if (!onClose) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-backdrop" onClick={closeOnBackdrop ? onClose : undefined}>
      {/* 中身をクリックしたときは閉じない */}
      <div
        ref={ref}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id={titleId}>{title}</h2>
          {onClose && (
            <button className="icon-button" onClick={onClose} aria-label="閉じる">
              ×
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  )
}
