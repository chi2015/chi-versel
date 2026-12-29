import { playGame, rngFrom } from './bot.js';

const players = {
  'Never buys': { groups: [] },
  'Buys everything, keeps $3,000': {},
  'Buys brown, light blue, orange, stations': { groups: ['brown', 'sky', 'orange', 'station'] },
};
const N = Number(process.argv[2] || 2000);
for (const [name, how] of Object.entries(players)) {
  let wins = 0;
  for (let i = 0; i < N; i++) if (playGame(rngFrom(i * 7919 + 1), how).result.won) wins++;
  console.log(`${name.padEnd(42)} ${((100 * wins) / N).toFixed(1)}% wins`);
}
