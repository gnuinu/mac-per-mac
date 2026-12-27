import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { applyLang, t } from './i18n';
import './styles/tokens.css';
import './styles/reset.css';

const container = document.getElementById('root');
if (!container) throw new Error('#root를 찾지 못했습니다');

applyLang(t('빅맥계산기'));
createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
