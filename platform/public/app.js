/* HOPEUP Academy SPA */
const view = document.getElementById('view');
const navRight = document.getElementById('navRight');
let me = null, CAT = null;

const api = (u, opt) => fetch(u, { headers: { 'Content-Type': 'application/json' }, ...opt }).then(r => r.json());
const tpl = id => document.getElementById('tpl-' + id).content.cloneNode(true);
function nav(where, arg) { route(where, arg); }

document.addEventListener('click', e => {
  const n = e.target.closest('[data-nav]'); if (n) { e.preventDefault(); nav(n.dataset.nav); }
});

async function refreshMe() { try { me = await api('/api/me'); if (me.error) me = null; } catch { me = null; } renderNav(); }
function renderNav() {
  if (me) navRight.innerHTML = `<span class="muted">Lv ${me.level} · ${me.xp} XP</span><button class="btn btn--ghost" data-nav="dash">Dashboard</button><button class="btn btn--ghost" id="logout">Log out</button>`;
  else navRight.innerHTML = `<button class="btn btn--ghost" data-nav="login">Log in</button><button class="btn btn--solid" data-nav="register">Sign up</button>`;
  const lo = document.getElementById('logout'); if (lo) lo.onclick = async () => { await fetch('/api/logout'); me = null; renderNav(); nav('home'); };
}

async function route(where, arg) {
  if (!CAT) CAT = (await api('/api/catalog')).tracks;
  if (!window.PATHS) window.PATHS = (await api('/api/curriculum')).paths;
  view.innerHTML = '';
  if (where === 'home') return renderHome();
  if (where === 'login' || where === 'register') return renderAuth(where);
  if (where === 'dash') { if (!me) return nav('login'); return renderDash(); }
  if (where === 'track') { if (!me) return nav('login'); return renderTrack(arg); }
}

function renderHome() {
  view.appendChild(tpl('home'));
  const wrap = document.getElementById('homeTracks');
  wrap.innerHTML = (window.PATHS||[]).map(pth => `<a class="track" data-nav="register"><span class="track__n" style="font-size:30px">${pth.icon}</span><h3>${pth.title}</h3><p class="muted">${pth.blurb}</p><p class="muted" style="margin-top:6px;font-size:12px">${pth.tracks.length} tracks</p></a>`).join('');
}

function renderAuth(mode) {
  view.appendChild(tpl('auth'));
  const isReg = mode === 'register';
  document.getElementById('authTitle').textContent = isReg ? 'Create your account' : 'Welcome back';
  document.getElementById('nameRow').hidden = !isReg;
  document.getElementById('authBtn').textContent = isReg ? 'Create account' : 'Log in';
  document.getElementById('authSwitch').innerHTML = isReg
    ? `Already have an account? <a data-nav="login">Log in</a>`
    : `New here? <a data-nav="register">Create an account</a>`;
  document.getElementById('authForm').onsubmit = async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const r = await api('/api/' + (isReg ? 'register' : 'login'), { method: 'POST', body: JSON.stringify(f) });
    if (r.error) { document.getElementById('authErr').textContent = r.error; return; }
    await refreshMe(); nav('dash');
  };
}

async function renderDash() {
  await refreshMe(); if (!me) return nav('login');
  view.appendChild(tpl('dash'));
  document.getElementById('hello').textContent = `Hi, ${me.name.split(' ')[0]} 👋`;
  document.getElementById('planLine').textContent = `${me.plan[0].toUpperCase()+me.plan.slice(1)} plan`;
  document.getElementById('lvl').textContent = me.level;
  document.getElementById('xp').textContent = me.xp + ' XP';
  const need = (me.level ** 2) * 100, prev = ((me.level - 1) ** 2) * 100;
  document.getElementById('xpbar').style.width = Math.min(100, ((me.xp - prev) / (need - prev)) * 100) + '%';

  const certs = document.getElementById('certs');
  if (me.certs.length) certs.innerHTML = me.certs.map(c =>
    `<div class="certcard"><div><b>${c.trackTitle}</b><div class="muted">${c.code} · ${new Date(c.issued).toLocaleDateString()}</div></div>
     <a class="btn btn--ghost" href="/cert/${c.code}" target="_blank">View / print</a></div>`).join('');

  const dt = document.getElementById('dashTracks');
  dt.innerHTML = CAT.map(t => {
    const done = t.modules.filter(m => me.progress.includes(m.id)).length;
    const pct = Math.round(done / t.modules.length * 100);
    const earned = me.certs.some(c => c.trackId === t.id);
    return `<a class="track" data-track="${t.id}"><span class="track__n">${pct}%</span>
      <h3>${t.title} ${earned ? '<span class="badge">✓ certified</span>' : ''}</h3>
      <p class="muted">${done}/${t.modules.length} modules</p>
      <div class="bar"><span style="width:${pct}%"></span></div></a>`;
  }).join('');
  dt.querySelectorAll('[data-track]').forEach(el => el.onclick = () => nav('track', el.dataset.track));
}

function renderTrack(id) {
  const t = CAT.find(x => x.id === id); if (!t) return nav('dash');
  view.appendChild(tpl('track'));
  document.getElementById('trackTitle').textContent = t.title;
  const draw = () => {
    const done = t.modules.filter(m => me.progress.includes(m.id)).length;
    const pct = Math.round(done / t.modules.length * 100);
    document.getElementById('trackbar').style.width = pct + '%';
    document.getElementById('trackpct').textContent = `${done}/${t.modules.length} complete`;
    document.getElementById('modules').innerHTML = t.modules.map((m, i) => {
      const ok = me.progress.includes(m.id);
      return `<div class="mod ${ok ? 'ok' : ''}"><div class="mod__n">${ok ? '✓' : i + 1}</div>
        <div class="mod__b"><b>${m.title}</b><div class="muted">${m.id}</div></div>
        <button class="btn ${ok ? 'btn--ghost' : 'btn--solid'}" data-mod="${m.id}" ${ok ? 'disabled' : ''}>${ok ? 'Completed' : 'Mark complete'}</button></div>`;
    }).join('');
    document.querySelectorAll('[data-mod]').forEach(b => b.onclick = async () => {
      const r = await api('/api/complete', { method: 'POST', body: JSON.stringify({ moduleId: b.dataset.mod }) });
      if (r.ok) { await refreshMe(); if (r.cert) toast(`🎉 Certificate earned: ${t.title}! Code ${r.cert.code}`); draw(); }
    });
  };
  draw();
}

function toast(msg) {
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg;
  document.body.appendChild(d); setTimeout(() => d.remove(), 5000);
}

(async () => { await refreshMe(); route('home'); })();
