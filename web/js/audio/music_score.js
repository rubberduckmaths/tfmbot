// music_score.js -- the game's music: orchestral pieces rendered in the music session's studio (assets/music/score/,
// AAC ~96 kbps, mastered at -16 LUFS, the index at the front), streamed by recorded_track.js and picked by
// music_player.js. A new piece is its .mp4 plus a line here.
//   stage  barren: early (picked less as the planet greens) / green: late (not before ~30% terraformed) / any
//   w      its weight in the rotation
const P = (title, stage, w) => ({ title, stage, w });
const LIST = {
  'red-horizon': P('Red Horizon', 'any', 1.3),
  'aeolis': P('Aeolis', 'any', 1.3),
  'olympus-mons': P('Olympus Mons', 'any', 1.3),
  'ignition': P('Ignition', 'any', 1.3),
  'callisto': P('Callisto', 'any', 1.3),
  'noctis': P('Noctis', 'any', 1.3),
  'dew-point': P('Dew Point', 'any', 1.3),
};
export const TRACKS = Object.fromEntries(Object.entries(LIST).map(([name, d]) => [name, { name, ...d, rec: `music/score/${name}.mp4` }]));
