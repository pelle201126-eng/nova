import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import { registerWorker } from './lib/push'
import { loadAll } from './store/data'

loadAll().catch((e) => {
  console.error(e)
  document.getElementById('root')!.textContent = 'NOVA kunde inte öppna lagringen i webbläsaren. Stäng privat läge eller prova en annan webbläsare.'
})
createRoot(document.getElementById('root')!).render(<App />)
registerWorker()
