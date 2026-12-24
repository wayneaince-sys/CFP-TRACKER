const poll = 'fiesta-2026';
const homepage = 'https://wayneaince-sys.github.io';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const summary = `SELECT id AS poll, miami AS Miami, utah AS Utah,
  miami + utah AS total, closes_at AS closesAt, unixepoch() AS now
  FROM polls WHERE id = ?`;

async function digest(value) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,'0')).join('');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const local = ['localhost','127.0.0.1'].includes(url.hostname);
    const allowed = local ? 'http://' + url.hostname + ':8102' : homepage;
    const origin = request.headers.get('Origin');
    const headers = {
      'Access-Control-Allow-Origin': allowed,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '600',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Vary': 'Origin'
    };
    const reply = (data, status = 200) => Response.json(data, {status, headers});
    if (url.pathname !== '/v1/' + poll) return reply({error:'not_found'},404);
    if (origin && origin !== allowed) return reply({error:'origin'},403);
    if (request.method === 'OPTIONS') return new Response(null,{status:204,headers});
    try {
      const tally = env.DB.prepare(summary).bind(poll);
      if (request.method === 'GET') {
        const counts = await tally.first();
        return counts ? reply(counts) : reply({error:'not_ready'},503);
      }
      if (request.method !== 'POST') return reply({error:'method'},405);
      if (origin !== allowed) return reply({error:'origin'},403);
      if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json')
        return reply({error:'json_required'},415);
      const length = Number(request.headers.get('Content-Length'));
      if (!(length > 0 && length <= 512)) return reply({error:'size'},413);
      const ip = request.headers.get('CF-Connecting-IP') || 'local';
      if (!(await env.VOTES.limit({key:ip})).success) return reply({error:'slow_down'},429);
      const body = await request.json().catch(() => null);
      if (!['Miami','Utah'].includes(body?.team) ||
          typeof body?.voter !== 'string' || !uuid.test(body.voter))
        return reply({error:'invalid_ballot'},400);
      const hash = await digest(poll + ':' + body.voter.toLowerCase());
      const insert = env.DB.prepare(`INSERT INTO ballots(poll,voter_hash,team)
        SELECT id, ?, ? FROM polls WHERE id = ? AND unixepoch() < closes_at
        ON CONFLICT(poll,voter_hash) DO NOTHING`).bind(hash,body.team,poll);
      const choice = env.DB.prepare('SELECT team FROM ballots WHERE poll=? AND voter_hash=?')
        .bind(poll,hash);
      const [, saved, result] = await env.DB.batch([insert, choice, tally]);
      const counts = result.results[0];
      if (!counts) return reply({error:'not_ready'},503);
      const pick = saved.results[0]?.team;
      if (!pick) return reply({...counts,error:'closed'},409);
      return reply({...counts,pick});
    } catch {
      return reply({error:'temporarily_unavailable'},503);
    }
  }
};
