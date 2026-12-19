import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { DesktopPetMode } from './components/DesktopPetMode.tsx';
import './index.css';

const isPetMode =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('mode') === 'pet';

createRoot(document.getElementById('root')!).render(
  isPetMode ? <DesktopPetMode /> : <App />,
);
