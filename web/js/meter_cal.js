// meter_cal.js -- the win-chance meter's display calibration, and the critic it was made for: the server (server.mjs) starts the meter only with that
// very file, so a new critic without a new fit shows no meter instead of a wrong one (12-24: a first fit had read an older critic by mistake).
// shown = sigmoid(a + b * logit(raw)); [last generation, a, b]; own turns only (csrc/winpd.c; fit: tools/mcal9)
// [MCAL9 12-24] c000993: 334 games against the new AI, 19,887 turns. Out of sample, by game: log loss 0.321 v 0.354 for the meter before it as
// shown (-0.032 [-0.066, +0.003]); generations 1-6 clearly better, the last ones level
export const METER_CRITIC = '308abf78989fc6ebdca72d5bb71d18ec';
export const METER_CAL = [[3, -0.4545, 0.9039], [6, -0.1347, 0.9636], [9, 0.118, 0.8832], [Infinity, 0.1908, 0.8572]];
