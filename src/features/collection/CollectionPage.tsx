// 図鑑：アイテム（飾り）とモンスターを集めるページ
//
//  ・まだ手に入れていないものも「？」で並べて、全部で何があるかが見えるようにする
//    （MVPの試用で「何がもらえるか分からない」と分かったので、先に見せる）
//  ・アイテムをタップすると、説明・レベル・「飾る」ボタン
import { useState } from 'react'
import { Modal } from '../../components/Modal'
import { MONSTER_COUNT, MONSTER_NAMES, monsterImg } from '../../config/assets'
import {
  ITEMS,
  LEVEL_THRESHOLDS,
  MAX_ITEM_LEVEL,
  SLOTS,
  SLOT_LABEL,
  itemLevel,
  rarityStars,
  toNextLevel,
  type ItemDef,
} from '../../config/items'
import type { BestiaryEntry, UserItem } from '../../types/collection'
import { ItemArt } from './ItemArt'

type Props = {
  items: Map<string, UserItem>
  bestiary: BestiaryEntry[]
  decor: Record<string, string>
  onDecorate: (slot: string, itemId: string | null) => Promise<void>
}

export function CollectionPage({ items, bestiary, decor, onDecorate }: Props) {
  const [selected, setSelected] = useState<ItemDef | null>(null)
  const [saving, setSaving] = useState(false)
  const owned = ITEMS.filter((i) => items.has(i.id)).length
  const defeated = new Map(bestiary.map((b) => [b.monster_no, b.count]))

  return (
    <div className="collection">
      <h1 className="page-title">図鑑</h1>
      <div className="collection-progress">
        <div>
          <span className="big-number">{owned}</span>
          <span className="muted"> / {ITEMS.length} アイテム</span>
        </div>
        <div>
          <span className="big-number">{defeated.size}</span>
          <span className="muted"> / {MONSTER_COUNT} モンスター</span>
        </div>
      </div>
      <p className="muted small">
        宝箱から出たアイテムは、キャンプに飾れます。同じものが {LEVEL_THRESHOLDS[1]}個・{LEVEL_THRESHOLDS[2]}
        個たまると、キラキラ光ってパワーアップ。
      </p>

      {SLOTS.map((slot) => (
        <section key={slot} className="slot-row">
          <h2>{SLOT_LABEL[slot]}</h2>
          <div className="item-grid">
            {ITEMS.filter((i) => i.slot === slot).map((def) => {
              const mine = items.get(def.id)
              const lv = mine ? itemLevel(mine.count) : 0
              return (
                <button
                  key={def.id}
                  className={`item-card r${def.rarity}${mine ? '' : ' unknown'}${decor[slot] === def.id ? ' placed' : ''}`}
                  onClick={() => setSelected(def)}
                >
                  <ItemArt id={def.id} owned={!!mine} level={lv} />
                  <span className="stars">{rarityStars(def.rarity)}</span>
                  <span className="item-name">{mine ? def.name : '？？？'}</span>
                  {mine && <span className="item-lv">Lv.{lv}</span>}
                  {decor[slot] === def.id && <span className="placed-badge">飾り中</span>}
                </button>
              )
            })}
          </div>
        </section>
      ))}

      <section className="slot-row">
        <h2>モンスター</h2>
        <div className="item-grid">
          {Array.from({ length: MONSTER_COUNT }, (_, i) => i + 1).map((no) => {
            const n = defeated.get(no) ?? 0
            return (
              <div key={no} className={`item-card monster-card${n ? '' : ' unknown'}`}>
                <img src={monsterImg(no, n ? 'surrender' : 'normal')} alt="" draggable={false} />
                <span className="item-name">{n ? MONSTER_NAMES[no] : '？？？'}</span>
                {n > 0 && <span className="item-lv">降参させた回数 {n}</span>}
              </div>
            )
          })}
        </div>
      </section>

      {selected && (
        <ItemDetail
          def={selected}
          mine={items.get(selected.id)}
          placed={decor[selected.slot] === selected.id}
          saving={saving}
          onClose={() => setSelected(null)}
          onDecorate={async (place) => {
            setSaving(true)
            await onDecorate(selected.slot, place ? selected.id : null)
            setSaving(false)
          }}
        />
      )}
    </div>
  )
}

function ItemDetail({
  def,
  mine,
  placed,
  saving,
  onClose,
  onDecorate,
}: {
  def: ItemDef
  mine: UserItem | undefined
  placed: boolean
  saving: boolean
  onClose: () => void
  onDecorate: (place: boolean) => void
}) {
  const lv = mine ? itemLevel(mine.count) : 0
  const next = mine ? toNextLevel(mine.count) : null
  return (
    <Modal title={mine ? def.name : '？？？'} onClose={onClose}>
      <div className="item-detail">
        <div className={`item-detail-art r${def.rarity}`}>
          <ItemArt id={def.id} owned={!!mine} level={lv} />
        </div>
        <p className="stars big-stars">{rarityStars(def.rarity)}</p>
        <p className="muted small">飾り場所：{SLOT_LABEL[def.slot]}</p>
        {mine ? (
          <>
            <p className="flavor">{def.flavor}</p>
            <p>
              Lv.{lv}
              {lv >= MAX_ITEM_LEVEL ? '（最大）' : ''}・持っている数 {mine.count}
            </p>
            {next !== null && <p className="muted small">あと{next}個で Lv.{lv + 1}</p>}
            {placed ? (
              <button className="big" disabled={saving} onClick={() => onDecorate(false)}>
                飾るのをやめる
              </button>
            ) : (
              <button className="primary big" disabled={saving} onClick={() => onDecorate(true)}>
                キャンプに飾る
              </button>
            )}
          </>
        ) : (
          <p className="muted">
            まだ見つけていない。{def.rarity === 3 ? '金の宝箱から出やすいらしい。' : '宝箱から出てくるかも。'}
          </p>
        )}
      </div>
    </Modal>
  )
}
