import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/plus-jakarta-sans'
import { Movil } from './Movil'
import './movil.css'

if ('serviceWorker' in navigator && import.meta.env.PROD) void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}movil-sw.js`, { scope: `${import.meta.env.BASE_URL}movil` }).catch(() => undefined)
void navigator.storage?.persist?.()
createRoot(document.getElementById('root')!).render(<StrictMode><Movil /></StrictMode>)
