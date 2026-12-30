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

async function refreshMe() { try { me = await api('/api/me'); if (me.error) me = null; } catch { me = null; } window.ME = me; renderNav(); }
function renderNav() {
  if (me) navRight.innerHTML = `<button class="btn btn--ghost" data-nav="dash">Academy</button><button class="btn btn--ghost" data-nav="resources">Resources</button><button class="btn btn--ghost" data-nav="hunter">Bug Hunter</button><button class="btn btn--ghost" data-nav="leaderboard">Leaderboard</button><button class="btn btn--ghost" data-nav="community">Community</button>${me.admin ? '<button class="btn btn--ghost" data-nav="admin">⚙ Admin</button>' : ''}<button class="btn btn--ghost" id="logout">Log out</button>`;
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
  if (where === 'lesson') { if (!me) return nav('login'); return renderLesson(arg); }
  if (where === 'resources') { if (!me) return nav('login'); return renderResources(); }
  if (where === 'hunter') { if (!me) return nav('login'); return renderHunter(); }
  if (where === 'community') { if (!me) return nav('login'); return renderCommunity(); }
  if (where === 'admin') { if (!me) return nav('login'); return renderAdmin(); }
  if (where === 'leaderboard') { return renderLeaderboard(); }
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
  document.getElementById('planLine').innerHTML = `${me.plan[0].toUpperCase()+me.plan.slice(1)} plan ${me.plan==='student'?'· <a id="upgrade" style="color:var(--p)">Upgrade to Pro</a>':''}`;
  if(me.handle){const pl=document.getElementById('planLine'); pl.innerHTML+=` · <a href="/u/${me.handle}" target="_blank" style="color:var(--p)">🔗 Public profile</a>`;}
  const up=document.getElementById('upgrade'); if(up) up.onclick=async()=>{const r=await api('/api/checkout',{method:'POST',body:'{}'}); if(r.url) location=r.url; else toast(r.error||'Checkout unavailable');};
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
      const lvl = m.level ? `<span class="badge">${m.level}</span>` : '';
      return `<div class="mod ${ok ? 'ok' : ''}" data-open="${m.id}" style="cursor:pointer"><div class="mod__n">${ok ? '✓' : i + 1}</div>
        <div class="mod__b"><b>${esc(m.title)}</b> ${lvl}<div class="muted">Lesson ${i + 1} · open to read & do the lab</div></div>
        <span class="btn btn--ghost">${ok ? '✓ Done · review' : 'Open lesson →'}</span></div>`;
    }).join('');
    document.querySelectorAll('[data-open]').forEach(el => el.onclick = () => nav('lesson', el.dataset.open));
  };
  draw();
}

// minimal, safe markdown renderer
function md(src) {
  let s = esc(src || '');
  const blocks = [];
  s = s.replace(/```[\w-]*\n([\s\S]*?)```/g, (_, c) => { blocks.push(c.replace(/\n$/, '')); return `\u0000${blocks.length - 1}\u0000`; });
  s = s.replace(/^###### (.*)$/gm, '<h6>$1</h6>').replace(/^##### (.*)$/gm, '<h5>$1</h5>')
       .replace(/^#### (.*)$/gm, '<h4>$1</h4>').replace(/^### (.*)$/gm, '<h3>$1</h3>')
       .replace(/^## (.*)$/gm, '<h2>$1</h2>').replace(/^# (.*)$/gm, '<h1>$1</h1>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  s = s.replace(/^(?:[-*] .*(?:\n|$))+/gm, m => '<ul>' + m.trim().split('\n').map(l => `<li>${l.replace(/^[-*] /, '')}</li>`).join('') + '</ul>');
  s = s.replace(/^(?:\d+\. .*(?:\n|$))+/gm, m => '<ol>' + m.trim().split('\n').map(l => `<li>${l.replace(/^\d+\. /, '')}</li>`).join('') + '</ol>');
  s = s.split(/\n{2,}/).map(p => /^\s*<(h\d|ul|ol|pre)/.test(p) ? p : `<p>${p.replace(/\n/g, '<br>')}</p>`).join('\n');
  s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<pre><code>${blocks[+i]}</code></pre>`);
  return s;
}

async function renderLesson(mid) {
  const trackId = mid.split('/')[0];
  const t = CAT.find(x => x.id === trackId);
  const m = t && t.modules.find(x => x.id === mid);
  view.appendChild(tpl('lesson'));
  document.getElementById('lessonBack').onclick = () => nav('track', trackId);
  const data = await api('/api/module?id=' + encodeURIComponent(mid));
  renderDeck(document.getElementById('lessonContent'), data.readme || '');
  document.getElementById('lessonLab').innerHTML = data.lab ? md(data.lab) : '<p class="muted">No lab for this lesson.</p>';
  const btn = document.getElementById('lessonDone');
  const done = me.progress.includes(mid);
  if (done) { btn.textContent = '✓ Completed'; btn.disabled = true; btn.className = 'btn btn--ghost'; }
  btn.onclick = async () => {
    const r = await api('/api/complete', { method: 'POST', body: JSON.stringify({ moduleId: mid }) });
    if (r.ok) { await refreshMe(); if (r.cert) toast(`🎉 Certificate earned: ${t.title}! Code ${r.cert.code}`); btn.textContent = '✓ Completed'; btn.disabled = true; }
  };
  // notes — load + autosave to the account
  const notes = document.getElementById('lessonNotes'), ns = document.getElementById('noteState');
  (async () => { const r = await api('/api/notes?id=' + encodeURIComponent(mid)); notes.value = r.text || ''; })();
  let nt = null;
  notes.oninput = () => { ns.textContent = 'saving…'; clearTimeout(nt); nt = setTimeout(async () => {
    await api('/api/notes', { method: 'POST', body: JSON.stringify({ id: mid, text: notes.value }) }); ns.textContent = '✓ saved'; setTimeout(() => ns.textContent = '', 1500);
  }, 700); };
  // AI tutor
  wireTutor(document.getElementById('tutorForm'), document.getElementById('tutorQ'), document.getElementById('tutorLog'));
}

function wireTutor(form, input, log) {
  if (!form) return;
  const add = (text, who) => { const d = document.createElement('div'); d.className = 'tutor__msg tutor__msg--' + who; if (who === 'bot') d.innerHTML = md(text); else d.textContent = text; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; };
  form.onsubmit = async e => {
    e.preventDefault(); const q = input.value.trim(); if (!q) return; input.value = '';
    add(q, 'you'); const thinking = add('…', 'bot');
    try {
      const r = await api('/api/tutor', { method: 'POST', body: JSON.stringify({ q }) });
      thinking.innerHTML = md(r.answer || 'No answer.') + (r.sources && r.sources.length ? `<div class="tutor__src">📚 ${esc(r.sources.join(' · '))}</div>` : '');
    } catch { thinking.textContent = 'Tutor unavailable right now.'; }
    log.scrollTop = log.scrollHeight;
  };
}

// split a lesson README into slides (by ## headings) and show them as a deck
function renderDeck(container, markdown) {
  const raw = String(markdown).trim();
  const slides = []; const m = raw.split(/\n(?=##\s)/);
  if (m.length) { slides.push(m[0]); for (let i = 1; i < m.length; i++) slides.push(m[i]); }
  if (!slides.length) slides.push(raw || 'Lesson coming soon.');
  let i = 0;
  container.innerHTML = `<div class="deck"><div class="deck__slide md"></div>
    <div class="deck__nav"><button class="btn btn--ghost" id="dPrev">← Prev</button>
      <span class="deck__dots"></span>
      <button class="btn btn--solid" id="dNext">Next →</button></div></div>`;
  const slide = container.querySelector('.deck__slide'), dots = container.querySelector('.deck__dots');
  const prev = container.querySelector('#dPrev'), next = container.querySelector('#dNext');
  const draw = () => {
    slide.innerHTML = md(slides[i]); slide.scrollTop = 0;
    dots.innerHTML = slides.map((_, k) => `<span class="deck__dot ${k === i ? 'on' : ''}"></span>`).join('') + `<span class="deck__count">${i + 1} / ${slides.length}</span>`;
    prev.disabled = i === 0; next.textContent = i === slides.length - 1 ? 'Finish ✓' : 'Next →';
    dots.querySelectorAll('.deck__dot').forEach((d, k) => d.onclick = () => { i = k; draw(); });
  };
  prev.onclick = () => { if (i > 0) { i--; draw(); } };
  next.onclick = () => { if (i < slides.length - 1) { i++; draw(); } };
  draw();
}

async function renderResources() {
  view.appendChild(tpl('resources'));
  const R = await api('/api/resources');
  const names = Object.keys(R.cheatsheets || {});
  document.getElementById('cheats').innerHTML = names.map(n =>
    `<a class="track" data-cheat="${n}"><div class="track__n" style="font-size:24px">📄</div><h3>${esc(n)}</h3><p class="muted">Copy-paste commands</p></a>`).join('') || '<p class="muted">No cheatsheets.</p>';
  const cv = document.getElementById('cheatView');
  document.querySelectorAll('[data-cheat]').forEach(el => el.onclick = () => { cv.hidden = false; cv.innerHTML = md(R.cheatsheets[el.dataset.cheat]); cv.scrollIntoView({ behavior: 'smooth' }); });
  document.getElementById('links').innerHTML = (R.links || []).map(l =>
    `<a class="certcard" href="${esc(l.u)}" target="_blank" rel="noopener"><div><b>${esc(l.t)}</b><div class="muted">${esc(l.d)}</div></div><span class="btn btn--ghost">Open ↗</span></a>`).join('');
  wireTutor(document.getElementById('tutorForm'), document.getElementById('tutorQ'), document.getElementById('tutorLog'));
}

function toast(msg) {
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg;
  document.body.appendChild(d); setTimeout(() => d.remove(), 5000);
}


async function renderHunter() {
  view.appendChild(tpl('hunter'));
  document.getElementById('discord');
  const pf = document.getElementById('progForm');
  document.getElementById('togglePost').onclick = () => pf.hidden = !pf.hidden;
  const invField = pf.querySelector('[name=invited]');
  pf.querySelectorAll('[name=visibility]').forEach(r => r.onchange = () => { invField.hidden = pf.querySelector('[name=visibility]:checked').value !== 'private'; });
  pf.onsubmit = async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
    const r = await api('/api/programs', { method:'POST', body: JSON.stringify(f) });
    if (r.ok) { toast('Program published'); pf.reset(); pf.hidden = true; load(); } else toast(r.error); };
  const cp=document.getElementById('connectPayout');
  if (cp) cp.onclick=async()=>{ const r=await api('/api/connect/onboard',{method:'POST',body:'{}'}); if(r.url) location=r.url; else toast(r.error||'Payouts not configured yet'); };
  async function load() {
    const { programs } = await api('/api/programs');
    document.getElementById('programs').innerHTML = programs.length ? programs.map(p => `
      <div class="certcard" style="flex-direction:column;align-items:flex-start;gap:8px">
        <div><b>${esc(p.title)}</b> <span class="muted">· ${esc(p.company)}</span> ${p.visibility==='private'?'<span class="badge" style="background:#3a1f2a;color:#ff9db0">🔒 PRIVATE</span>':'<span class="badge" style="background:#13342a;color:var(--p)">🌐 PUBLIC</span>'}</div>
        <div class="muted" style="font-size:13px">${esc(p.scope)}</div>
        <div class="badge">$${p.rewardMin}–$${p.rewardMax}</div>
        ${p.owner===(window.ME&&window.ME.email)&&p.visibility==='private'?`<form data-inv="${p.id}" style="display:flex;gap:6px;width:100%"><input name="emails" placeholder="Invite hunters (emails)" style="flex:1;padding:8px;border-radius:7px;border:1px solid var(--line);background:var(--card2);color:var(--ink)"><button class="btn btn--ghost">Invite</button></form><div class="muted" style="font-size:12px">Invited: ${(p.invited||[]).join(', ')||'none yet'}</div>`:''}
        <form data-prog="${p.id}" style="width:100%;display:grid;gap:8px;margin-top:6px">
          <input name="title" placeholder="Vulnerability title" required style="padding:9px;border-radius:8px;border:1px solid var(--line);background:var(--card2);color:var(--ink)">
          <div style="display:flex;gap:8px">
            <select name="severity" style="padding:9px;border-radius:8px;border:1px solid var(--line);background:var(--card2);color:var(--ink)"><option>low</option><option selected>medium</option><option>high</option><option>critical</option></select>
            <input name="writeup" placeholder="Short write-up / steps" required style="flex:1;padding:9px;border-radius:8px;border:1px solid var(--line);background:var(--card2);color:var(--ink)">
          </div>
          <button class="btn btn--solid">Submit report</button>
        </form>
      </div>`).join('') : '<p class="muted">No open programs yet. Companies can post one above.</p>';
    document.querySelectorAll('[data-inv]').forEach(fm => fm.onsubmit = async e => {
      e.preventDefault(); const emails = e.target.emails.value;
      const r = await api('/api/invite', { method:'POST', body: JSON.stringify({ programId: fm.dataset.inv, emails }) });
      if (r.ok) { toast('Invited'); load(); } else toast(r.error);
    });
    document.querySelectorAll('[data-prog]').forEach(fm => fm.onsubmit = async e => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); f.programId = fm.dataset.prog;
      const r = await api('/api/submit', { method:'POST', body: JSON.stringify(f) });
      if (r.ok) { toast('Report submitted'); loadSubs(); } else toast(r.error);
    });
  }
  async function loadSubs() {
    const { mine, incoming } = await api('/api/my-submissions');
    document.getElementById('mysubs').innerHTML = mine.length ? mine.map(s =>
      `<div class="mod"><div class="mod__b"><b>${esc(s.title)}</b><div class="muted">${esc(s.programTitle)} · ${s.severity}</div></div><span class="badge">${s.status}${s.reward?` · $${s.reward}`:''}</span></div>`).join('') : '<p class="muted">No submissions yet.</p>';
    const sev={low:'$50–150',medium:'$150–750',high:'$750–3k',critical:'$3k–25k'};
    document.getElementById('incoming').innerHTML = incoming.length ? incoming.map(s =>
      `<div class="mod"><div class="mod__b"><b>${esc(s.title)}</b> <span class="badge" style="text-transform:uppercase">${s.severity}</span><div class="muted">${esc(s.writeup).slice(0,80)} · from ${esc(s.hunter)} · suggested ${sev[s.severity]||''}</div>${s.payout?`<div class="muted">paid net $${(s.payout.net/100).toFixed(0)} (fee $${(s.payout.fee/100).toFixed(0)})</div>`:''}</div>
        <span style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          <select data-st="${s.id}" style="padding:7px;border-radius:7px;border:1px solid var(--line);background:var(--card2);color:var(--ink)">${['triaging','duplicate','accepted','rejected','resolved'].map(x=>`<option ${s.status===x?'selected':''}>${x}</option>`).join('')}</select>
          <input type="number" placeholder="$ reward" value="${s.reward||''}" data-r="${s.id}" style="width:90px;padding:7px;border-radius:7px;border:1px solid var(--line);background:var(--card2);color:var(--ink)">
          <button class="btn btn--ghost" data-set="${s.id}">Set</button>
          ${(s.status==='accepted'||s.status==='resolved')?`<button class="btn btn--solid" data-pay="${s.id}">Pay out</button>`:''}
          ${s.status==='paid'?`<span class="badge" style="background:#13342a;color:var(--p)">PAID</span>`:''}
        </span></div>`).join('') : '<p class="muted">No incoming reports.</p>';
    document.querySelectorAll('[data-set]').forEach(b=>b.onclick=async()=>{const decision=document.querySelector(`[data-st="${b.dataset.set}"]`).value;const reward=document.querySelector(`[data-r="${b.dataset.set}"]`).value;const r=await api('/api/triage',{method:'POST',body:JSON.stringify({id:b.dataset.set,decision,reward})});if(r.ok)toast('Updated');loadSubs();});
    document.querySelectorAll('[data-pay]').forEach(b=>b.onclick=async()=>{const r=await api('/api/payout',{method:'POST',body:JSON.stringify({id:b.dataset.pay})});toast(r.ok?(r.simulated?'Recorded (connect Stripe for real payout)':'Paid out via Stripe'):r.error);loadSubs();});
  }
  load(); loadSubs();
}

async function renderAdmin() {
  await refreshMe(); if (!me || !me.admin) return nav('dash');
  view.appendChild(tpl('admin'));
  const s = await api('/api/admin/stats');
  if (s.error) { view.innerHTML = `<p class="muted">${esc(s.error)}</p>`; return; }
  const tile = (n, v, ic) => `<div class="atile"><div class="atile__ic">${ic}</div><div><b>${v}</b><span>${n}</span></div></div>`;
  document.getElementById('aTiles').innerHTML =
    tile('Members', s.counts.users, '👥') + tile('Certificates', s.counts.certs, '🎓') +
    tile('Programs', s.counts.programs, '🐛') + tile('Reports', s.counts.submissions, '📨') +
    tile('Posts', s.counts.posts, '💬') + tile('Live sessions', s.counts.sessions, '📅') +
    tile('Pro members', s.revenue.pro, '⭐') + tile('Fees earned', '$' + s.revenue.fees.toFixed(0), '💰');
  const list = (arr, fn, empty) => arr && arr.length ? arr.map(fn).join('') : `<p class="muted">${empty}</p>`;
  document.getElementById('aUsers').innerHTML = list(s.recentUsers, u =>
    `<div class="mod"><div class="mod__b"><b>${esc(u.name)}</b> <span class="muted">@${esc(u.handle)}</span><div class="muted">${esc(u.plan)} · ${u.xp} XP · ${new Date(u.joined).toLocaleDateString()}</div></div></div>`, 'No members yet.');
  document.getElementById('aSubs').innerHTML = list(s.recentSubs, x =>
    `<div class="mod"><div class="mod__b"><b>${esc(x.title)}</b> <span class="badge" style="text-transform:uppercase">${esc(x.severity)}</span><div class="muted">${esc(x.program || '')} · ${esc(x.status)}${x.reward ? ' · $' + x.reward : ''}</div></div></div>`, 'No reports yet.');
  document.getElementById('aHunters').innerHTML = list(s.topHunters, (h, i) =>
    `<div class="mod"><div class="mod__b"><b>${['🥇', '🥈', '🥉'][i] || '#' + (i + 1)} ${esc(h.name)}</b><div class="muted">$${h.earned} earned</div></div><span class="badge">${h.rep} rep</span></div>`, 'No ranked hunters yet.');
  document.getElementById('aPosts').innerHTML = list(s.recentPosts, p =>
    `<div class="mod"><div class="mod__b"><b>${esc(p.author)}</b> <span class="muted">${new Date(p.at).toLocaleString()}</span><div>${esc(p.text)}</div></div></div>`, 'No posts yet.');
}

async function renderCommunity() {
  view.appendChild(tpl('community'));
  const [{ posts }, sched, R] = await Promise.all([api('/api/posts'), api('/api/schedule'), api('/api/resources')]);
  const drawSched = (sc) => {
    const weekly = (sc.sessions || []).map(s =>
      `<div class="certcard"><div><b>${esc(s.title)}</b><div class="muted">${esc(s.day)} · ${esc(s.time)} · ${esc(s.host)}</div></div><span class="badge">${esc(s.track)}</span></div>`).join('');
    const events = (sc.events || []).map(s =>
      `<div class="certcard"><div><b>${esc(s.title)}</b><div class="muted">📆 ${esc(s.date)} ${esc(s.time)} · ${esc(s.host)}${s.link ? ` · <a href="${esc(s.link)}" target="_blank" style="color:var(--p)">join link</a>` : ''}</div></div><span style="display:flex;gap:6px;align-items:center">${s.track ? `<span class="badge">${esc(s.track)}</span>` : ''}${s.mine || (me && me.admin) ? `<button class="btn btn--ghost" data-del="${s.id}" style="padding:4px 9px">✕</button>` : ''}</span></div>`).join('');
    document.getElementById('schedule').innerHTML = (events || '') + (weekly || '') || '<p class="muted">No sessions yet — add one below.</p>';
    document.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      await api('/api/schedule?id=' + b.dataset.del, { method: 'DELETE' }); drawSched(await api('/api/schedule')); });
  };
  drawSched(sched);
  // add-a-session form
  const af = document.getElementById('addSession');
  if (af) af.onsubmit = async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
    if (!f.title || !f.date) { toast('Title and date needed'); return; }
    const r = await api('/api/schedule', { method: 'POST', body: JSON.stringify(f) });
    if (r.ok) { toast('Session added 📅'); e.target.reset(); drawSched(await api('/api/schedule')); } else toast(r.error || 'Could not add'); };
  // discord (only if a real invite is configured)
  const dw = document.getElementById('discordWrap');
  dw.innerHTML = sched.discord ? `<a class="btn btn--solid" href="${esc(sched.discord)}" target="_blank" rel="noopener">Join Discord</a>` : '';
  // quick resources
  document.getElementById('commRes').innerHTML = (R.links || []).slice(0, 6).map(l =>
    `<a href="${esc(l.u)}" target="_blank" rel="noopener" class="reslink"><b>${esc(l.t)}</b><span class="muted">${esc(l.d)}</span></a>`).join('')
    + `<a class="reslink" data-nav="resources"><b>All resources & cheatsheets →</b></a>`;
  // chat board
  const board = document.getElementById('board');
  const draw = ps => board.innerHTML = ps.length ? ps.map(p => `<div class="mod"><div class="mod__b"><b>${esc(p.author)}</b> <span class="muted">· ${new Date(p.at).toLocaleString()}</span><div>${esc(p.text)}</div></div></div>`).join('') : '<p class="muted">Be the first to post.</p>';
  draw(posts);
  document.getElementById('postForm').onsubmit = async e => { e.preventDefault(); const t = e.target.text.value.trim(); if (!t) return;
    await api('/api/posts', { method: 'POST', body: JSON.stringify({ text: t }) }); e.target.reset();
    draw((await api('/api/posts')).posts); };
}

async function renderLeaderboard() {
  view.appendChild(tpl('leaderboard'));
  const { board } = await api('/api/leaderboard');
  const medal = i => ['🥇','🥈','🥉'][i] || `#${i+1}`;
  document.getElementById('board').innerHTML = board.length ? board.map((r,i)=>
    `<div class="mod"><div class="mod__b"><b>${medal(i)} ${esc(r.name)}</b><div class="muted">${r.accepted} accepted · $${r.earned} earned</div></div><span class="badge">${r.rep} rep</span></div>`).join('') : '<p class="muted">No ranked hunters yet — accepted reports build reputation.</p>';
}
function esc(s){ return (s||'').replace(/[<>&]/g,m=>({'<':'&lt;','>':'&gt;','&':'&amp;'}[m])); }

(async () => { await refreshMe(); route('home'); })();
