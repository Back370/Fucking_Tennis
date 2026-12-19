import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { BrowserRouter } from 'react-router-dom'

import { SettingsProvider } from "./components/scenes/setting/settingProvider";
import { HeadInputProvider } from './recognition/headInput'

createRoot(document.getElementById('root')!).render(
    <BrowserRouter>
        <SettingsProvider>
            <HeadInputProvider>
                <App />
            </HeadInputProvider>
        </SettingsProvider>
    </BrowserRouter>
)
