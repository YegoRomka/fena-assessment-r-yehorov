import '#common/styles/app.css';
import '#common/i18n/i18n.ts';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from '#app/app.tsx';
import { setCustomerEmailSource } from '#common/api/http-client.ts';
import { useCustomerSessionStore } from '#modules/customers/customers.store.ts';

setCustomerEmailSource(() => useCustomerSessionStore.getState().email);

const root = document.getElementById('root');

if (!root) {
  throw new Error('Root element not found');
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
