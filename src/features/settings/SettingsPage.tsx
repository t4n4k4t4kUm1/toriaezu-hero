// 設定ページ
//
// v0.3 までは「クエスト名を隠す」と「遊び方」しかなかった。
// 名前の変更・動きを少なくする・記録の保存場所の説明を足した。
import { useState, type FormEvent } from 'react'
import { backend, isDemo } from '../../backend'
import { resetDemoData } from '../../backend/localBackend'
import { APP_VERSION } from '../../config/app'
import { friendlyError } from '../../lib/errors'
import { useReducedMotion } from '../../lib/motion'
import { useToast } from '../../lib/toast'
import type { Profile } from '../../types/profile'
import './settings.css'

type Props = {
  profile: Profile
  onProfileChange: (changes: Partial<Profile>) => void
  onShowGuide: () => void
}

export function SettingsPage({ profile, onProfileChange, onShowGuide }: Props) {
  const toast = useToast()
  const [name, setName] = useState(profile.name)
  const [savingName, setSavingName] = useState(false)
  const [savingPrivacy, setSavingPrivacy] = useState(false)
  const [reduced, setReduced] = useReducedMotion()

  const trimmed = name.trim()
  const canRename = trimmed.length >= 1 && trimmed.length <= 20 && trimmed !== profile.name && !savingName

  async function rename(e: FormEvent) {
    e.preventDefault()
    if (!canRename) return
    setSavingName(true)
    try {
      await backend.rename(trimmed)
      onProfileChange({ name: trimmed })
      toast('名前を変えました', 'success')
    } catch (err) {
      toast(friendlyError(err), 'error')
    }
    setSavingName(false)
  }

  async function togglePrivacy() {
    const next = !profile.hide_quest_title
    setSavingPrivacy(true)
    try {
      await backend.setHideQuestTitle(next)
      onProfileChange({ hide_quest_title: next })
    } catch (err) {
      toast(friendlyError(err), 'error')
    }
    setSavingPrivacy(false)
  }

  return (
    <div className="settings">
      <section className="paper-card">
        <form className="setting-row rename" onSubmit={rename}>
          <label htmlFor="settings-name">勇者の名前</label>
          <div className="rename-field">
            <input
              id="settings-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              autoComplete="off"
            />
            <button type="submit" className="primary" disabled={!canRename}>
              変える
            </button>
          </div>
        </form>
      </section>

      <section className="paper-card">
        <label className="setting-row toggle">
          <span>
            <span className="setting-title">ほかの人にクエスト名を見せない</span>
            <span className="setting-note">焚き火では「クエストに挑戦中」とだけ表示されます</span>
          </span>
          <input type="checkbox" checked={profile.hide_quest_title} disabled={savingPrivacy} onChange={togglePrivacy} />
        </label>
        <label className="setting-row toggle">
          <span>
            <span className="setting-title">動きを少なくする</span>
            <span className="setting-note">炎のゆらぎや宝箱の演出を止めます（挑戦中の「静止モード」と同じ）</span>
          </span>
          <input type="checkbox" checked={reduced} onChange={(e) => setReduced(e.target.checked)} />
        </label>
      </section>

      <section className="paper-card">
        <button className="setting-row link" onClick={onShowGuide}>
          遊び方をもう一度見る
        </button>
      </section>

      <section className="paper-card data-note">
        <h2>記録の保存場所について</h2>
        {isDemo ? (
          <>
            <p>
              いまは<strong>デモモード</strong>です。記録はこのブラウザの中だけにあり、ほかの人とはつながっていません（焚き火の仲間はNPC）。
            </p>
            <button
              className="danger"
              onClick={() => {
                if (confirm('デモの記録をすべて消して、最初からやり直しますか？')) {
                  resetDemoData()
                  location.reload()
                }
              }}
            >
              デモの記録を消して最初から
            </button>
          </>
        ) : (
          <p>
            メールアドレスなどを使わない「かんたんログイン」で遊んでいます。
            記録はサーバーに保存されますが、<strong>このブラウザのデータを消したり、別の端末で開いたりすると、同じ勇者には戻れません</strong>。
            （引き継ぎ機能は、正式なユーザー登録と一緒に作る予定です）
          </p>
        )}
      </section>

      <p className="muted small center">とりあえず勇者 v{APP_VERSION}</p>
    </div>
  )
}
