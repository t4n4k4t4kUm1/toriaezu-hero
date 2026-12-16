// アイテム図鑑：宝箱から出る「飾り」の一覧
//
// ・ホームの焚き火のまわりに「飾り場所（スロット）」が6つあり、アイテムはどれか1つの場所に飾れる
// ・レア度は ★1〜★3。同じアイテムが重なるとレベルが上がる（ログウィズのアーティファクト方式）
// ・ID とレア度は DB（supabase/migrations の items テーブル）にも同じものを入れている。
//   アイテムを足すときは、両方そろえること。

export type Rarity = 1 | 2 | 3

export type DecorSlot = 'sky' | 'tent' | 'banner' | 'fireside' | 'lamp' | 'pet'

export type ItemDef = {
  id: string
  name: string
  slot: DecorSlot
  rarity: Rarity
  /** 図鑑に出るひとこと */
  flavor: string
}

export const SLOT_LABEL: Record<DecorSlot, string> = {
  sky: '夜空',
  tent: 'テント',
  banner: '旗',
  fireside: '火のそば',
  lamp: 'あかり',
  pet: 'おとも',
}

/** 図鑑やホームで並べる順番 */
export const SLOTS: DecorSlot[] = ['sky', 'tent', 'banner', 'fireside', 'lamp', 'pet']

export const ITEMS: ItemDef[] = [
  { id: 'sky-star', name: 'きらぼし', slot: 'sky', rarity: 1, flavor: '1分がんばった夜に、ひとつ増える。' },
  { id: 'sky-comet', name: 'ほうき星', slot: 'sky', rarity: 2, flavor: '願いごとは「あとでやる」以外で。' },
  { id: 'sky-moon', name: 'まんまる月', slot: 'sky', rarity: 3, flavor: 'キャンプ全体を照らす。なぜか少し笑っている。' },

  { id: 'tent-cloth', name: '布きれテント', slot: 'tent', rarity: 1, flavor: '雨はしのげない。気持ちはしのげる。' },
  { id: 'tent-triangle', name: '三角テント', slot: 'tent', rarity: 2, flavor: 'ちゃんとしたテント。ちゃんとしている。' },
  { id: 'tent-castle', name: 'とんがり城テント', slot: 'tent', rarity: 3, flavor: '勇者の住まいにふさわしい。中は狭い。' },

  { id: 'banner-stick', name: 'ただの棒', slot: 'banner', rarity: 1, flavor: '旗を付ける予定だった棒。' },
  { id: 'banner-flag', name: '勇者の旗', slot: 'banner', rarity: 2, flavor: '「とりあえず」と書いてある。' },
  { id: 'banner-gold', name: '金の大旗', slot: 'banner', rarity: 3, flavor: '遠くの勇者にも見える。たぶん。' },

  { id: 'fire-kettle', name: 'やかん', slot: 'fireside', rarity: 1, flavor: 'お湯が沸くまでの1分で、何かを始める。' },
  { id: 'fire-marshmallow', name: 'マシュマロ串', slot: 'fireside', rarity: 2, flavor: '焦がすか、焦がさないか。それが問題だ。' },
  { id: 'fire-pot', name: 'ぐつぐつ鍋', slot: 'fireside', rarity: 3, flavor: '中身はひみつ。いいにおいがする。' },

  { id: 'lamp-candle', name: 'ろうそく', slot: 'lamp', rarity: 1, flavor: '小さいけれど、ちゃんと明るい。' },
  { id: 'lamp-lantern', name: 'ランタン', slot: 'lamp', rarity: 2, flavor: '夜道を照らす。帰り道も照らす。' },
  { id: 'lamp-garland', name: 'ちょうちん飾り', slot: 'lamp', rarity: 3, flavor: 'キャンプがお祭りになる。' },

  { id: 'pet-pebble', name: 'いしころくん', slot: 'pet', rarity: 1, flavor: '顔がある。動かない。かわいい。' },
  { id: 'pet-slime', name: 'ねむいスライム', slot: 'pet', rarity: 2, flavor: 'いつも寝ている。起こさないであげて。' },
  { id: 'pet-dragon', name: 'ちびドラゴン', slot: 'pet', rarity: 3, flavor: '焚き火に薪をくべてくれる…ことはない。' },
]

export const ITEM_BY_ID = new Map(ITEMS.map((i) => [i.id, i]))

/** レベルの上限 */
export const MAX_ITEM_LEVEL = 3

/** そのレベルになるのに必要な個数（Lv1＝1個、Lv2＝3個、Lv3＝6個） */
export const LEVEL_THRESHOLDS = [1, 3, 6]

/** 個数からレベルを出す（0個なら0） */
export function itemLevel(count: number): number {
  let lv = 0
  for (const need of LEVEL_THRESHOLDS) if (count >= need) lv += 1
  return lv
}

/** 次のレベルまであと何個か（最大レベルなら null） */
export function toNextLevel(count: number): number | null {
  const lv = itemLevel(count)
  if (lv >= MAX_ITEM_LEVEL) return null
  return LEVEL_THRESHOLDS[lv] - count
}

export function rarityStars(r: Rarity): string {
  return '★'.repeat(r)
}
