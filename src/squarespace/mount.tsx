import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { App } from '../App';

const HOST_ID = 'no-attitude-checkin-sqsp';
const TEMPLATE_ID = 'naci-sqsp-css';
const MOUNT_ID = 'naci-sqsp-root';

function mountCheckInApp(): void {
  const host = document.getElementById(HOST_ID);
  if (!host || host.dataset.mounted === '1') return;

  const shadowRoot = host.shadowRoot || host.attachShadow({ mode: 'open' });
  shadowRoot.innerHTML = '';

  const cssTemplate = document.getElementById(TEMPLATE_ID) as HTMLTemplateElement | null;
  if (cssTemplate) {
    shadowRoot.appendChild(cssTemplate.content.cloneNode(true));
  }

  const mountEl = document.createElement('div');
  mountEl.id = MOUNT_ID;
  shadowRoot.appendChild(mountEl);

  host.dataset.mounted = '1';

  createRoot(mountEl).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountCheckInApp, { once: true });
} else {
  mountCheckInApp();
}
