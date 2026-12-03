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
  let prefillBan = null;
  let inspectedChatRoom = null;
  let gmDisplayName = 'GM';
  const lbFilter = { difficulty: 'all', players: 'all', site: 'all' };
  const supFilter = { status: 'all', screen: 'all', bugType: 'all' };

  const ANTICHEAT_TYPES = new Set(['pose-anomaly', 'exp-anomaly']);
  const MODERATION_TYPES = new Set(['name-blocked', 'room-name-blocked', 'chat-censored']);
  const eventsState = {
    category: 'all', // 'all' | 'anticheat' | 'moderation' | 'other'
    type: 'all',
    room: 'all',
    query: '',
    groupBy: 'room', // 'room' | 'type' | 'flat'
    auditQuery: '',
    flatLimit: 50,
  };
  let lastEventsData = { security: [], audit: [] };

  function eventCategory(type) {
    if (ANTICHEAT_TYPES.has(type)) return 'anticheat';
    if (MODERATION_TYPES.has(type)) return 'moderation';
    return 'other';
  }
  function eventBadge(type, count = null) {
    const cat = eventCategory(type);
    const cls = cat === 'anticheat' ? 'badge-err' : cat === 'moderation' ? 'badge-warn' : 'badge-muted';
    return `<span class="badge ${cls}">${esc(type)}${count != null ? ` ×${count}` : ''}</span>`;
  }
  function fmtTime(ts) {
    if (!ts) return '—';
    const d = new Date(ts);
    const sameDay = d.toDateString() === new Date().toDateString();
    return sameDay ? d.toLocaleTimeString() : `${d.toLocaleDateString()} ${d.toLocaleTimeString()}`;
  }
  function switchTab(tab) {
    document.querySelectorAll('.tab, .tab-pane').forEach(el => el.classList.remove('is-active'));
    const btn = document.querySelector(`.tab[data-tab="${tab}"]`);
    if (btn) btn.classList.add('is-active');
    activeTab = tab;
    $(`#tab-${activeTab}`)?.classList.add('is-active');
    renderTab();
  }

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
        if (inspectedChatRoom && !d.rooms.some(r => r.code === inspectedChatRoom)) {
          inspectedChatRoom = null;
        }
        $('#tab-rooms').innerHTML = `<div class="card"><h2>Active Rooms (${d.rooms.length})</h2>
          ${d.rooms.length ? `<table><thead><tr><th>Code</th><th>Name</th><th>Phase</th><th>Site / Diff</th><th>Players</th><th>Actions</th></tr></thead><tbody>
          ${d.rooms.map(r => `<tr>
            <td><code>${esc(r.code)}</code>${r.isPrivate ? ' <span class="badge badge-warn">Private</span>' : ''}</td>
            <td>${esc(r.name)}</td>
            <td>${esc(r.phase)}</td>
            <td>${esc(r.site || '—')} / ${esc(r.difficulty || '—')}</td>
            <td>${r.peers.map(p => `<div>${esc(p.name || p.seat)} (<code>${esc(p.seat)}</code> · ${esc(p.ip || '?')}) <button class="btn btn-sm" data-kick="${esc(r.code)}:${esc(p.id)}">Kick</button></div>`).join('')}</td>
            <td><div class="row-actions">
              <button class="btn btn-sm" data-view-chat="${esc(r.code)}">Chat (${r.chatCount ?? 0})</button>
              <button class="btn btn-danger btn-sm" data-close-room="${esc(r.code)}">Close Room</button>
            </div></td>
          </tr>`).join('')}</tbody></table>` : '<p class="muted">No active rooms.</p>'}</div>
          <div id="room-chat-host"></div>`;

        const loadRoomChat = async code => {
          const host = $('#room-chat-host');
          if (!host) return;
          if (!code) { host.innerHTML = ''; return; }
          try {
            const chatData = await api(srv, `/api/admin/rooms/${encodeURIComponent(code)}/chat`);
            const msgs = chatData.messages || [];
            host.innerHTML = `
              <div class="card">
                <div class="ev-head">
                  <h2>Room Chat · <code>${esc(chatData.code)}</code> (${esc(chatData.name)})</h2>
                  <div class="row-actions">
                    <button type="button" id="btn-chat-refresh" class="btn btn-sm">Refresh ↻</button>
                    <button type="button" id="btn-chat-close" class="btn btn-sm">Close</button>
                  </div>
                </div>
                <div id="adm-chat-list" class="adm-chat-list">
                  ${msgs.length ? msgs.map(m => `
                    <div class="adm-chat-msg${m.gm ? ' is-gm' : ''}">
                      <div class="adm-chat-head">
                        <span class="muted nowrap">${esc(fmtTime(m.ts))}</span>
                        ${m.gm ? '<span class="badge badge-warn">GM</span>' : `<code>${esc(m.seat || '—')}</code>`}
                        <strong>${esc(m.name || m.seat || 'Player')}</strong>
                        ${m.censored ? '<span class="badge badge-err">Censored</span>' : ''}
                      </div>
                      <div class="adm-chat-text">${esc(m.text)}</div>
                    </div>`).join('') : '<p class="muted">No messages in this room yet.</p>'}
                </div>
                <form id="gm-chat-form" class="inline-form" style="margin:12px 0 0">
                  <input id="gm-chat-name" value="${esc(gmDisplayName)}" placeholder="GM" maxlength="20" style="width:140px" aria-label="GM display name">
                  <input id="gm-chat-text" placeholder="Send a message to room ${esc(chatData.code)} as GM…" maxlength="200" required style="flex:1;min-width:220px">
                  <button type="submit" class="btn btn-primary">Send as GM</button>
                </form>
              </div>`;
            const listEl = $('#adm-chat-list');
            if (listEl) listEl.scrollTop = listEl.scrollHeight;
            $('#btn-chat-refresh').onclick = () => loadRoomChat(code);
            $('#btn-chat-close').onclick = () => { inspectedChatRoom = null; host.innerHTML = ''; };
            $('#gm-chat-name').oninput = e => { gmDisplayName = e.target.value; };
            $('#gm-chat-form').onsubmit = async e => {
              e.preventDefault();
              const text = $('#gm-chat-text').value.trim();
              const name = $('#gm-chat-name').value.trim() || 'GM';
              if (!text) return;
              gmDisplayName = name;
              await api(srv, `/api/admin/rooms/${encodeURIComponent(code)}/chat`, {
                method: 'POST',
                body: JSON.stringify({ text, name }),
              });
              showToast(`GM message sent to ${code}`);
              await loadRoomChat(code);
              const badgeBtn = $('#tab-rooms')?.querySelector(`[data-view-chat="${CSS.escape(code)}"]`);
              if (badgeBtn) {
                const count = $('#adm-chat-list')?.querySelectorAll('.adm-chat-msg').length ?? 0;
                badgeBtn.textContent = `Chat (${count})`;
              }
              $('#gm-chat-text')?.focus();
            };
          } catch (err) {
            showToast(`Chat error: ${err.message}`);
            inspectedChatRoom = null;
            host.innerHTML = '';
          }
        };

        $('#tab-rooms').querySelectorAll('[data-view-chat]').forEach(b => {
          b.onclick = () => {
            inspectedChatRoom = b.dataset.viewChat;
            loadRoomChat(inspectedChatRoom);
          };
        });
        $('#tab-rooms').querySelectorAll('[data-close-room]').forEach(b => {
          b.onclick = async () => {
            if (inspectedChatRoom === b.dataset.closeRoom) inspectedChatRoom = null;
            await api(srv, `/api/admin/rooms/${encodeURIComponent(b.dataset.closeRoom)}`, { method: 'DELETE' });
            showToast('Room closed');
            renderTab();
          };
        });
        $('#tab-rooms').querySelectorAll('[data-kick]').forEach(b => {
          b.onclick = async () => {
            const [code, peerId] = b.dataset.kick.split(':');
            await api(srv, `/api/admin/rooms/${encodeURIComponent(code)}/kick`, { method: 'POST', body: JSON.stringify({ peerId }) });
            showToast('Player kicked');
            renderTab();
          };
        });
        if (inspectedChatRoom) await loadRoomChat(inspectedChatRoom);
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
        if (prefillBan) {
          $('#ban-ip').value = prefillBan.ip || '';
          $('#ban-reason').value = prefillBan.reason || '';
          prefillBan = null;
          $('#ban-mins').focus();
        }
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
        lastEventsData = await api(srv, '/api/admin/events?limit=200');
        renderEventsPane();
      } else if (activeTab === 'leaderboard') {
        const qs = new URLSearchParams({ limit: '100', difficulty: lbFilter.difficulty, players: lbFilter.players, site: lbFilter.site });
        const d = await api(srv, `/api/admin/leaderboard?${qs}`);
        $('#tab-leaderboard').innerHTML = `<div class="card">
          <div class="ev-head">
            <h2>Recorded Missions (${d.entries.length})</h2>
            <div class="ev-filters">
              <select id="adm-lb-diff" aria-label="Filter by difficulty">
                <option value="all"${lbFilter.difficulty === 'all' ? ' selected' : ''}>All difficulties</option>
                <option value="easy"${lbFilter.difficulty === 'easy' ? ' selected' : ''}>Easy</option>
                <option value="normal"${lbFilter.difficulty === 'normal' ? ' selected' : ''}>Normal</option>
                <option value="hard"${lbFilter.difficulty === 'hard' ? ' selected' : ''}>Hard</option>
              </select>
              <select id="adm-lb-players" aria-label="Filter by player count">
                <option value="all"${lbFilter.players === 'all' ? ' selected' : ''}>All sizes</option>
                <option value="1"${lbFilter.players === '1' ? ' selected' : ''}>1 player</option>
                <option value="2"${lbFilter.players === '2' ? ' selected' : ''}>2 players</option>
                <option value="3"${lbFilter.players === '3' ? ' selected' : ''}>3 players</option>
                <option value="4"${lbFilter.players === '4' ? ' selected' : ''}>4 players</option>
              </select>
              <select id="adm-lb-site" aria-label="Filter by site">
                <option value="all"${lbFilter.site === 'all' ? ' selected' : ''}>All sites</option>
                <option value="jezero"${lbFilter.site === 'jezero' ? ' selected' : ''}>Jezero</option>
                <option value="gale"${lbFilter.site === 'gale' ? ' selected' : ''}>Gale</option>
              </select>
            </div>
          </div>
          ${d.entries.length ? `<table><thead><tr><th>#</th><th>ID</th><th>Site / Diff</th><th>Size</th><th>Score</th><th>Grade</th><th>Verified</th><th>Players</th><th>Action</th></tr></thead><tbody>
          ${d.entries.map((m, idx) => `<tr>
            <td class="muted">${idx + 1}</td>
            <td><code>${esc(m.id)}</code></td>
            <td>${esc(m.site)} / ${esc(m.difficulty)}</td>
            <td><code>${m.playerCount || (m.players || []).length}P</code></td>
            <td><strong>${m.teamScore}</strong></td>
            <td>${esc(m.grade)}</td>
            <td>${m.verified ? '<span class="badge badge-ok">Verified</span>' : '<span class="badge badge-warn">Legacy</span>'}</td>
            <td>${(m.players || []).map(p => `${esc(p.playerName)} (${p.score})${p.stranded ? ' <span class="badge badge-err">Stranded</span>' : ''}`).join(', ')}</td>
            <td><button class="btn btn-danger btn-sm" data-del-m="${esc(m.id)}">Delete</button></td>
          </tr>`).join('')}</tbody></table>` : '<p class="muted">No missions match these filters.</p>'}</div>`;
        $('#adm-lb-diff').onchange = e => { lbFilter.difficulty = e.target.value; renderTab(); };
        $('#adm-lb-players').onchange = e => { lbFilter.players = e.target.value; renderTab(); };
        $('#adm-lb-site').onchange = e => { lbFilter.site = e.target.value; renderTab(); };
        $('#tab-leaderboard').querySelectorAll('[data-del-m]').forEach(b => {
          b.onclick = async () => { await api(srv, `/api/admin/leaderboard/${encodeURIComponent(b.dataset.delM)}`, { method: 'DELETE' }); showToast('Mission deleted'); renderTab(); };
        });
      } else if (activeTab === 'support') {
        const qs = new URLSearchParams({ status: supFilter.status, screen: supFilter.screen, bugType: supFilter.bugType, limit: '150' });
        const d = await api(srv, `/api/admin/support?${qs}`);
        const tickets = Array.isArray(d.tickets) ? d.tickets : [];
        const openCount = tickets.filter(tk => tk.status === 'open').length;
        const progCount = tickets.filter(tk => tk.status === 'in_progress').length;
        const resCount = tickets.filter(tk => tk.status === 'resolved').length;
        $('#tab-support').innerHTML = `
          <div class="grid">
            <div class="stat"><div class="stat-label">Visible Tickets</div><div class="stat-val">${tickets.length}</div></div>
            <div class="stat stat-warn"><div class="stat-label">Open</div><div class="stat-val">${openCount}</div></div>
            <div class="stat"><div class="stat-label">In Progress</div><div class="stat-val">${progCount}</div></div>
            <div class="stat stat-ok"><div class="stat-label">Resolved</div><div class="stat-val">${resCount}</div></div>
          </div>
          <div class="card">
            <div class="ev-head">
              <h2>Support &amp; Bug Reports</h2>
              <div class="ev-filters">
                <select id="adm-sup-status" aria-label="Filter by status">
                  <option value="all"${supFilter.status === 'all' ? ' selected' : ''}>All statuses</option>
                  <option value="open"${supFilter.status === 'open' ? ' selected' : ''}>Open</option>
                  <option value="in_progress"${supFilter.status === 'in_progress' ? ' selected' : ''}>In Progress</option>
                  <option value="resolved"${supFilter.status === 'resolved' ? ' selected' : ''}>Resolved</option>
                </select>
                <select id="adm-sup-screen" aria-label="Filter by screen">
                  <option value="all"${supFilter.screen === 'all' ? ' selected' : ''}>All screens</option>
                  ${['menu', 'lobby', 'planner', 'launchpad', 'cockpit', 'surface', 'minigame', 'results', 'other'].map(s => `<option value="${s}"${supFilter.screen === s ? ' selected' : ''}>${s}</option>`).join('')}
                </select>
                <select id="adm-sup-type" aria-label="Filter by bug type">
                  <option value="all"${supFilter.bugType === 'all' ? ' selected' : ''}>All types</option>
                  ${['visual', 'gameplay', 'multiplayer', 'audio', 'text', 'performance', 'other'].map(tp => `<option value="${tp}"${supFilter.bugType === tp ? ' selected' : ''}>${tp}</option>`).join('')}
                </select>
              </div>
            </div>
            ${tickets.length ? `<table><thead><tr><th>#</th><th>When</th><th>Screen / Type</th><th>Title &amp; Description</th><th>Meta</th><th>Status</th><th>Action</th></tr></thead><tbody>
              ${tickets.map(tk => `<tr>
                <td><code>#${tk.id}</code></td>
                <td class="muted">${new Date(tk.createdAt).toLocaleString()}</td>
                <td><span class="badge">${esc(tk.screen)}</span> <span class="badge badge-warn">${esc(tk.bugType)}</span></td>
                <td><strong>${esc(tk.title)}</strong><div class="muted" style="white-space:pre-wrap;margin-top:4px;max-width:420px">${esc(tk.description)}</div></td>
                <td class="muted" style="font-size:.78rem">${[tk.playerName ? `Player: ${esc(tk.playerName)}` : '', tk.roomCode ? `Room: ${esc(tk.roomCode)}` : '', tk.gameVersion ? `v${esc(tk.gameVersion)}` : '', tk.lang ? esc(tk.lang.toUpperCase()) : '', tk.viewport ? esc(tk.viewport) : ''].filter(Boolean).join('<br>')}</td>
                <td>
                  <select data-sup-status="${tk.id}" aria-label="Ticket #${tk.id} status">
                    <option value="open"${tk.status === 'open' ? ' selected' : ''}>open</option>
                    <option value="in_progress"${tk.status === 'in_progress' ? ' selected' : ''}>in_progress</option>
                    <option value="resolved"${tk.status === 'resolved' ? ' selected' : ''}>resolved</option>
                  </select>
                </td>
                <td><button class="btn btn-danger btn-sm" data-del-sup="${tk.id}">Delete</button></td>
              </tr>`).join('')}
            </tbody></table>` : '<p class="muted">No support tickets match these filters.</p>'}
          </div>`;
        $('#adm-sup-status').onchange = e => { supFilter.status = e.target.value; renderTab(); };
        $('#adm-sup-screen').onchange = e => { supFilter.screen = e.target.value; renderTab(); };
        $('#adm-sup-type').onchange = e => { supFilter.bugType = e.target.value; renderTab(); };
        $('#tab-support').querySelectorAll('[data-sup-status]').forEach(sel => {
          sel.onchange = async () => {
            await api(srv, `/api/admin/support/${sel.dataset.supStatus}`, { method: 'PATCH', body: JSON.stringify({ status: sel.value }) });
            showToast(`Ticket #${sel.dataset.supStatus} → ${sel.value}`);
            renderTab();
          };
        });
        $('#tab-support').querySelectorAll('[data-del-sup]').forEach(b => {
          b.onclick = async () => {
            await api(srv, `/api/admin/support/${b.dataset.delSup}`, { method: 'DELETE' });
            showToast(`Ticket #${b.dataset.delSup} deleted`);
            renderTab();
          };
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

  function renderEventsPane() {
    const pane = $('#tab-events');
    if (!pane) return;
    const all = Array.isArray(lastEventsData.security) ? lastEventsData.security : [];
    const auditAll = Array.isArray(lastEventsData.audit) ? lastEventsData.audit : [];

    let acCount = 0, modCount = 0, otherCount = 0;
    const typeCounts = new Map();
    const roomCounts = new Map();
    const uniqueIps = new Set();
    for (const ev of all) {
      const cat = eventCategory(ev.type);
      if (cat === 'anticheat') acCount++;
      else if (cat === 'moderation') modCount++;
      else otherCount++;
      typeCounts.set(ev.type, (typeCounts.get(ev.type) || 0) + 1);
      const rk = ev.roomCode || '__none__';
      roomCounts.set(rk, (roomCounts.get(rk) || 0) + 1);
      if (ev.ip) uniqueIps.add(ev.ip);
    }

    const realRoomCount = [...roomCounts.keys()].filter(k => k !== '__none__').length;
    if (eventsState.type !== 'all' && !typeCounts.has(eventsState.type)) eventsState.type = 'all';
    if (eventsState.room !== 'all' && !roomCounts.has(eventsState.room)) eventsState.room = 'all';

    const typeOptions = [...typeCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([tp, n]) => `<option value="${esc(tp)}"${eventsState.type === tp ? ' selected' : ''}>${esc(tp)} (${n})</option>`)
      .join('');
    const roomOptions = [...roomCounts.entries()]
      .sort((a, b) => (a[0] === '__none__' ? 1 : b[0] === '__none__' ? -1 : b[1] - a[1] || a[0].localeCompare(b[0])))
      .map(([rk, n]) => {
        const label = rk === '__none__' ? `No room · Lobby (${n})` : `Room ${rk} (${n})`;
        return `<option value="${esc(rk)}"${eventsState.room === rk ? ' selected' : ''}>${esc(label)}</option>`;
      }).join('');

    pane.innerHTML = `
      <div class="grid">
        <div class="stat"><div class="stat-label">Total Events (last 200)</div><div class="stat-val">${all.length}</div></div>
        <div class="stat stat-err"><div class="stat-label">Anti-Cheat</div><div class="stat-val">${acCount}</div></div>
        <div class="stat stat-warn"><div class="stat-label">Moderation</div><div class="stat-val">${modCount}</div></div>
        <div class="stat"><div class="stat-label">Affected Rooms</div><div class="stat-val">${realRoomCount}</div></div>
        <div class="stat"><div class="stat-label">Unique IPs</div><div class="stat-val">${uniqueIps.size}</div></div>
      </div>

      <div class="card">
        <div class="ev-head">
          <h2>Security &amp; Moderation Events</h2>
          <div class="ev-view-switch" role="group" aria-label="Group events by">
            <button type="button" class="pill${eventsState.groupBy === 'room' ? ' is-active' : ''}" data-ev-group="room">By Room</button>
            <button type="button" class="pill${eventsState.groupBy === 'type' ? ' is-active' : ''}" data-ev-group="type">By Type</button>
            <button type="button" class="pill${eventsState.groupBy === 'flat' ? ' is-active' : ''}" data-ev-group="flat">Timeline</button>
          </div>
        </div>

        <div class="ev-toolbar">
          <div class="ev-pills" role="group" aria-label="Filter by category">
            <button type="button" class="pill${eventsState.category === 'all' ? ' is-active' : ''}" data-ev-cat="all">All (${all.length})</button>
            <button type="button" class="pill pill-err${eventsState.category === 'anticheat' ? ' is-active' : ''}" data-ev-cat="anticheat">Anti-Cheat (${acCount})</button>
            <button type="button" class="pill pill-warn${eventsState.category === 'moderation' ? ' is-active' : ''}" data-ev-cat="moderation">Moderation (${modCount})</button>
            ${otherCount ? `<button type="button" class="pill${eventsState.category === 'other' ? ' is-active' : ''}" data-ev-cat="other">Other (${otherCount})</button>` : ''}
          </div>
          <div class="ev-filters">
            <select id="ev-type-filter" aria-label="Filter by type">
              <option value="all">All types</option>
              ${typeOptions}
            </select>
            <select id="ev-room-filter" aria-label="Filter by room">
              <option value="all">All rooms</option>
              ${roomOptions}
            </select>
            <input id="ev-search" type="search" placeholder="Search IP, peer, room, detail…" value="${esc(eventsState.query)}">
            <button type="button" id="ev-clear-filters" class="btn btn-sm">Reset</button>
          </div>
        </div>

        <div id="ev-results"></div>
      </div>

      <details class="card ev-audit-card"${auditAll.length && auditAll.length <= 20 ? ' open' : ''}>
        <summary class="ev-audit-summary">
          <h2>Admin Audit Log (${auditAll.length})</h2>
          <span class="muted">Click to expand / collapse</span>
        </summary>
        <div class="ev-audit-body">
          <div class="inline-form" style="margin-top:12px">
            <input id="ev-audit-search" type="search" placeholder="Filter by action, target, IP, detail…" value="${esc(eventsState.auditQuery)}" style="flex:1;min-width:220px">
          </div>
          <div id="ev-audit-results"></div>
        </div>
      </details>`;

    const bindRowActions = root => {
      root.querySelectorAll('[data-filter-room]').forEach(el => {
        el.onclick = () => {
          eventsState.room = el.dataset.filterRoom;
          const sel = $('#ev-room-filter');
          if (sel) sel.value = eventsState.room;
          paintEventsResults();
        };
      });
      root.querySelectorAll('[data-filter-ip]').forEach(el => {
        el.onclick = () => {
          eventsState.query = el.dataset.filterIp;
          const inp = $('#ev-search');
          if (inp) inp.value = eventsState.query;
          paintEventsResults();
        };
      });
      root.querySelectorAll('[data-quick-ban]').forEach(el => {
        el.onclick = () => {
          prefillBan = { ip: el.dataset.quickBan, reason: el.dataset.banReason || '' };
          switchTab('moderation');
          showToast(`Prepared ban for ${prefillBan.ip}`);
        };
      });
    };

    const renderEventRows = (list, { hideRoom = false, hideType = false } = {}) => `
      <table><thead><tr>
        <th>Time</th>
        ${hideType ? '' : '<th>Type</th>'}
        ${hideRoom ? '<th>Peer</th>' : '<th>Room / Peer</th>'}
        <th>IP</th>
        <th>Detail</th>
        <th>Action</th>
      </tr></thead><tbody>
      ${list.map(ev => `<tr>
        <td class="nowrap">${esc(fmtTime(ev.createdAt))}</td>
        ${hideType ? '' : `<td>${eventBadge(ev.type)}</td>`}
        <td>${hideRoom
          ? `<code>${esc(ev.peerId || '—')}</code>`
          : `${ev.roomCode ? `<button type="button" class="link-code" data-filter-room="${esc(ev.roomCode)}" title="Filter by room">${esc(ev.roomCode)}</button>` : '<span class="muted">Lobby</span>'} <span class="muted">/</span> <code>${esc(ev.peerId || '—')}</code>`
        }</td>
        <td>${ev.ip ? `<button type="button" class="link-code" data-filter-ip="${esc(ev.ip)}" title="Filter by IP">${esc(ev.ip)}</button>` : '<span class="muted">—</span>'}</td>
        <td class="ev-detail">${esc(ev.detail || '—')}</td>
        <td>${ev.ip ? `<button type="button" class="btn btn-danger btn-sm" data-quick-ban="${esc(ev.ip)}" data-ban-reason="${esc(`${ev.type}${ev.detail ? `: ${ev.detail}` : ''}`)}">Ban IP</button>` : ''}</td>
      </tr>`).join('')}
      </tbody></table>`;

    const paintEventsResults = () => {
      const box = $('#ev-results');
      if (!box) return;
      const q = eventsState.query.trim().toLowerCase();
      const filtered = all.filter(ev => {
        if (eventsState.category !== 'all' && eventCategory(ev.type) !== eventsState.category) return false;
        if (eventsState.type !== 'all' && ev.type !== eventsState.type) return false;
        const rk = ev.roomCode || '__none__';
        if (eventsState.room !== 'all' && rk !== eventsState.room) return false;
        if (q) {
          const hay = `${ev.type || ''} ${ev.roomCode || ''} ${ev.peerId || ''} ${ev.ip || ''} ${ev.detail || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const resetBtn = $('#ev-clear-filters');
      const hasFilters = eventsState.category !== 'all' || eventsState.type !== 'all' || eventsState.room !== 'all' || Boolean(q);
      if (resetBtn) resetBtn.disabled = !hasFilters;

      if (!filtered.length) {
        box.innerHTML = `<p class="muted" style="padding:14px 0">${all.length ? 'No events match the current filters.' : 'No security or moderation events recorded.'}</p>`;
        return;
      }

      const metaBar = `<div class="ev-meta-bar"><span class="muted">Showing <strong>${filtered.length}</strong> of ${all.length} event(s)</span></div>`;

      if (eventsState.groupBy === 'room') {
        const groups = new Map();
        for (const ev of filtered) {
          const key = ev.roomCode || '__none__';
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push(ev);
        }
        const sorted = [...groups.entries()].sort((a, b) => (b[1][0]?.createdAt || 0) - (a[1][0]?.createdAt || 0));
        box.innerHTML = metaBar + `<div class="ev-groups">${sorted.map(([key, list], idx) => {
          const byType = new Map();
          const ips = new Set();
          for (const ev of list) {
            byType.set(ev.type, (byType.get(ev.type) || 0) + 1);
            if (ev.ip) ips.add(ev.ip);
          }
          const badges = [...byType.entries()].sort((a, b) => b[1] - a[1]).map(([tp, n]) => eventBadge(tp, n)).join(' ');
          const title = key === '__none__' ? 'No Room · Lobby / Pre-Join' : `Room <code>${esc(key)}</code>`;
          return `<details class="ev-group"${idx < 3 ? ' open' : ''}>
            <summary class="ev-group-summary">
              <div class="ev-group-left">
                <strong class="ev-group-title">${title}</strong>
                <span class="ev-group-count">${list.length} event${list.length === 1 ? '' : 's'} · ${ips.size} IP${ips.size === 1 ? '' : 's'}</span>
              </div>
              <div class="ev-group-badges">${badges}</div>
              <span class="muted nowrap">Last: ${esc(fmtTime(list[0]?.createdAt))}</span>
            </summary>
            <div class="ev-group-body">${renderEventRows(list, { hideRoom: true })}</div>
          </details>`;
        }).join('')}</div>`;
      } else if (eventsState.groupBy === 'type') {
        const groups = new Map();
        for (const ev of filtered) {
          if (!groups.has(ev.type)) groups.set(ev.type, []);
          groups.get(ev.type).push(ev);
        }
        const sorted = [...groups.entries()].sort((a, b) => b[1].length - a[1].length || (b[1][0]?.createdAt || 0) - (a[1][0]?.createdAt || 0));
        box.innerHTML = metaBar + `<div class="ev-groups">${sorted.map(([tp, list], idx) => {
          const rooms = new Set(list.map(e => e.roomCode).filter(Boolean));
          const ips = new Set(list.map(e => e.ip).filter(Boolean));
          return `<details class="ev-group"${idx < 3 ? ' open' : ''}>
            <summary class="ev-group-summary">
              <div class="ev-group-left">
                ${eventBadge(tp, list.length)}
                <span class="ev-group-count">${rooms.size} room${rooms.size === 1 ? '' : 's'} · ${ips.size} IP${ips.size === 1 ? '' : 's'}</span>
              </div>
              <span class="muted nowrap">Last: ${esc(fmtTime(list[0]?.createdAt))}</span>
            </summary>
            <div class="ev-group-body">${renderEventRows(list, { hideType: true })}</div>
          </details>`;
        }).join('')}</div>`;
      } else {
        const slice = filtered.slice(0, eventsState.flatLimit);
        const remaining = filtered.length - slice.length;
        box.innerHTML = metaBar
          + renderEventRows(slice)
          + (remaining > 0 ? `<div class="ev-more"><button type="button" id="ev-show-more" class="btn btn-sm">Show ${Math.min(50, remaining)} more (${remaining} remaining)</button></div>` : '');
        const moreBtn = $('#ev-show-more');
        if (moreBtn) moreBtn.onclick = () => { eventsState.flatLimit += 50; paintEventsResults(); };
      }

      bindRowActions(box);
    };

    const paintAuditResults = () => {
      const box = $('#ev-audit-results');
      if (!box) return;
      const q = eventsState.auditQuery.trim().toLowerCase();
      const filtered = q
        ? auditAll.filter(ev => `${ev.action || ''} ${ev.target || ''} ${ev.ip || ''} ${ev.detail || ''}`.toLowerCase().includes(q))
        : auditAll;
      if (!filtered.length) {
        box.innerHTML = `<p class="muted" style="padding:10px 0">${auditAll.length ? 'No audit entries match your search.' : 'No admin actions logged yet.'}</p>`;
        return;
      }
      box.innerHTML = `<table><thead><tr><th>Time</th><th>Action</th><th>Target</th><th>IP</th><th>Detail</th></tr></thead><tbody>
        ${filtered.map(ev => `<tr><td class="nowrap">${esc(fmtTime(ev.createdAt))}</td><td><code>${esc(ev.action)}</code></td><td>${esc(ev.target || '—')}</td><td>${esc(ev.ip || '—')}</td><td class="ev-detail">${esc(ev.detail || '—')}</td></tr>`).join('')}
      </tbody></table>`;
    };

    pane.querySelectorAll('[data-ev-cat]').forEach(btn => {
      btn.onclick = () => {
        eventsState.category = btn.dataset.evCat;
        eventsState.flatLimit = 50;
        pane.querySelectorAll('[data-ev-cat]').forEach(b => b.classList.toggle('is-active', b === btn));
        paintEventsResults();
      };
    });
    pane.querySelectorAll('[data-ev-group]').forEach(btn => {
      btn.onclick = () => {
        eventsState.groupBy = btn.dataset.evGroup;
        eventsState.flatLimit = 50;
        pane.querySelectorAll('[data-ev-group]').forEach(b => b.classList.toggle('is-active', b === btn));
        paintEventsResults();
      };
    });
    $('#ev-type-filter').onchange = e => { eventsState.type = e.target.value; eventsState.flatLimit = 50; paintEventsResults(); };
    $('#ev-room-filter').onchange = e => { eventsState.room = e.target.value; eventsState.flatLimit = 50; paintEventsResults(); };
    $('#ev-search').oninput = e => { eventsState.query = e.target.value; eventsState.flatLimit = 50; paintEventsResults(); };
    $('#ev-clear-filters').onclick = () => {
      eventsState.category = 'all';
      eventsState.type = 'all';
      eventsState.room = 'all';
      eventsState.query = '';
      eventsState.flatLimit = 50;
      renderEventsPane();
    };
    $('#ev-audit-search').oninput = e => { eventsState.auditQuery = e.target.value; paintAuditResults(); };

    paintEventsResults();
    paintAuditResults();
  }

  async function refreshAll() {
    await refreshStrip();
    await renderTab();
  }

  document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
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
