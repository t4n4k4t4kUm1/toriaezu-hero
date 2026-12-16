import { useState } from 'react'
import { backend, isDemo } from './backend'
import { resetDemoData } from './backend/localBackend'
import { APP_CATCHPHRASE, APP_NAME, APP_VERSION } from './config/app'
import { levelProgress } from './config/level'
import { NameForm } from './features/auth/NameForm'
import { useAuth } from './features/auth/useAuth'
import { Campfire, DecorSpot } from './features/campfire/Campfire'
import { CampfireArt } from './features/campfire/CampfireArt'
import { FIRE_STAGE_LABEL, fireStage } from './features/campfire/fireStage'
import { PeoplePanel } from './features/campfire/PeoplePanel'
import { useCampfire } from './features/campfire/useCampfire'
import { CollectionPage } from './features/collection/CollectionPage'
import { useCollection } from './features/collection/useCollection'
import { ChallengeDialog } from './features/quests/ChallengeDialog'
import { QuestActions } from './features/quests/QuestActions'
import { QuestListPage } from './features/quests/QuestListPage'
import { ReserveDialog } from './features/quests/ReserveDialog'
import { useQuests } from './features/quests/useQuests'
import { HowToPlay } from './features/guide/HowToPlay'
import { hasSeenHowToPlay } from './features/guide/seen'
import { QuestSessionPanel } from './features/session/QuestSessionPanel'
import { ReturnResult } from './features/session/ReturnResult'
import { useQuestSession } from './features/session/useQuestSession'
import { SettingsPanel } from './features/settings/SettingsPanel'
import { formatDuration } from './lib/time'
import type { Profile } from './types/profile'

export default function App() {
  const { state, register, patchProfile } = useAuth()

  return (
    <main className="app">
      {isDemo && <DemoBanner />}

      {/* タイトルは、ログイン前（タイトル画面）だけに出す */}
      {state.status !== 'ready' && (
        <header className="title-screen">
          <div className="title-fire">
            <CampfireArt stage={2} />
          </div>
          <h1>{APP_NAME}</h1>
          <p className="catchphrase">{APP_CATCHPHRASE}</p>
        </header>
      )}

      {state.status === 'loading' && <p className="center">読み込み中…</p>}
      {state.status === 'error' && <p className="error">エラー：{state.message}</p>}
      {state.status === 'needsName' && <NameForm onSubmit={register} />}

      {state.status === 'ready' && <Home profile={state.profile} onProfileChange={patchProfile} />}

      {state.status !== 'ready' && <footer className="version">v{APP_VERSION}</footer>}
    </main>
  )
}

/** デモモードのお知らせ（データはこのブラウザだけ・仲間は NPC） */
function DemoBanner() {
  return (
    <div className="demo-banner">
      デモモード：記録はこのブラウザにだけ保存されます。焚き火の仲間はNPCです。
      <button
        className="link-button"
        onClick={() => {
          if (confirm('デモの記録をすべて消して、最初からやり直しますか？')) {
            resetDemoData()
            location.reload()
          }
        }}
      >
        最初から
      </button>
    </div>
  )
}

type Page = 'home' | 'quests' | 'collection'
type Dialog = { kind: 'challenge'; title: string } | { kind: 'reserve'; title: string } | null

/** ログイン後の画面 */
function Home({
  profile,
  onProfileChange,
}: {
  profile: Profile
  onProfileChange: (changes: Partial<Profile>) => void
}) {
  const quests = useQuests()
  const collection = useCollection()
  const session = useQuestSession(quests.refresh)
  const campfire = useCampfire(profile, session.active)
  const [page, setPage] = useState<Page>('home')
  const [dialog, setDialog] = useState<Dialog>(null)
  // 初めて来た人には、遊び方を自動で見せる
  const [showGuide, setShowGuide] = useState(() => !hasSeenHowToPlay())

  const busy = session.loading || session.active !== null
  const { level, progress } = levelProgress(profile.xp)
  const stage = fireStage(collection.today.sec)

  async function startQuest(title: string) {
    const ok = await session.start(title)
    if (ok) {
      setDialog(null)
      setPage('home')
    }
  }

  async function decorate(slot: string, itemId: string | null) {
    try {
      const decor = await backend.setDecor(slot, itemId)
      onProfileChange({ decor })
    } catch {
      // 飾れなかったら、そのまま
    }
  }

  const errorMessage = session.error ?? quests.error

  return (
    <>
      {showGuide && <HowToPlay onClose={() => setShowGuide(false)} />}
      {errorMessage && <p className="error">エラー：{errorMessage}</p>}

      {/* S2 クエスト挑戦中：挑戦中はこの画面だけを出す */}
      {session.active ? (
        <QuestSessionPanel
          session={session.active}
          elapsedSec={session.elapsedSec}
          onReturn={session.end}
          onAdvance={session.advance}
        />
      ) : page === 'home' ? (
        /* S1 ホーム（焚き火） */
        <div className="home">
          <div className="home-top">
            <PeoplePanel
              onlineOthers={campfire.onlineOthers}
              hiddenQuestingCount={campfire.hiddenQuestingCount}
            />
            <div className="home-top-right">
              <button className="icon-tile" onClick={() => setPage('collection')} aria-label="図鑑">
                <span aria-hidden="true">📖</span>
                <span className="tile-count">
                  {collection.ownedKinds}/{collection.totalKinds}
                </span>
              </button>
              <button className="icon-tile" onClick={() => setPage('quests')} aria-label="クエスト一覧">
                <span aria-hidden="true">⚔️</span>
              </button>
              <SettingsPanel
                profile={profile}
                onProfileChange={onProfileChange}
                onShowGuide={() => setShowGuide(true)}
              />
            </div>
          </div>

          <div className="sky">
            {/* 夜空の飾り */}
            <DecorSpot
              slot="sky"
              itemId={profile.decor.sky}
              items={collection.items}
              style={{}}
              className="sky-decor"
              onOpen={() => setPage('collection')}
            />
            <div className="today-chip" title={FIRE_STAGE_LABEL[stage]}>
              <span className="today-label">今日の焚き火</span>
              <span className="today-value">
                {collection.today.count > 0
                  ? `${formatDuration(collection.today.sec)}・${collection.today.count}回`
                  : 'まだ小さい'}
              </span>
            </div>
            <QuestActions busy={busy} todayReservations={quests.todayReservations} onStart={startQuest} />
          </div>

          <Campfire
            campers={campfire.campers}
            connected={campfire.connected}
            status={campfire.status}
            myLevel={level}
            myProgress={progress}
            decor={profile.decor}
            items={collection.items}
            todaySec={collection.today.sec}
            onOpenCollection={() => setPage('collection')}
          />

          <div className="home-buttons">
            <button
              className="primary big"
              disabled={busy}
              onClick={() => setDialog({ kind: 'challenge', title: '' })}
            >
              クエストに挑戦！
            </button>
            <button className="big" onClick={() => setDialog({ kind: 'reserve', title: '' })}>
              クエストを予約
            </button>
          </div>
        </div>
      ) : (
        <div className="page">
          <button className="back-button" onClick={() => setPage('home')}>
            ← キャンプに戻る
          </button>
          {page === 'quests' ? (
            /* P4 クエスト一覧 */
            <QuestListPage
              quests={quests.quests}
              upcomingReservations={quests.upcomingReservations}
              missedReservations={quests.missedReservations}
              busy={busy}
              onStart={startQuest}
              onReserve={(title) => setDialog({ kind: 'reserve', title })}
              onTogglePin={quests.togglePin}
              onCancelReservation={quests.cancelReservation}
            />
          ) : (
            /* 図鑑 */
            <CollectionPage
              items={collection.items}
              bestiary={collection.bestiary}
              decor={profile.decor}
              onDecorate={decorate}
            />
          )}
        </div>
      )}

      {/* S3 報酬受け取り（帰還後・受け取っていない報酬があるとき） */}
      {session.unclaimed && !session.active && (
        <ReturnResult
          key={session.unclaimed.id}
          session={session.unclaimed}
          xpBefore={profile.xp}
          onClaim={(memo, declaredSec) => session.claim(memo, declaredSec)}
          onDone={(r) => {
            if (r) onProfileChange({ xp: r.xp, decor: r.decor })
            void collection.refresh()
            void session.closeReward()
          }}
        />
      )}

      {dialog?.kind === 'challenge' && (
        <ChallengeDialog
          recentQuests={quests.recentQuests}
          pinnedQuests={quests.pinnedQuests}
          initialTitle={dialog.title}
          undiscovered={collection.totalKinds - collection.ownedKinds}
          onSubmit={startQuest}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'reserve' && (
        <ReserveDialog
          recentQuests={quests.recentQuests}
          initialTitle={dialog.title}
          onSubmit={async (input) => {
            if (await quests.reserve(input)) setDialog(null)
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  )
}
