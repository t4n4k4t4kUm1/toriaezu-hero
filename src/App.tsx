// アプリのいちばん外側：ログイン前（タイトル・名前の入力）と、ログイン後（Game）を切り替える
import { Game } from './app/Game'
import { isDemo } from './backend'
import { ToastProvider } from './components/Toast'
import { APP_CATCHPHRASE, APP_NAME, APP_VERSION } from './config/app'
import { NameForm } from './features/auth/NameForm'
import { useAuth } from './features/auth/useAuth'
import { CampfireArt } from './features/campfire/CampfireArt'

export default function App() {
  const { state, register, patchProfile } = useAuth()

  return (
    <ToastProvider>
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

        {state.status === 'loading' && <p className="center muted">読み込み中…</p>}
        {state.status === 'error' && (
          <div className="title-error">
            <p className="error">{state.message}</p>
            <button onClick={() => location.reload()}>読み込み直す</button>
          </div>
        )}
        {state.status === 'needsName' && <NameForm onSubmit={register} />}

        {state.status === 'ready' && <Game profile={state.profile} onProfileChange={patchProfile} />}

        {state.status !== 'ready' && <footer className="version">v{APP_VERSION}</footer>}
      </main>
    </ToastProvider>
  )
}

/** デモモードのお知らせ（記録はこの端末だけ・仲間は NPC） */
function DemoBanner() {
  return (
    <div className="demo-banner">
      <strong>デモモード</strong>：記録はこの端末だけ・焚き火の仲間はNPCです
    </div>
  )
}
