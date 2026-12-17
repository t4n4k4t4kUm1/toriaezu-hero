// 「遊び方」：初めて来た人に見せる、3ページの説明（絵つき）
//
// v0.3 までは文字だけで5ページあり、読まれにくかった。
// 「1分で勝ち → 宝箱で飾る → みんなと焚き火」の3つだけに絞り、絵で見せる。
// 初めてのときは、最後のボタンでそのまま最初のクエストへ進める。
import { useState, type ReactNode } from 'react'
import { Modal } from '../../components/Modal'
import { AVATAR_IMG, monsterImg } from '../../config/assets'
import { ItemArt } from '../collection/ItemArt'
import { CampfireArt } from '../campfire/CampfireArt'
import { ChestArt } from '../session/ChestArt'
import { markSeen } from './seen'
import './guide.css'

type Page = { title: string; art: ReactNode; lines: string[] }

const PAGES: Page[] = [
  {
    title: '1分だけで、勝ち',
    art: (
      <div className="guide-art battle-art">
        <img src={AVATAR_IMG.sit} alt="" />
        <span className="guide-timer">1:00</span>
        <img src={monsterImg(1, 'pressed')} alt="" />
      </div>
    ),
    lines: [
      '「あとでやる」と思っていることを、クエストにして挑戦。',
      '1分手を動かせば「先制攻撃成功」。それだけで宝箱が確定します。',
      'やり切らなくていい。続けたいだけ続けて、好きなときに帰還（最大2時間）。',
    ],
  },
  {
    title: '宝箱で、キャンプを飾る',
    art: (
      <div className="guide-art chest-row">
        <ChestArt rank="wood" />
        <ChestArt rank="silver" />
        <ChestArt rank="gold" />
        <span className="guide-items">
          <ItemArt id="tent-triangle" />
          <ItemArt id="lamp-lantern" />
          <ItemArt id="pet-slime" />
        </span>
      </div>
    ),
    lines: [
      '長く続けるほど、宝箱が木→銀→金と豪華に。',
      '出てきたアイテムで、焚き火のまわりを飾れます（全18種類）。',
      '帰ってきたら「いま何を触った？」を1行書いておくと、冒険日誌に残ります。',
    ],
  },
  {
    title: 'みんなと、焚き火を囲む',
    art: (
      <div className="guide-art camp-art">
        <img src={AVATAR_IMG.sit} alt="" />
        <span className="guide-fire">
          <CampfireArt stage={2} />
        </span>
        <img className="flip" src={AVATAR_IMG.sit} alt="" />
      </div>
    ),
    lines: [
      '焚き火には、いまがんばっているほかの勇者が集まってきます。',
      '今日がんばった時間で、真ん中の焚き火が大きくなります。',
      '「予約」でやる日と合図を決めておくと、守れたときにアイテムがもう1個。',
    ],
  },
]

type Props = {
  onClose: () => void
  /** 初めての人には、最後に「さっそく1分やってみる」を出す */
  onStartFirstQuest?: () => void
}

export function HowToPlay({ onClose, onStartFirstQuest }: Props) {
  const [index, setIndex] = useState(0)
  const page = PAGES[index]
  const isLast = index === PAGES.length - 1

  function close() {
    markSeen()
    onClose()
  }

  return (
    <Modal title={page.title} onClose={close}>
      <div className="how-to-play">
        {page.art}
        {page.lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <div className="page-dots" aria-label={`${index + 1} / ${PAGES.length}ページ`}>
          {PAGES.map((p, i) => (
            <span key={p.title} className={i === index ? 'dot on' : 'dot'} />
          ))}
        </div>
        <div className="guide-actions">
          {index > 0 && <button onClick={() => setIndex(index - 1)}>もどる</button>}
          {!isLast ? (
            <button className="primary" onClick={() => setIndex(index + 1)}>
              つぎへ
            </button>
          ) : onStartFirstQuest ? (
            <button
              className="primary"
              onClick={() => {
                close()
                onStartFirstQuest()
              }}
            >
              さっそく1分やってみる
            </button>
          ) : (
            <button className="primary" onClick={close}>
              とじる
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}
