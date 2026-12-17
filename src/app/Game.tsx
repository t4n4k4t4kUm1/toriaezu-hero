// ログインしたあとの画面全体：データの読み込み・ページの切り替え・ダイアログをまとめる
//
//   挑戦中      → 挑戦中の画面だけ（どのページにいても）
//   それ以外    → URL の「#」で決まるページ（ホーム・クエスト一覧・図鑑・冒険日誌・設定）
//   上に重ねる  → 報酬の受け取り・挑戦／予約ダイアログ・遊び方
import { useCallback, useState } from 'react'
import { backend } from '../backend'
import { PageShell } from '../components/PageShell'
import { useCampfire } from '../features/campfire/useCampfire'
import { CollectionPage } from '../features/collection/CollectionPage'
import { useCollection } from '../features/collection/useCollection'
import { HowToPlay } from '../features/guide/HowToPlay'
import { hasSeenHowToPlay } from '../features/guide/seen'
import { HomeScreen } from '../features/home/HomeScreen'
import { JournalPage } from '../features/journal/JournalPage'
import { useJournal } from '../features/journal/useJournal'
import { ChallengeDialog } from '../features/quests/ChallengeDialog'
import { QuestListPage } from '../features/quests/QuestListPage'
import { ReserveDialog } from '../features/quests/ReserveDialog'
import { useQuests } from '../features/quests/useQuests'
import { QuestSessionPanel } from '../features/session/QuestSessionPanel'
import { ReturnResult } from '../features/session/ReturnResult'
import { useQuestSession } from '../features/session/useQuestSession'
import { SettingsPage } from '../features/settings/SettingsPage'
import { formatDateJa } from '../lib/date'
import { friendlyError } from '../lib/errors'
import { useToast } from '../lib/toast'
import { useOnVisible } from '../lib/useOnVisible'
import type { Profile } from '../types/profile'
import { useRoute, type Route } from './router'

type Dialog = { kind: 'challenge'; title: string } | { kind: 'reserve'; title: string } | null

const PAGE_TITLE: Record<Exclude<Route, 'home'>, string> = {
  quests: 'クエスト一覧',
  collection: '図鑑',
  journal: '冒険日誌',
  settings: '設定',
}

type Props = {
  profile: Profile
  onProfileChange: (changes: Partial<Profile>) => void
}

export function Game({ profile, onProfileChange }: Props) {
  const toast = useToast()
  const showError = useCallback((message: string) => toast(message, 'error'), [toast])

  const [route, navigate] = useRoute()
  const quests = useQuests(showError)
  const collection = useCollection()
  const journal = useJournal(showError)

  // 挑戦・帰還・受け取りのあとに、一覧・日誌・今日の焚き火を読み直す
  const { refresh: refreshQuests } = quests
  const { refresh: refreshJournal } = journal
  const { refresh: refreshCollection } = collection
  const refreshAfterChange = useCallback(() => {
    void refreshQuests()
    void refreshJournal()
    void refreshCollection()
  }, [refreshQuests, refreshJournal, refreshCollection])
  const session = useQuestSession(refreshAfterChange, showError)
  const campfire = useCampfire(profile, session.active)

  const [dialog, setDialog] = useState<Dialog>(null)
  // 初めて来た人には、遊び方を自動で見せる（最後に「さっそく1分やってみる」）
  const [guide, setGuide] = useState<'first' | 'again' | null>(() => (hasSeenHowToPlay() ? null : 'first'))

  // 別のアプリから戻ってきたら、表示を新しくする（日付が変わった・別の端末で挑戦した、など）
  useOnVisible(() => {
    void session.refresh()
    refreshAfterChange()
  })

  const busy = session.loading || session.active !== null

  async function startQuest(title: string) {
    const ok = await session.start(title)
    if (ok) {
      setDialog(null)
      if (route !== 'home') navigate('home')
    }
  }

  async function decorate(slot: string, itemId: string | null): Promise<boolean> {
    try {
      const decor = await backend.setDecor(slot, itemId)
      onProfileChange({ decor })
      return true
    } catch (e) {
      showError(friendlyError(e))
      return false
    }
  }

  async function cancelReservation(id: string) {
    if (await quests.cancelReservation(id)) toast('予約を取り消しました')
  }

  const openChallenge = (title = '') => setDialog({ kind: 'challenge', title })
  const openReserve = (title = '') => setDialog({ kind: 'reserve', title })

  // ---- ページの中身 ----
  function renderPage() {
    switch (route) {
      case 'quests':
        return (
          <QuestListPage
            quests={quests.quests}
            archivedQuests={quests.archivedQuests}
            todayReservations={quests.todayReservations}
            upcomingReservations={quests.upcomingReservations}
            missedReservations={quests.missedReservations}
            busy={busy}
            onStart={startQuest}
            onReserve={openReserve}
            onTogglePin={quests.togglePin}
            onArchive={async (q, archived) => {
              if (await quests.setArchived(q, archived))
                toast(archived ? `「${q.title}」をしまいました` : `「${q.title}」を一覧に戻しました`)
            }}
            onCancelReservation={cancelReservation}
          />
        )
      case 'collection':
        return (
          <CollectionPage
            items={collection.items}
            bestiary={collection.bestiary}
            decor={profile.decor}
            onDecorate={async (slot, itemId) => {
              if (await decorate(slot, itemId)) toast(itemId ? 'キャンプに飾りました' : '飾るのをやめました', 'success')
            }}
          />
        )
      case 'journal':
        return (
          <JournalPage
            sessions={journal.sessions}
            loading={journal.loading}
            onChallenge={() => {
              navigate('home')
              openChallenge()
            }}
          />
        )
      case 'settings':
        return (
          <SettingsPage profile={profile} onProfileChange={onProfileChange} onShowGuide={() => setGuide('again')} />
        )
      default:
        return null
    }
  }

  return (
    <>
      {/* S2 クエスト挑戦中：挑戦中はこの画面だけを出す */}
      {session.active ? (
        <QuestSessionPanel session={session.active} onReturn={session.end} onAdvance={session.advance} />
      ) : route === 'home' ? (
        <HomeScreen
          profile={profile}
          campers={campfire.campers}
          onlineOthers={campfire.onlineOthers}
          hiddenQuestingCount={campfire.hiddenQuestingCount}
          connected={campfire.connected}
          connectionStatus={campfire.status}
          items={collection.items}
          ownedKinds={collection.ownedKinds}
          totalKinds={collection.totalKinds}
          today={collection.today}
          todayReservations={quests.todayReservations}
          busy={busy}
          navigate={navigate}
          onChallenge={() => openChallenge()}
          onReserve={() => openReserve()}
          onStart={startQuest}
          onCancelReservation={cancelReservation}
        />
      ) : (
        <PageShell title={PAGE_TITLE[route]} onBack={() => navigate('home')}>
          {renderPage()}
        </PageShell>
      )}

      {/* S3 報酬受け取り（帰還後・受け取っていない報酬があるとき） */}
      {session.unclaimed && !session.active && (
        <ReturnResult
          key={session.unclaimed.id}
          session={session.unclaimed}
          xpBefore={profile.xp}
          onClaim={(memo, declaredSec) => session.claim(memo, declaredSec)}
          onDecorate={(slot, itemId) => decorate(slot, itemId)}
          onDone={(r, openJournal) => {
            if (r) onProfileChange({ xp: r.xp, decor: r.decor })
            void session.closeReward()
            if (openJournal) navigate('journal')
          }}
        />
      )}

      {guide && (
        <HowToPlay
          onClose={() => setGuide(null)}
          onStartFirstQuest={guide === 'first' ? () => openChallenge() : undefined}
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
          recentQuests={[...quests.pinnedQuests, ...quests.recentQuests]}
          initialTitle={dialog.title}
          onSubmit={async (input) => {
            if (await quests.reserve(input)) {
              setDialog(null)
              toast(`${formatDateJa(input.date)}に「${input.title}」を予約しました`, 'success')
            }
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  )
}
