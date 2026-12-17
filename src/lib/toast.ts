// 画面の下にふわっと出る、短いお知らせ（トースト）の呼び出し口
import { createContext, useContext } from 'react'

export type ToastKind = 'info' | 'success' | 'error'
export type ShowToast = (text: string, kind?: ToastKind) => void

export const ToastContext = createContext<ShowToast>(() => {})

/** 例：const toast = useToast(); toast('予約しました', 'success') */
export function useToast(): ShowToast {
  return useContext(ToastContext)
}
