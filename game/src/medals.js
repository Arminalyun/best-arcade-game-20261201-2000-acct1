// Medals: progression earned from real game events only. Each medal is one
// { id, name, hint, test } — test reads plain game state, so an award is
// deterministic: the same run always earns the same medals, and a staged
// screenshot always shows the same medal count. Medals are sticky: once a
// run earns one it stays earned for that run, even when the condition that
// earned it (grazes in one wave, a flawless wave) later stops holding.
export const MEDALS = [
  { id: 'first-graze', name: 'FIRST GRAZE', hint: 'Graze an enemy', test: (s) => s.grazes >= 1 },
  { id: 'chain-5', name: 'CHAIN x5', hint: 'Reach a x5 chain', test: (s) => s.bestCombo >= 5 },
  { id: 'chain-10', name: 'CHAIN x10', hint: 'Reach a x10 chain', test: (s) => s.bestCombo >= 10 },
  { id: 'wave-3', name: 'WAVE 3 CLEARED', hint: 'Clear wave 3', test: (s) => s.waveCleared >= 3 },
  { id: 'wave-5', name: 'WAVE 5 CLEARED', hint: 'Clear wave 5', test: (s) => s.waveCleared >= 5 },
  { id: 'wave-8', name: 'WAVE 8 CLEARED', hint: 'Clear wave 8', test: (s) => s.waveCleared >= 8 },
  { id: 'kills-25', name: '25 KILLS', hint: 'Destroy 25 enemies', test: (s) => s.kills >= 25 },
  { id: 'kills-50', name: '50 KILLS', hint: 'Destroy 50 enemies', test: (s) => s.kills >= 50 },
  { id: 'kills-100', name: '100 KILLS', hint: 'Destroy 100 enemies', test: (s) => s.kills >= 100 },
  { id: 'flawless', name: 'FLAWLESS WAVE', hint: 'Clear a wave without damage', test: (s) => s.flawlessWaves >= 1 },
  { id: 'graze-master', name: 'GRAZE MASTER', hint: '10 grazes in one wave', test: (s) => s.grazesThisWave >= 10 },
  { id: 'split-breaker', name: 'SPLIT BREAKER', hint: 'Split 10 splitters', test: (s) => s.splits >= 10 },
  { id: 'dash-save', name: 'DASH SAVE', hint: 'Dash through an enemy', test: (s) => s.dashSaves >= 1 },
];

/** Award every medal whose test now passes; return the newly earned ones. */
export function checkMedals(state) {
  const fresh = [];
  for (const medal of MEDALS) {
    if (!state.medals.includes(medal.id) && medal.test(state)) {
      state.medals.push(medal.id);
      fresh.push(medal);
    }
  }
  return fresh;
}

/** The earned medal objects, in the order they were won. */
export function earnedMedals(state) {
  return MEDALS.filter((medal) => state.medals.includes(medal.id));
}
