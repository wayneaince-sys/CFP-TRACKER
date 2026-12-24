(() => {
  // Set only the public Worker origin after provisioning. Never embed credentials.
  const production = 'https://big-sarge-fiesta-poll.big-sarge-polls.workers.dev';
  const local = ['127.0.0.1','localhost'].includes(location.hostname);
  const origin = local ? 'http://' + location.hostname + ':8787' : production;
  const status = document.querySelector('#status');
  if (!origin || location.protocol === 'file:') {
    status.textContent = 'Preview only. Public voting is not connected.';
    return;
  }
  const api = origin + '/v1/fiesta-2026';
  const key = 'big-sarge:fiesta:2026:public:v2:' + origin;
  const buttons = Array.from(document.querySelectorAll('.buttons button'));
  const outputs = document.querySelectorAll('.result output');
  const teams = buttons.map(b => b.value);
  let voter, pick, tally, busy = false, reading = false, notice = '', timer;
  const closed = () => tally && tally.now >= tally.closesAt;

  // Coordinate brand-new tabs before creating the shared browser identifier.
  function identify() {
    const id = localStorage.getItem(key) || crypto.randomUUID();
    localStorage.setItem(key,id);
    voter = localStorage.getItem(key);
    pick = localStorage.getItem(key + ':' + voter);
    if (!teams.includes(pick)) pick = null;
  }
  function render() {
    buttons.forEach((b,i) => {
      b.disabled = !!(!voter || !tally || closed() || pick || busy);
      b.setAttribute('aria-pressed',String(b.value === pick));
      if (!tally) return;
      const count = tally[b.value];
      const miami = tally.total ? Math.round(1000*tally.Miami/tally.total) : 0;
      const pct = !tally.total ? 0 : (i ? 1000-miami : miami)/10;
      outputs[i].textContent = count.toLocaleString() + (count === 1 ? ' vote' : ' votes') + ' · ' + pct + '%';
      document.getElementById(b.value).style.width = pct + '%';
    });
    const label = tally ? tally.total.toLocaleString() + (tally.total === 1 ? ' vote' : ' votes') : '';
    const message = busy ? 'Submitting…' : notice || (closed() ? 'Final results' :
      !voter ? 'Enable browser storage to vote.' : pick ? 'Your pick: ' + pick : 'One pick per browser');
    status.textContent = [label,message].filter(Boolean).join(' · ');
    if (closed()) {
      clearTimeout(timer);
      document.querySelector('#deadline').textContent = 'Voting closed at kickoff.';
    }
  }
  async function request(team) {
    const options = {cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(9000)};
    if (team) Object.assign(options,{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({team,voter})
    });
    const res = await fetch(api,options);
    if (res.status === 429) throw new Error('limited');
    const data = await res.json();
    if ((!res.ok && !(res.status === 409 && data.error === 'closed')) ||
        data.poll !== 'fiesta-2026' || ![data.Miami,data.Utah,data.total,data.now,data.closesAt]
          .every(n => Number.isSafeInteger(n) && n >= 0) ||
        data.Miami + data.Utah !== data.total || (team && res.ok && !teams.includes(data.pick)))
      throw new Error('unavailable');
    return data;
  }
  function schedule() {
    clearTimeout(timer);
    if (!closed() && !document.hidden) {
      const remaining = tally ? (tally.closesAt - tally.now)*1000 : 15000;
      timer = setTimeout(refresh, Math.max(1000,Math.min(15000,remaining)));
    }
  }
  async function refresh() {
    if (reading || busy || closed() || document.hidden) return;
    reading = true;
    try {
      const data = await request();
      if (!busy && (!tally || data.total >= tally.total)) tally = data;
      if (notice.startsWith('Results') || closed()) notice = '';
    } catch {
      if (!busy && !closed() && !notice) notice = 'Results unavailable. Retrying…';
    } finally {
      reading = false;
      render();
      schedule();
    }
  }
  async function vote(team) {
    if (busy || pick || !voter || !tally || closed()) return;
    busy = true;
    notice = '';
    render();
    try {
      tally = await request(team);
      if (tally.pick) {
        pick = tally.pick;
        try { localStorage.setItem(key + ':' + voter,pick); } catch { /* D1 still holds the vote. */ }
      }
    } catch (error) {
      notice = error.message === 'limited' ? 'Please wait a minute before retrying.' :
        'Vote not confirmed. Retry your pick safely.';
    } finally {
      busy = false;
      render();
      schedule();
    }
  }
  buttons.forEach(b => b.addEventListener('click',() => vote(b.value)));
  window.addEventListener('storage',e => {
    if (e.key === key + ':' + voter && teams.includes(e.newValue)) {
      pick = e.newValue;
      notice = '';
      render();
      refresh();
    }
  });
  document.addEventListener('visibilitychange',() => document.hidden ? clearTimeout(timer) : refresh());
  async function start() {
    try {
      if (navigator.locks) await navigator.locks.request(key,identify);
      else identify();
    } catch { voter = null; }
    await refresh();
  }
  start();
})();
