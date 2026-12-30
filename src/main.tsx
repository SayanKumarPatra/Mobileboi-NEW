import {createRoot} from 'react-dom/client';
import './hooks/usePWAInstall.ts';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
