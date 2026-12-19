// [LOOK2W] the bot strength setting (search sims) for the new AI: 4 .. 512 (1024 once the Mac test shows it still gains).
// SIMS_DEFAULT is the one place the site default lives (server.mjs BOT_SIMS must say the same). Stored under 'sims2':
// the old 'sims' key (128 .. 8192, 4096 by default, for the old AI) is ignored on purpose (owner 12-18)
export const SIMS_OPTIONS = [4, 16, 64, 256, 512];
export const SIMS_DEFAULT = 512;
export const SIMS_KEY = 'sims2';
// a stored / linked value: above the top option or unreadable -> the default; else the nearest option
export function simsOf(v) {
  const n = Math.round(+v);
  if (!Number.isFinite(n) || n < 1 || n > SIMS_OPTIONS[SIMS_OPTIONS.length - 1] * 2) return SIMS_DEFAULT;
  return SIMS_OPTIONS.reduce((b, o) => (Math.abs(Math.log(o / n)) < Math.abs(Math.log(b / n)) ? o : b), SIMS_OPTIONS[0]);
}
