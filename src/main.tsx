import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { DesktopPetMode } from './components/DesktopPetMode.tsx';
import { SwatOverlayMode } from './components/SwatOverlayMode.tsx';
import './index.css';

const mode =
  typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('mode')
    : null;

createRoot(document.getElementById('root')!).render(
  mode === 'swat' ? <SwatOverlayMode /> : mode === 'pet' ? <DesktopPetMode /> : <App />,
);
