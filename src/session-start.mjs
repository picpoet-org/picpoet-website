import { startInitialSession } from './initial-session.mjs';

if (document.visibilityState === 'visible') startInitialSession();
