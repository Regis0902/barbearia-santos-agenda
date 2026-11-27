import assert from 'node:assert/strict';
import {toMinutes, toTime, isSlotAvailable, findAvailableStarts} from './src/scheduler.js';
const busy=[{start:toMinutes('09:00'),end:toMinutes('09:40')}];
const base={open:480,close:1140,breakStart:720,breakEnd:780,busy};
assert.equal(toTime(toMinutes('09:40')),'09:40');
assert.equal(isSlotAvailable({...base,start:520,duration:30}),false); // overlaps 09:00–09:40
assert.equal(isSlotAvailable({...base,start:580,duration:60}),true); // 09:40–10:40
assert.equal(isSlotAvailable({...base,start:700,duration:40}),false); // crosses lunch
assert.equal(isSlotAvailable({...base,start:1120,duration:30}),false); // exceeds closing
assert.deepEqual(findAvailableStarts({...base,duration:40,step:10}).slice(0,2),[480,490]);
console.log('Agenda engine: 5 checks passed.');
