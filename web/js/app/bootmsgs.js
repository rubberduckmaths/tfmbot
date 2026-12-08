// bootmsgs.js -- things the loading screen says while the engine wakes up.
// The lines live in the language bundles ("boot.msgs" in web/i18n/<lang>.json).
import { tl } from '../i18n.js';
export const bootMessages = (tut) => tl(tut ? 'tut.boot.msgs' : 'boot.msgs');
