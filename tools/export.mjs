// Export only aggregate fields. No D1 credentials, browser IDs or individual picks.
import {writeFile} from 'node:fs/promises';
const url = new URL(process.argv[2]);
if (url.pathname !== '/v1/fiesta-2026' || url.search || url.hash ||
    (url.protocol !== 'https:' && !['127.0.0.1','localhost'].includes(url.hostname)))
  throw Error('Supply the public poll endpoint');
const response = await fetch(url,{redirect:'error',signal:AbortSignal.timeout(10000)});
if (!response.ok) throw Error('Poll unavailable');
const {poll,Miami,Utah,total,now,closesAt} = await response.json();
if (poll !== 'fiesta-2026' || ![Miami,Utah,total,now,closesAt].every(n=>Number.isSafeInteger(n)&&n>=0)
    || total !== Miami+Utah) throw Error('Invalid totals');
const snapshot = {poll,Miami,Utah,total,asOf:new Date(now*1000).toISOString(),closed:now>=closesAt};
await writeFile('votes.json',JSON.stringify(snapshot,null,2)+'\n',{flag:'wx'});
