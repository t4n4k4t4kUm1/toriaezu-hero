// ホーム（焚き火）の画面
//
//   上の段：左にみんなの様子、右に図鑑・クエスト一覧・設定
//   空    ：夜空の飾り・今日の焚き火（タップで冒険日誌）・今日の予約の看板
//   真ん中：焚き火を囲む5人と飾り
//   下の段：クエストに挑戦！／クエストを予約（親指が届く位置）
import type { Route } from '../../app/router'
import { Icon } from '../../components/Icon'
import { levelProgress } from '../../config/level'
import { formatDurationJa } from '../../lib/time'
import type { TodayStats, UserItem } from '../../types/collection'
import type { Profile } from '../../types/profile'
import type { ReservationWithTitle } from '../../types/quest'
import { Campfire, DecorSpot } from '../campfire/Campfire'
import { PeoplePanel } from '../campfire/PeoplePanel'
import { FIRE_STAGE_LABEL, fireStage } from '../campfire/fireStage'
import type { Camper } from '../campfire/useCampfire'
import { TodaySignboard } from './TodaySignboard'
import './home.css'

type Props = {
  profile: Profile
  campers: Camper[]
  onlineOthers: Camper[]
  hiddenQuestingCount: number
  connected: boolean
  connectionStatus: string
  items: Map<string, UserItem>
  ownedKinds: number
  totalKinds: number
  today: TodayStats
  todayReservations: ReservationWithTitle[]
  busy: boolean
  navigate: (route: Route) => void
  onChallenge: () => void
  onReserve: () => void
  onStart: (title: string) => void
  onCancelReservation: (id: string) => void
}

export function HomeScreen(p: Props) {
  const { level, progress } = levelProgress(p.profile.xp)
  const stage = fireStage(p.today.sec)
  const openCollection = () => p.navigate('collection')

  return (
    <div className="home">
      <div className="home-top">
        <PeoplePanel onlineOthers={p.onlineOthers} hiddenQuestingCount={p.hiddenQuestingCount} />
        <div className="home-top-right">
          <button className="icon-tile" onClick={openCollection} aria-label={`図鑑（${p.ownedKinds}/${p.totalKinds}）`}>
            <Icon name="book" size={30} />
            <span className="tile-count" aria-hidden="true">
              {p.ownedKinds}/{p.totalKinds}
            </span>
          </button>
          <button className="icon-tile" onClick={() => p.navigate('quests')} aria-label="クエスト一覧">
            <Icon name="scroll" size={30} />
          </button>
          <button className="icon-tile" onClick={() => p.navigate('settings')} aria-label="設定">
            <Icon name="gear" size={30} />
          </button>
        </div>
      </div>

      <div className="sky">
        {/* 夜空の飾り */}
        <DecorSpot
          slot="sky"
          itemId={p.profile.decor.sky}
          items={p.items}
          style={{}}
          className="sky-decor"
          onOpen={openCollection}
        />
        {/* 今日の焚き火：タップで冒険日誌へ */}
        <button
          className="today-chip"
          onClick={() => p.navigate('journal')}
          aria-label={`今日の焚き火：${FIRE_STAGE_LABEL[stage]}。冒険日誌を開く`}
        >
          <span className="today-label">今日の焚き火</span>
          <span className="today-value">
            {p.today.count > 0 ? `${formatDurationJa(p.today.sec)}・${p.today.count}回` : 'まだ小さい'}
            <Icon name="chevron" size={14} className="today-arrow" />
          </span>
        </button>
        <TodaySignboard
          busy={p.busy}
          reservations={p.todayReservations}
          onStart={p.onStart}
          onCancel={p.onCancelReservation}
        />
      </div>

      <Campfire
        campers={p.campers}
        connected={p.connected}
        status={p.connectionStatus}
        myLevel={level}
        myProgress={progress}
        decor={p.profile.decor}
        items={p.items}
        todaySec={p.today.sec}
        onOpenCollection={openCollection}
      />

      <div className="home-buttons">
        <button className="primary big" disabled={p.busy} onClick={p.onChallenge}>
          クエストに挑戦！
        </button>
        <button className="big" onClick={p.onReserve}>
          クエストを予約
        </button>
      </div>
    </div>
  )
}
