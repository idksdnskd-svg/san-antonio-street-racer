'use strict';
// Multiplayer for the public website, where there is no game server. Players connect straight to each other (WebRTC, through PeerJS).
// The first player in a room hosts it: everyone sends the host their "here I am" note and the host passes them on. If the host leaves, somebody else takes over.
// It offers the same calls as claude.ai's room, so net.js does not need to know which one it is using
window.p2p = (() => {
  const QUIET = 25000; // a phone can be silent for many seconds while it builds a store. Only after this long is somebody really gone
  const MOST = 16, PREFIX = 'sa-street-racer-1-', me = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join(''), oops = code => Object.assign(new Error(code), {code}), wait = ms => new Promise(r => setTimeout(r, ms));
  const fair = s => { try { return s && typeof s === 'object' && !Array.isArray(s) && JSON.stringify(s).length < 4096; } catch { return false; } }, label = v => typeof v === 'string' && /^[0-9a-f]{16}$/.test(v);
  function open(id) { return new Promise((yes, no) => { const p = new Peer(id, {debug: 0, ...(window.PEER_OPTIONS || {})}), t = setTimeout(() => { p.destroy(); no(oops('upstream_error')); }, 12000); p.once('open', () => { clearTimeout(t); yes(p); }); p.once('error', e => { clearTimeout(t); p.destroy(); no(oops(e.type)); }); }); }
  async function enter(room) { // one named room, or limit_reached when it is full
    const id = PREFIX + room, notes = new Map([[me, {s: {}, at: 0}]]), hearers = new Set(), lines = new Map(); let hostId = '', mine = {}, peer = null, host = null, closed = false, told = 0, due = 0, sent = 0, heard = 0, ticked = performance.now(), shown = 0, failed = 0, moving = false; const fresh = new Set();
    const peers = () => [...notes].map(([k, n]) => n.peer?.presence === n.s ? n.peer : n.peer = {peer: k, by: null, isMe: k === me, sameTab: k === me, kind: 'viewer', guest: false, presence: n.s});
    const show = () => { if (shown) return; shown = setTimeout(() => { shown = 0; if (closed) return; const list = peers(); for (const f of hearers) f.fn({peers: list, joined: [], left: [], updated: []}); }, 16); };
    const put = (k, s) => { if (k === me) return; notes.set(k, {s, at: performance.now()}); show(); }, drop = k => { if (k !== me && notes.delete(k)) show(); };
    const relay = force => { const now = performance.now(); if (!lines.size || (!force && now - told < 50) || (!fresh.size && now - told < 1500)) return; told = now; const list = [...fresh].filter(k => notes.has(k)).map(k => [k, notes.get(k).s]); fresh.clear(); for (const [c, l] of lines) if (l.id && c.open) c.send({t: 'all', l: list.filter(q => q[0] !== l.id)}); };
    const everyone = m => { for (const [c, l] of lines) if (l.id && c.open) c.send(m); };
    function accept(c) { // the host's side of one player's connection
      const l = {id: null, at: performance.now(), n: 0, since: 0}; lines.set(c, l); const gone = () => { if (!lines.delete(c)) return; if (l.id) { drop(l.id); everyone({t: 'bye', id: l.id}); } }; c.on('close', gone); c.on('error', gone);
      c.on('data', m => { const now = performance.now(); if (closed || !m || typeof m !== 'object') return; l.at = now; if (now - l.since > 1000) { l.since = now; l.n = 0; } if (++l.n > 60) return;
        if (m.t === 'hi' && !l.id) { if (!label(m.id) || m.id === me) return c.close(); const old = [...lines].find(([, q]) => q.id === m.id); if (old) { if (now - old[1].at < 3000) return c.close(); lines.delete(old[0]); old[0].close(); } // the same player, back after a hiccup: the new line replaces the dead one
         if ([...lines.values()].filter(q => q.id).length >= MOST - 1) { c.send({t: 'full'}); setTimeout(() => c.close(), 400); return; } l.id = m.id; c.send({t: 'in', me, l: [...notes].map(([k, n]) => [k, n.s])}); }
        if (l.id && (m.t === 'hi' || m.t === 'me') && fair(m.s)) { put(l.id, m.s); fresh.add(l.id); relay(); } });
    }
    async function asHost() { const p = await open(id); if (closed) { p.destroy(); return; } peer = p; host = null; p.on('connection', accept); p.on('disconnected', () => { if (!closed && !p.destroyed) setTimeout(() => { if (!closed && !p.destroyed && p.disconnected) p.reconnect(); }, 2000); }); p.on('error', () => {}); }
    async function asGuest() { const p = await open(); if (closed) { p.destroy(); return; } try { await new Promise((yes, no) => {
        const c = p.connect(id, {reliable: true, serialization: 'json'}), t = setTimeout(() => no(oops('upstream_error')), 12000), stop = e => { clearTimeout(t); no(e); }; p.on('error', e => stop(oops(e.type))); c.on('open', () => c.send({t: 'hi', id: me, s: mine})); c.on('close', () => { stop(oops('peer-unavailable')); if (host === c) lost(); });
        c.on('data', m => { if (closed || !m || typeof m !== 'object') return; heard = performance.now(); if (m.t === 'end') { drop(hostId); return lost(); } if (m.t === 'full') return stop(oops('limit_reached')); if (m.t === 'in') { if (label(m.me)) hostId = m.me; clearTimeout(t); peer = p; host = c; yes(); } if ((m.t === 'in' || m.t === 'all') && Array.isArray(m.l)) for (const q of m.l.slice(0, MOST)) if (Array.isArray(q) && label(q[0]) && fair(q[1]) && (notes.has(q[0]) || notes.size < MOST)) put(q[0], q[1]); if (m.t === 'bye' && label(m.id)) drop(m.id); }); }); } catch (e) { p.destroy(); throw e; } }
    async function settle() { // try to host first: if the room is taken the answer is instant, while looking for a host who is not there takes seconds
      for (let i = 0; i < 6 && !closed; i++) { try { return await asHost(); } catch (e) { if (e.code !== 'unavailable-id') { if (i > 1) break; await wait(400); continue; } } try { return await asGuest(); } catch (e) { if (e.code === 'limit_reached') throw e; await wait(200 + Math.random() * 600); } } throw oops('upstream_error');
    }
    async function lost() { if (closed || moving) return; moving = true; host = null; const old = peer; peer = null; old?.destroy(); await wait(100 + Math.random() * 900); try { await settle(); const now = performance.now(); for (const [k, n] of notes) if (k !== me) n.at = now; } catch { if (!closed) { const l = [...hearers]; leave(); for (const f of l) f.bad?.({code: 'revoked'}); } } moving = false; }
    const beat = setInterval(() => { const now = performance.now(), froze = now - ticked - 500; ticked = now; if (closed) return;
      if (froze > 1000) { heard += froze; for (const l of lines.values()) l.at += froze; for (const n of notes.values()) n.at += froze; } // this page was the one standing still, so nobody else is to blame for the silence
      if (host) { if (now - heard > QUIET) return lost(); if (now - sent > 1500) flush(); } else if (peer) { if (now - sent > 1500) flush(); for (const [c, l] of [...lines]) if (now - l.at > QUIET) c.close(); relay(true); } for (const [k, n] of notes) if (k !== me && now - n.at > QUIET + 3000) drop(k); }, 500);
    const flush = () => { sent = performance.now(); due = 0; if (host?.open) host.send({t: 'me', s: mine}); else if (peer) { fresh.add(me); relay(true); } };
    function leave(now) { if (closed) return; if (!host && peer) everyone({t: 'end'}); closed = true; clearInterval(beat); hearers.clear(); const p = peer; if (now?.type) p?.destroy(); else setTimeout(() => p?.destroy(), 150); }
    await settle(); addEventListener('pagehide', leave);
    return {name: room, async presence(patch) { if (closed) throw oops('revoked'); const next = {...mine}; for (const k in patch) if (patch[k] === null) delete next[k]; else next[k] = patch[k]; mine = JSON.parse(JSON.stringify(next)); notes.set(me, {s: mine, at: 0}); if (!due) due = setTimeout(flush, 45); }, peers, onPeers(fn, bad) { const f = {fn, bad}; hearers.add(f); show(); return () => hearers.delete(f); }, connected: () => !closed && (!!host || !!peer), async leave() { leave(); }};
  }
  async function join(name) { if (typeof Peer === 'undefined') throw oops('upstream_error'); if (name !== 'city') return enter(name); for (let i = 1; ; i++) try { return await enter('city-' + i); } catch (e) { if (e.code !== 'limit_reached' || i > 7) throw e; } } // a full open city spills into the next one
  return {join};
})();
