// Self-update for the single-file app: the .exe keeps a copy of the newest index.html from GitHub in the
// user-data folder and loads it instead of the built-in copy. The built-in copy is the fallback.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// The repository was renamed from Forge to Tallymark; the old address is kept as a fallback.
const REMOTE_URLS = ['https://raw.githubusercontent.com/fabianhotshotslewis-jpg/Tallymark/main/index.html', 'https://raw.githubusercontent.com/fabianhotshotslewis-jpg/Tallymark-/main/index.html', 'https://raw.githubusercontent.com/fabianhotshotslewis-jpg/Forge/main/index.html'];
const REMOTE_URL = REMOTE_URLS[0];
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function paths(userData, bundledDir) {
  const dir = path.join(userData, 'app-update');
  return { dir, file: path.join(dir, 'index.html'), meta: path.join(dir, 'meta.json'), bundled: path.join(bundledDir, 'index.html') };
}

// Which html file to open: the cached update, unless the .exe itself was rebuilt since (then the built-in copy wins).
function pickPage(userData, bundledDir) {
  const p = paths(userData, bundledDir);
  try {
    if (fs.existsSync(p.file) && fs.existsSync(p.meta)) {
      const meta = JSON.parse(fs.readFileSync(p.meta, 'utf8'));
      const bundledHash = sha(fs.readFileSync(p.bundled));
      if (meta.shellHash === bundledHash && sha(fs.readFileSync(p.file)) === meta.hash) return { file: p.file, hash: meta.hash, cached: true };
    }
  } catch (e) { /* fall through to the built-in copy */ }
  try { return { file: p.bundled, hash: sha(fs.readFileSync(p.bundled)), cached: false }; } catch (e) { return { file: p.bundled, hash: '', cached: false }; }
}

function looksValid(text) {
  return text.length > 100000 && (text.includes('TALLYMARK') || text.includes('FORGE Estimating')) && text.trim().toLowerCase().startsWith('<!doctype html') && text.includes('</html>');
}

// Download the newest html; resolves { updated: bool, hash } and never throws.
async function checkForUpdate(fetchFn, userData, bundledDir, currentHash) {
  try {
    let res = null;
    for (const url of REMOTE_URLS) { try { res = await fetchFn(url + '?t=' + Date.now()); if (res.ok) break; } catch (e) { res = null; } }
    if (!res || !res.ok) return { updated: false, error: res ? 'HTTP ' + res.status : 'offline' };
    const text = await res.text();
    if (!looksValid(text)) return { updated: false, error: 'downloaded file failed the sanity check' };
    const hash = sha(Buffer.from(text, 'utf8'));
    if (hash === currentHash) return { updated: false, hash };
    const p = paths(userData, bundledDir);
    fs.mkdirSync(p.dir, { recursive: true });
    const tmp = p.file + '.tmp';
    fs.writeFileSync(tmp, text, 'utf8');
    fs.renameSync(tmp, p.file);
    fs.writeFileSync(p.meta, JSON.stringify({ hash, shellHash: sha(fs.readFileSync(p.bundled)), at: new Date().toISOString() }));
    return { updated: true, hash };
  } catch (e) { return { updated: false, error: String(e && e.message || e) }; }
}

module.exports = { pickPage, checkForUpdate, REMOTE_URL };
