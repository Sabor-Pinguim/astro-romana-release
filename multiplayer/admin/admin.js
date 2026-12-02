(() => {
  'use strict';

  const LOCAL = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(location.hostname);
  if (!LOCAL) {
    document.body.replaceChildren();
    return;
  }

  const SERVERS_KEY = 'astro-admin-servers';
  const TOKENS_KEY = 'astro-admin-tokens';

  const $ = sel => document.querySelector(sel);
  const stripEl = $('#server-strip');
  const mainEl = $('#panel-main');
  const emptyEl = $('#panel-empty');
  const toastEl = $('#toast');
  const dialogEl = $('#server-dialog');

  let activeTab = 'overview';
  let selectedId = null;
  const healthCache = new Map();

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { toastEl.hidden = true; }, 3200);
  }

  let memServers = null;
  const memTokens = {};

  function normalizeUrl(raw) {
    let u = String(raw || '').trim();
    if (!u) return '';
    u = u.replace(/^wss:\/\//i, 'https://').replace(/^ws:\/\//i, 'http://');
    if (!/^https?:\/\//i.test(u)) {
      u = /^(localhost|127\.0\.0\.1|\[::1\])/i.test(u) ? `http://${u}` : `https://${u}`;
    }
    return u.replace(/\/ws\/?$/i, '').replace(/\/+$/, '');
  }

  function loadServers() {
    if (memServers) return memServers;
    try {
      const list = JSON.parse(localStorage.getItem(SERVERS_KEY) || '[]');
      if (Array.isArray(list) && list.length) { memServers = list; return list; }
    } catch {}
    const defaults = location.protocol.startsWith('http')
      ? [{ id: 'default', name: 'This Server', url: location.origin }, { id: 'vm-prod', name: 'Production VM', url: 'https://v2.35-193-156-110.sslip.io' }]
      : [{ id: 'vm-prod', name: 'Production VM', url: 'https://v2.35-193-156-110.sslip.io' }, { id: 'default', name: 'Local Dev', url: 'http://localhost:8787' }];
    memServers = defaults;
    return defaults;
  }
  function saveServers(list) {
    memServers = list;
    try { localStorage.setItem(SERVERS_KEY, JSON.stringify(list)); } catch {}
  }

  function loadTokens() {
    try { return { ...memTokens, ...JSON.parse(sessionStorage.getItem(TOKENS_KEY) || '{}') }; } catch { return { ...memTokens }; }
  }
  function saveToken(id, token) {
    if (token) memTokens[id] = token; else delete memTokens[id];
    try {
      const map = JSON.parse(sessionStorage.getItem(TOKENS_KEY) || '{}');
      if (token) map[id] = token; else delete map[id];
      sessionStorage.setItem(TOKENS_KEY, JSON.stringify(map));
    } catch {}
  }

  let servers = loadServers();
  if (!selectedId && servers.length) selectedId = servers[0].id;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  async function api(srv, path, opts = {}) {
    const token = loadTokens()[srv.id] || '';
    const res = await fetch(`${srv.url.replace(/\/$/, '')}${path}`, {
      ...opts,
      headers: {
        ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(opts.headers || {}),
      },
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
    return data;
  }

  async function refreshStrip() {
    await Promise.all(servers.map(async s => {
      try {
        const h = await fetch(`${s.url.replace(/\/$/, '')}/health`).then(r => r.json());
        healthCache.set(s.id, { ok: true, ...h });
      } catch {
        healthCache.set(s.id, { ok: false });
      }
    }));
    stripEl.innerHTML = servers.map(s => {
      const h = healthCache.get(s.id) || { ok: false };
      const sel = s.id === selectedId ? ' is-selected' : '';
      const badge = !h.ok
        ? '<span class="badge badge-err">Offline</span>'
        : h.maintenance
          ? '<span class="badge badge-warn">Maintenance</span>'
          : '<span class="badge badge-ok">Online</span>';
      return `<div class="srv-card${sel}" data-srv="${esc(s.id)}">
        <div class="srv-head"><strong>${esc(s.name)}</strong>${badge}</div>
        <div class="muted">${esc(s.url)}</div>
        <div class="muted">${h.ok ? `v${esc(h.version)} · ${h.rooms} rooms · ${h.online} online` : 'Unreachable'}</div>
      </div>`;
    }).join('');
    stripEl.querySelectorAll('.srv-card').forEach(el => {
      el.addEventListener('click', () => { selectedId = el.dataset.srv; refreshAll(); });
    });
  }

  async function renderTab() {
    const srv = servers.find(s => s.id === selectedId);
    const token = srv ? loadTokens()[srv.id] : '';
    if (!srv || !token) {
      mainEl.hidden = true;
      emptyEl.hidden = false;
      if (srv) {
        emptyEl.innerHTML = `
          <div class="card" style="max-width:440px;margin:0 auto;text-align:left">
            <h2>Authenticate: ${esc(srv.name)}</h2>
            <p class="muted" style="margin-bottom:12px">${esc(srv.url)}</p>
            <form id="inline-token-form" class="inline-form" style="margin-bottom:0">
              <input id="inline-token-input" type="password" placeholder="ADMIN_TOKEN" required style="flex:1">
              <button type="submit" class="btn btn-primary">Connect</button>
              ${servers.length > 1 ? '<button type="button" id="inline-remove-srv" class="btn">Remove</button>' : ''}
            </form>
          </div>`;
        $('#inline-token-form').onsubmit = e => {
          e.preventDefault();
          const val = $('#inline-token-input').value.trim();
          if (!val) return;
          saveToken(srv.id, val);
          refreshAll();
        };
        const remBtn = $('#inline-remove-srv');
        if (remBtn) {
          remBtn.onclick = () => {
            servers = servers.filter(x => x.id !== srv.id);
            saveServers(servers);
            selectedId = servers[0]?.id || null;
            refreshAll();
          };
        }
      } else {
        emptyEl.innerHTML = '<p>Select or add a server above and enter its <code>ADMIN_TOKEN</code> to manage it.</p>';
      }
      return;
    }
    mainEl.hidden = false;
    emptyEl.hidden = true;

    try {
      if (activeTab === 'overview') {
        const d = await api(srv, '/api/admin/overview');
        $('#tab-overview').innerHTML = `
          <div class="grid">
            <div class="stat"><div class="stat-label">Version</div><div class="stat-val">${esc(d.version)}</div></div>
            <div class="stat"><div class="stat-label">Uptime</div><div class="stat-val">${Math.floor(d.uptimeSec / 60)}m ${d.uptimeSec % 60}s</div></div>
            <div class="stat"><div class="stat-label">Active Rooms</div><div class="stat-val">${d.rooms}</div></div>
            <div class="stat"><div class="stat-label">Players Online</div><div class="stat-val">${d.online} / ${d.peers}</div></div>
            <div class="stat"><div class="stat-label">Missions Recorded</div><div class="stat-val">${d.missionsRecorded}</div></div>
            <div class="stat"><div class="stat-label">Active Bans / Events</div><div class="stat-val">${d.activeBans} / ${d.securityEvents}</div></div>
            <div class="stat"><div class="stat-label">Memory (RSS / Heap)</div><div class="stat-val">${d.memory.rssMb} / ${d.memory.heapUsedMb} MB</div></div>
          </div>
          <div class="card">
            <h2>Server Controls</h2>
            <div class="row-actions">
              <button id="btn-maint" class="btn">${d.maintenance ? 'Disable Maintenance Mode' : 'Enable Maintenance Mode'}</button>
              <button id="btn-restart" class="btn btn-danger">Restart Server</button>
              <button id="btn-remove-srv" class="btn">Remove from Panel</button>
            </div>
          </div>`;
        $('#btn-maint').onclick = async () => {
          await api(srv, '/api/admin/maintenance', { method: 'POST', body: JSON.stringify({ enabled: !d.maintenance }) });
          showToast(`Maintenance ${!d.maintenance ? 'enabled' : 'disabled'}`);
          refreshAll();
        };
        $('#btn-restart').onclick = async () => {
          if (!confirm(`Restart ${srv.name}? All active rooms will close.`)) return;
          await api(srv, '/api/admin/restart', { method: 'POST' });
          showToast('Restart requested');
          setTimeout(refreshAll, 2500);
        };
        $('#btn-remove-srv').onclick = () => {
          servers = servers.filter(x => x.id !== srv.id);
          saveServers(servers);
          selectedId = servers[0]?.id || null;
          refreshAll();
        };
      } else if (activeTab === 'rooms') {
        const d = await api(srv, '/api/admin/rooms');
        $('#tab-rooms').innerHTML = `<div class="card"><h2>Active Rooms (${d.rooms.length})</h2>
          ${d.rooms.length ? `<table><thead><tr><th>Code</th><th>Name</th><th>Phase</th><th>Site / Diff</th><th>Players</th><th>Actions</th></tr></thead><tbody>
          ${d.rooms.map(r => `<tr>
            <td><code>${esc(r.code)}</code>${r.isPrivate ? ' <span class="badge badge-warn">Private</span>' : ''}</td>
            <td>${esc(r.name)}</td>
            <td>${esc(r.phase)}</td>
            <td>${esc(r.site || '—')} / ${esc(r.difficulty || '—')}</td>
            <td>${r.peers.map(p => `<div>${esc(p.name || p.seat)} (<code>${esc(p.seat)}</code> · ${esc(p.ip || '?')}) <button class="btn btn-sm" data-kick="${esc(r.code)}:${esc(p.id)}">Kick</button></div>`).join('')}</td>
            <td><button class="btn btn-danger btn-sm" data-close-room="${esc(r.code)}">Close Room</button></td>
          </tr>`).join('')}</tbody></table>` : '<p class="muted">No active rooms.</p>'}</div>`;
        $('#tab-rooms').querySelectorAll('[data-close-room]').forEach(b => {
          b.onclick = async () => { await api(srv, `/api/admin/rooms/${encodeURIComponent(b.dataset.closeRoom)}`, { method: 'DELETE' }); showToast('Room closed'); renderTab(); };
        });
        $('#tab-rooms').querySelectorAll('[data-kick]').forEach(b => {
          b.onclick = async () => {
            const [code, peerId] = b.dataset.kick.split(':');
            await api(srv, `/api/admin/rooms/${encodeURIComponent(code)}/kick`, { method: 'POST', body: JSON.stringify({ peerId }) });
            showToast('Player kicked');
            renderTab();
          };
        });
      } else if (activeTab === 'moderation') {
        const [bansData, filtersData] = await Promise.all([api(srv, '/api/admin/bans'), api(srv, '/api/admin/filters')]);
        $('#tab-moderation').innerHTML = `
          <div class="card">
            <h2>IP Bans (${bansData.bans.length})</h2>
            <form id="ban-form" class="inline-form">
              <input id="ban-ip" placeholder="IP address" required>
              <input id="ban-reason" placeholder="Reason">
              <input id="ban-mins" type="number" placeholder="Minutes (empty = perm)" min="1">
              <button class="btn btn-danger" type="submit">Ban IP</button>
            </form>
            <table><thead><tr><th>IP</th><th>Reason</th><th>Expires</th><th>Action</th></tr></thead><tbody>
              ${bansData.bans.map(b => `<tr><td><code>${esc(b.ip)}</code></td><td>${esc(b.reason || '—')}</td><td>${b.expiresAt ? new Date(b.expiresAt).toLocaleString() : 'Permanent'}</td><td><button class="btn btn-sm" data-unban="${esc(b.ip)}">Unban</button></td></tr>`).join('')}
            </tbody></table>
          </div>
          <div class="card">
            <h2>Custom Filter Words (${filtersData.words.length})</h2>
            <form id="word-form" class="inline-form">
              <input id="word-val" placeholder="Word" required>
              <select id="word-kind"><option value="block">Block</option><option value="allow">Allowlist</option></select>
              <button class="btn btn-primary" type="submit">Add Word</button>
            </form>
            <table><thead><tr><th>Word</th><th>Kind</th><th>Action</th></tr></thead><tbody>
              ${filtersData.words.map(w => `<tr><td><code>${esc(w.word)}</code></td><td>${esc(w.kind)}</td><td><button class="btn btn-sm" data-del-word="${esc(w.word)}">Remove</button></td></tr>`).join('')}
            </tbody></table>
          </div>`;
        $('#ban-form').onsubmit = async e => {
          e.preventDefault();
          await api(srv, '/api/admin/bans', { method: 'POST', body: JSON.stringify({ ip: $('#ban-ip').value, reason: $('#ban-reason').value, minutes: Number($('#ban-mins').value) || null }) });
          showToast('IP banned'); renderTab();
        };
        $('#tab-moderation').querySelectorAll('[data-unban]').forEach(b => {
          b.onclick = async () => { await api(srv, `/api/admin/bans/${encodeURIComponent(b.dataset.unban)}`, { method: 'DELETE' }); showToast('Unbanned'); renderTab(); };
        });
        $('#word-form').onsubmit = async e => {
          e.preventDefault();
          await api(srv, '/api/admin/filters', { method: 'POST', body: JSON.stringify({ word: $('#word-val').value, kind: $('#word-kind').value }) });
          showToast('Filter updated'); renderTab();
        };
        $('#tab-moderation').querySelectorAll('[data-del-word]').forEach(b => {
          b.onclick = async () => { await api(srv, `/api/admin/filters/${encodeURIComponent(b.dataset.delWord)}`, { method: 'DELETE' }); showToast('Word removed'); renderTab(); };
        });
      } else if (activeTab === 'events') {
        const d = await api(srv, '/api/admin/events?limit=80');
        $('#tab-events').innerHTML = `
          <div class="card"><h2>Security &amp; Moderation Events (${d.security.length})</h2>
            <table><thead><tr><th>Time</th><th>Type</th><th>Room / Peer</th><th>IP</th><th>Detail</th></tr></thead><tbody>
            ${d.security.map(ev => `<tr><td>${new Date(ev.createdAt).toLocaleTimeString()}</td><td><code>${esc(ev.type)}</code></td><td>${esc(ev.roomCode || '—')} / ${esc(ev.peerId || '—')}</td><td>${esc(ev.ip || '—')}</td><td>${esc(ev.detail || '')}</td></tr>`).join('')}
            </tbody></table>
          </div>
          <div class="card"><h2>Admin Audit Log (${d.audit.length})</h2>
            <table><thead><tr><th>Time</th><th>Action</th><th>Target</th><th>IP</th><th>Detail</th></tr></thead><tbody>
            ${d.audit.map(ev => `<tr><td>${new Date(ev.createdAt).toLocaleTimeString()}</td><td><code>${esc(ev.action)}</code></td><td>${esc(ev.target || '—')}</td><td>${esc(ev.ip || '—')}</td><td>${esc(ev.detail || '')}</td></tr>`).join('')}
            </tbody></table>
          </div>`;
      } else if (activeTab === 'leaderboard') {
        const d = await api(srv, '/api/admin/leaderboard?limit=50');
        $('#tab-leaderboard').innerHTML = `<div class="card"><h2>Recorded Missions (${d.entries.length})</h2>
          <table><thead><tr><th>ID</th><th>Site / Diff</th><th>Score</th><th>Grade</th><th>Verified</th><th>Players</th><th>Action</th></tr></thead><tbody>
          ${d.entries.map(m => `<tr>
            <td><code>${esc(m.id)}</code></td>
            <td>${esc(m.site)} / ${esc(m.difficulty)}</td>
            <td><strong>${m.teamScore}</strong></td>
            <td>${esc(m.grade)}</td>
            <td>${m.verified ? '<span class="badge badge-ok">Verified</span>' : '<span class="badge badge-warn">Legacy</span>'}</td>
            <td>${(m.players || []).map(p => `${esc(p.playerName)} (${p.score})`).join(', ')}</td>
            <td><button class="btn btn-danger btn-sm" data-del-m="${esc(m.id)}">Delete</button></td>
          </tr>`).join('')}</tbody></table></div>`;
        $('#tab-leaderboard').querySelectorAll('[data-del-m]').forEach(b => {
          b.onclick = async () => { await api(srv, `/api/admin/leaderboard/${encodeURIComponent(b.dataset.delM)}`, { method: 'DELETE' }); showToast('Mission deleted'); renderTab(); };
        });
      }
    } catch (err) {
      if (err.message === 'unauthorized') {
        saveToken(srv.id, '');
        showToast('Invalid ADMIN_TOKEN (401)');
        renderTab();
        return;
      }
      showToast(`Error: ${err.message}`);
    }
  }

  async function refreshAll() {
    await refreshStrip();
    await renderTab();
  }

  document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab, .tab-pane').forEach(el => el.classList.remove('is-active'));
      btn.classList.add('is-active');
      activeTab = btn.dataset.tab;
      $(`#tab-${activeTab}`).classList.add('is-active');
      renderTab();
    });
  });

  $('#btn-add-server').onclick = () => dialogEl.showModal();
  $('#srv-cancel').onclick = () => dialogEl.close();
  $('#btn-refresh').onclick = refreshAll;
  $('#server-form').onsubmit = e => {
    e.preventDefault();
    const name = $('#srv-name').value.trim();
    const url = normalizeUrl($('#srv-url').value);
    if (!url) return;
    const token = $('#srv-token').value.trim();
    const existing = servers.find(s => normalizeUrl(s.url) === url);
    const id = existing ? existing.id : ('srv-' + Date.now().toString(36));
    if (existing) {
      existing.name = name || existing.name;
    } else {
      servers.push({ id, name, url });
    }
    saveServers(servers);
    saveToken(id, token);
    selectedId = id;
    dialogEl.close();
    $('#server-form').reset();
    refreshAll();
  };

  refreshAll();
})();
