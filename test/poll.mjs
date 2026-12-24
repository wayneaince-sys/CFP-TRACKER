// Run against a disposable, open LOCAL D1 poll only. Adds two test ballots.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const api = 'http://127.0.0.1:8787/v1/fiesta-2026';
const origin = 'http://127.0.0.1:8102';
const send = (team,voter,site=origin) => fetch(api,{
  method:'POST',headers:{Origin:site,'Content-Type':'application/json'},
  body:JSON.stringify({team,voter})
});
const read = async () => {
  const response = await fetch(api);
  assert.equal(response.status,200);
  const data = await response.json();
  assert.deepEqual(Object.keys(data).sort(),['Miami','Utah','closesAt','now','poll','total']);
  assert.equal(data.total,data.Miami+data.Utah);
  return data;
};
const before = await read();
const a = randomUUID(), b = randomUUID();
if (process.argv.includes('--closed')) {
  assert.ok(before.now >= before.closesAt);
  assert.equal((await send('Miami',a)).status,409);
  assert.equal((await read()).total,before.total);
  console.log('PASS: closed poll rejects new votes and preserves readable totals');
} else {
  assert.equal(before.closesAt,Date.parse('2026-12-30T19:30:00-05:00')/1000);
  assert.ok(before.now < before.closesAt);
  const pre = await fetch(api,{method:'OPTIONS',headers:{Origin:origin}});
  assert.equal(pre.status,204);
  assert.equal(pre.headers.get('Access-Control-Allow-Origin'),origin);
  assert.equal((await send('Utah',a,'https://example.org')).status,403);
  assert.equal((await send('Other',a)).status,400);
  assert.equal((await send('Miami','invalid')).status,400);
  const responses = await Promise.all(Array.from({length:8},()=>send('Miami',a)).concat(send('Utah',b)));
  for(const response of responses) assert.equal(response.status,200);
  const repeat = await send('Utah',a);
  assert.equal((await repeat.json()).pick,'Miami');
  const after = await read();
  assert.equal(after.Miami,before.Miami+1);
  assert.equal(after.Utah,before.Utah+1);
  assert.equal(after.total,before.total+2);
  console.log('PASS: cutoff, origin, validation, concurrent retries, immutable pick, counts, public fields');
}
