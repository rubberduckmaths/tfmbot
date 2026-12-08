// main.js -- the page's entry point: error reporting, the UI language and the loading screen, then the
// App (app/app.js), which runs the game.
import { initLang } from './i18n.js';
import { boot, report } from './app/shared.js';
import { App } from './app/app.js';

performance.mark?.('tfm:main');                    // (the app's scripts fetched, parsed and run: app/perf.js)

// problems worth a human look go to the server's anomaly log
// errors that are never ours: wallet in-app browsers poking window.ethereum, browser extensions' runtime.sendMessage,
// Chrome for iOS's own injected scripts (__gCrWeb),
// and the opaque cross-origin "Script error." with no file (our own modules are same-origin, so they always carry one)
const NOT_OURS = /window\.ethereum|ethereum\.selectedAddress|runtime\.sendMessage|__gCrWeb|chrome-extension:|moz-extension:|safari-(web-)?extension:|webkit-masked-url:/;
const foreign = (msg, file) => NOT_OURS.test(String(msg || '') + ' ' + String(file || '')) || (/^Script error\.?$/.test(String(msg || '').trim()) && !file);
// (with the column and the stack: Firefox reports no column, and the bundle's lines are long -- the stack names the method)
addEventListener('error', (e) => { if (!foreign(e.message, e.filename)) report('js-error', `${e.message} @ ${e.filename}:${e.lineno}:${e.colno ?? ''}${e.error?.stack ? '\n' + String(e.error.stack).slice(0, 900) : ''}`); });
addEventListener('unhandledrejection', (e) => { const r = e.reason && (e.reason.stack || e.reason); if (!foreign(r)) report('js-rejection', r); });

// the UI language first (English is built in; any other bundle is one small fetch)
await initLang();
performance.mark?.('tfm:lang');
boot.start();
window.app = new App();
