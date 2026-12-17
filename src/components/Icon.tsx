// 手描き風のアイコン（SVG）。キャラクターと同じ「太い黒線・白い塗り」に合わせている。
// v0.3 までは絵文字（👥⚔️⚙️📖）だったので、絵柄がそろっていなかった。
import type { ReactNode } from 'react'

export type IconName = 'people' | 'book' | 'scroll' | 'gear' | 'back' | 'chevron' | 'pin' | 'box' | 'quill'

const INK = '#1b1b1b'

const PATHS: Record<IconName, ReactNode> = {
  people: (
    <>
      <circle cx="16.5" cy="8.6" r="2.8" fill="#fff" />
      <path d="M13.4 13.6c.9-.5 1.9-.8 3.1-.8 2.9 0 4.8 2.2 4.8 5.6h-5.6" fill="#ffd27a" />
      <circle cx="9" cy="8" r="3.3" fill="#fff" />
      <path d="M2.8 19.4c0-3.8 2.7-6.4 6.2-6.4s6.2 2.6 6.2 6.4z" fill="#8fc6ff" />
    </>
  ),
  book: (
    <>
      <path d="M5 4.5h11.5a2.5 2.5 0 0 1 2.5 2.5v13H7.6A2.6 2.6 0 0 1 5 17.4z" fill="#e8584f" />
      <path d="M5 17.4a2.6 2.6 0 0 1 2.6-2.6H19" fill="none" />
      <path
        d="M12 6.4l1.1 2.2 2.4.3-1.8 1.7.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.7 2.4-.3z"
        fill="#ffd27a"
        strokeWidth="1.3"
      />
    </>
  ),
  scroll: (
    <>
      <path d="M8 4h9.5A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5H8" fill="#fff3d0" />
      <rect x="4" y="3" width="4.6" height="18" rx="2.3" fill="#c99a63" />
      <path d="M11.5 9h5.5M11.5 12h5.5M11.5 15h3.5" fill="none" />
    </>
  ),
  gear: (
    <>
      <path
        d="M10.3 2.8h3.4l.5 2.6 1.9.9 2.3-1.4 2.4 2.4-1.4 2.3.9 1.9 2.6.5v3.4l-2.6.5-.9 1.9 1.4 2.3-2.4 2.4-2.3-1.4-1.9.9-.5 2.6h-3.4l-.5-2.6-1.9-.9-2.3 1.4-2.4-2.4 1.4-2.3-.9-1.9-2.6-.5v-3.4l2.6-.5.9-1.9-1.4-2.3 2.4-2.4 2.3 1.4 1.9-.9z"
        fill="#d8dde6"
        strokeWidth="1.5"
      />
      <circle cx="12" cy="12" r="3.3" fill="#fff" />
    </>
  ),
  back: <path d="M14.5 5.5L8 12l6.5 6.5" fill="none" strokeWidth="2.6" />,
  chevron: <path d="M9.5 5.5L16 12l-6.5 6.5" fill="none" strokeWidth="2.6" />,
  pin: (
    <>
      <path d="M12 13.5v7" fill="none" strokeWidth="2.2" />
      <path d="M8.6 3.5h6.8l-1.2 5 3 3.5H6.8l3-3.5z" fill="#e8584f" />
    </>
  ),
  box: (
    <>
      <rect x="3" y="4.5" width="18" height="5" rx="1.2" fill="#e2c49b" />
      <path d="M4.8 9.5V19a1.5 1.5 0 0 0 1.5 1.5h11.4a1.5 1.5 0 0 0 1.5-1.5V9.5" fill="#f3dfbf" />
      <path d="M9.5 13.5h5" fill="none" />
    </>
  ),
  quill: (
    <>
      <path d="M19.5 3.5C12 4.5 7.5 10 6.5 17.5c4-1 9.5-4.5 13-14z" fill="#fff" />
      <path d="M4 20.5l6-6" fill="none" />
    </>
  ),
}

type Props = { name: IconName; size?: number; className?: string; label?: string }

export function Icon({ name, size = 24, className = '', label }: Props) {
  return (
    <svg
      className={`icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      stroke={INK}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {PATHS[name]}
    </svg>
  )
}
