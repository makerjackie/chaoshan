// Print every era tune's voice lengths (steps) and loop seconds, and each call's sung length.
//   npx tsx tests/tools/era-lengths.ts
import { GENERIC_CALLS, GENERIC_TUNES, callLength, parseSeq } from '../../src/audio/era.ts';

for (const [id, tune] of Object.entries(GENERIC_TUNES)) {
  const lengths = tune.voices.map(voice => `${voice.instrument}:${parseSeq(voice.notes).steps}`);
  const steps = Math.max(...tune.voices.map(voice => parseSeq(voice.notes).steps));
  console.log(id, lengths.join(' '), `${(steps * tune.step).toFixed(1)} s`);
}
for (const [id, call] of Object.entries(GENERIC_CALLS)) console.log(id, `${callLength(call.syllables).toFixed(2)} s`);
