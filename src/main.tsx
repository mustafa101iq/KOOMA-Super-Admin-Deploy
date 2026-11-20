import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './app/App';
import {AppBoundary} from './shared/ui/AppBoundary';
import './shared/theme/styles.css';
import './shared/theme/presentation.css';
import './shared/theme/mobile-v52.css';
import './shared/theme/polish-v6.css';
import './shared/theme/studio-v7.css';
import './shared/theme/atelier-v8.css';
import './shared/theme/final-v8.1.css';
import './shared/theme/mobile-refinement-v8.2.css';
import './shared/theme/live-api.css';
import './shared/theme/dashboard-home.css';
import './shared/theme/network-monitor.css';
import './shared/theme/integration-fixes.css';
import './shared/theme/login-screen.css';
// Pro design layer for section pages (scoped; excludes login and dashboard). Must stay last.
import './shared/theme/pages-pro.css';
// Central RTL alignment + number/money formatting layer. Must stay after pages-pro.
import './shared/theme/rtl-format.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><AppBoundary><App /></AppBoundary></React.StrictMode>,
);
