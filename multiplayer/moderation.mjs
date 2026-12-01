// Server-side moderation engine for player names, room names, and chat messages (PT-BR, EN, ES).
// Pure ESM with zero external dependencies.

const ZERO_WIDTH = /[\u200B-\u200D\uFEFF\u00AD]/g;
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/g;

export function sanitizeInput(raw, maxLen) {
  if (typeof raw !== 'string') return '';
  return raw.replace(ZERO_WIDTH, '').replace(CONTROL_CHARS, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

const LEET = { '4': 'a', '@': 'a', '3': 'e', '1': 'i', '!': 'i', '0': 'o', '5': 's', '$': 's', '7': 't' };

export function normalizeText(raw) {
  const noAccents = String(raw || '')
    .replace(ZERO_WIDTH, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  let mapped = '';
  for (const ch of noAccents) mapped += LEET[ch] || ch;
  return mapped.replace(/(.)\1{2,}/g, '$1');
}

// Curated base blocklist (PT-BR, EN, ES) — normalized form (no accents, lowercase, collapsed repeats).
const BASE_BLOCKLIST = [
  // PT-BR
  'porra', 'caralho', 'karalho', 'krl', 'buceta', 'boceta', 'xoxota', 'puta', 'puto', 'putaria',
  'fdp', 'filhodaputa', 'viado', 'veado', 'bicha', 'boiola', 'arrombado', 'arrombada',
  'cuzao', 'cuzinho', 'foda', 'foder', 'fodase', 'merda', 'bosta', 'pau', 'piroca', 'rola',
  'otario', 'otaria', 'babaca', 'imbecil', 'desgraca', 'corno', 'corna', 'piranha', 'vagabunda', 'vagabundo',
  'macaco', 'pretoimundo', 'nazista', 'hitler', 'estupro', 'estuprar', 'pedofilo', 'pedofilia',
  // EN
  'fuck', 'fucker', 'fucking', 'shit', 'bitch', 'asshole', 'bastard', 'cunt', 'dick', 'cock',
  'pussy', 'whore', 'slut', 'faggot', 'fag', 'nigger', 'nigga', 'retard', 'retarded', 'rape', 'rapist', 'nazi',
  // ES
  'mierda', 'cabron', 'cabrona', 'pendejo', 'pendeja', 'chinga', 'chingar', 'verga', 'pito',
  'culero', 'culera', 'maricon', 'marica', 'zorra', 'gilipollas', 'joder', 'cojones', 'concha', 'pelotudo', 'boludo',
];

const RESERVED_NAMES = new Set([
  'admin', 'administrator', 'administrador', 'moderator', 'moderador',
  'system', 'sistema', 'server', 'servidor', 'staff', 'mod', 'root', 'gm',
]);

export function createModerator({ db = null } = {}) {
  let blockSet = new Set(BASE_BLOCKLIST);
  let allowSet = new Set();

  function reload() {
    blockSet = new Set(BASE_BLOCKLIST);
    allowSet = new Set();
    if (!db) return;
    for (const row of db.listFilterWords()) {
      const norm = normalizeText(row.word).replace(/[^a-z0-9]/g, '');
      if (!norm) continue;
      if (row.kind === 'allow') allowSet.add(norm);
      else blockSet.add(norm);
    }
    for (const w of allowSet) blockSet.delete(w);
  }

  reload();

  function findBlockedToken(raw) {
    const norm = normalizeText(raw);
    const tokens = norm.split(/[^a-z0-9]+/).filter(Boolean);
    for (const tok of tokens) {
      if (allowSet.has(tok)) continue;
      if (blockSet.has(tok)) return tok;
    }
    // Also check joined alphanumeric string for spaced-out bypasses like "p o r r a" in names
    const compact = norm.replace(/[^a-z0-9]/g, '');
    if (compact && !allowSet.has(compact)) {
      for (const bad of blockSet) {
        if (bad.length >= 4 && compact.includes(bad)) return bad;
      }
    }
    return null;
  }

  function checkName(raw, maxLen = 20, { allowReserved = false } = {}) {
    const clean = sanitizeInput(raw, maxLen);
    if (!clean) return { ok: true, clean: '', reason: null, matched: null };
    const norm = normalizeText(clean).replace(/[^a-z0-9]/g, '');
    if (!allowReserved && RESERVED_NAMES.has(norm)) {
      return { ok: false, clean, reason: 'reserved', matched: norm };
    }
    const matched = findBlockedToken(clean);
    if (matched) return { ok: false, clean, reason: 'blocked', matched };
    return { ok: true, clean, reason: null, matched: null };
  }

  function censorChat(raw, maxLen = 200) {
    const clean = sanitizeInput(raw, maxLen);
    if (!clean) return { text: '', censored: false, matched: [] };
    const matched = [];
    // Replace offending words while preserving punctuation and spacing.
    const parts = clean.split(/(\s+)/);
    const out = parts.map(part => {
      if (/^\s+$/.test(part)) return part;
      // Split leading/trailing punctuation from the core word
      const m = /^([^A-Za-z0-9\u00C0-\u024F]*)([A-Za-z0-9\u00C0-\u024F@!$]+)([^A-Za-z0-9\u00C0-\u024F]*)$/.exec(part);
      const core = m ? m[2] : part;
      const norm = normalizeText(core).replace(/[^a-z0-9]/g, '');
      if (norm && !allowSet.has(norm) && blockSet.has(norm)) {
        matched.push(norm);
        return m ? `${m[1]}***${m[3]}` : '***';
      }
      return part;
    });
    return { text: out.join(''), censored: matched.length > 0, matched };
  }

  return { reload, checkName, censorChat, sanitizeInput, normalizeText };
}
