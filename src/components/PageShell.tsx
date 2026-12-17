// ホーム以外のページ（クエスト一覧・図鑑・冒険日誌・設定）の共通のわく：
// 上に「← キャンプ」とページ名。中身は children
import type { ReactNode } from 'react'
import { Icon } from './Icon'
import './page.css'

type Props = {
  title: string
  onBack: () => void
  children: ReactNode
}

export function PageShell({ title, onBack, children }: Props) {
  return (
    <div className="page">
      <header className="page-header">
        <button className="ghost back-button" onClick={onBack}>
          <Icon name="back" size={20} />
          キャンプ
        </button>
        <h1 className="page-title">{title}</h1>
      </header>
      {children}
    </div>
  )
}
