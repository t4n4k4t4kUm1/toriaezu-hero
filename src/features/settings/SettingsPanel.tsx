// 右上の歯車：設定
import { useState } from 'react'
import { Modal } from '../../components/Modal'
import { APP_VERSION } from '../../config/app'
import { PrivacyToggle } from '../campfire/PrivacyToggle'
import type { Profile } from '../../types/profile'

type Props = {
  profile: Profile
  onProfileChange: (changes: Partial<Profile>) => void
  onShowGuide: () => void
}

export function SettingsPanel({ profile, onProfileChange, onShowGuide }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="icon-tile" onClick={() => setOpen(true)} aria-label="設定">
        <span aria-hidden="true">⚙️</span>
      </button>
      {open && (
        <Modal title="設定" onClose={() => setOpen(false)}>
          <div className="dialog-form">
            <PrivacyToggle profile={profile} onChange={onProfileChange} />
            <button
              onClick={() => {
                setOpen(false)
                onShowGuide()
              }}
            >
              遊び方を見る
            </button>
            <p className="muted small">バージョン v{APP_VERSION}</p>
          </div>
        </Modal>
      )}
    </>
  )
}
