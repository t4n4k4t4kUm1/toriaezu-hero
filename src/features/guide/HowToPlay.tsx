// 「遊び方」：初めて来た人に見せる、数ページの説明
// 一度見たらブラウザに記録して、次からは自動では出さない（「？ 遊び方」ボタンからいつでも開ける）
import { useState } from 'react'
import { Modal } from '../../components/Modal'
import { markSeen } from './seen'

type Page = { title: string; lines: string[] }

const PAGES: Page[] = [
  {
    title: 'ようこそ、勇者！',
    lines: [
      '「あとでやる」と思っていることを「クエスト」にして挑戦しよう。',
      'このアプリでは、クエストを最後までやり切らなくていい。',
      '1分だけ手をつければ、それだけで勝ち。',
    ],
  },
  {
    title: 'クエストに挑戦',
    lines: [
      '「クエストに挑戦」を押して、やることを書いて「挑戦！」。',
      '1分たつと「先制攻撃成功！」で、報酬が確定する。',
      'そのまま続けてもOK。最大2時間まで、長く続けるほど宝箱が豪華になる。',
      '画面を閉じても、スマホを伏せても、タイマーは進み続ける。',
    ],
  },
  {
    title: '帰還して宝箱を開ける',
    lines: [
      '終わったら「キャンプに帰還する」。',
      '「いま何を触った？」を1行だけ書くと、宝箱が開いてアイテムとXPがもらえる。',
      'サボっても、XPが減ったりはしない。いつでも気軽に戻ってきてね。',
    ],
  },
  {
    title: 'キャンプを飾ろう',
    lines: [
      '宝箱から出たアイテムは、焚き火のまわりに飾れる。キャンプの「？」は、まだ空いている飾り場所。',
      '全18種類。同じものが重なるとキラキラ光ってパワーアップ。📖 の図鑑で集め具合を見られる。',
      '焚き火は、今日がんばった時間で大きくなる。次の日にはまた小さな火から。',
    ],
  },
  {
    title: '予約と焚き火',
    lines: [
      '「クエストを予約」で、やる日と、時刻や合図（例：お風呂から上がったら）を決めておける。予約どおりに挑戦すると、アイテムがもう1個。',
      '焚き火のまわりには、今がんばっているほかの勇者が集まってくる。',
      'クエスト名を知られたくないときは、⚙️ の設定で隠せる。',
    ],
  },
]

export function HowToPlay({ onClose }: { onClose: () => void }) {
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
        {page.lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <p className="muted small page-dots">
          {index + 1} / {PAGES.length}
        </p>
        <div className="result-actions">
          {index > 0 && <button onClick={() => setIndex(index - 1)}>もどる</button>}
          {isLast ? (
            <button className="primary" onClick={close}>
              冒険をはじめる
            </button>
          ) : (
            <button className="primary" onClick={() => setIndex(index + 1)}>
              つぎへ
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}
