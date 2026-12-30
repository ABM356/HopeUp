/* HOPEUP Assistant sidebar logic */
const AI_ENDPOINT = localStorage.getItem('hopeup_ai') || 'http://localhost:8088/api/chat';
const GUARD = "You are the HOPEUP browser assistant for a security researcher doing AUTHORIZED testing. Help analyze the current page, suggest OWASP-aligned checks, and explain findings and fixes. Refuse help against targets the user is not authorized to test. Be concise.";

// ---- tabs ----
document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.tabs button').forEach(x => x.classList.remove('on'));
  document.querySelectorAll('.pane').forEach(x => x.classList.remove('on'));
  b.classList.add('on');
  document.getElementById(b.dataset.pane).classList.add('on');
}));

// ---- AI chat ----
const log = document.getElementById('log');
function bubble(t, who){ const d=document.createElement('div'); d.className='msg '+who; d.textContent=t; log.appendChild(d); log.scrollTop=log.scrollHeight; return d; }
document.getElementById('chat').addEventListener('submit', async e => {
  e.preventDefault();
  const q = document.getElementById('q').value.trim(); if(!q) return;
  bubble(q,'me'); document.getElementById('q').value='';
  const t = bubble('…','bot');
  try{
    const r = await fetch(AI_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({system:GUARD,message:q})});
    const d = await r.json(); t.textContent = d.reply || '(no response)';
  }catch(err){ t.textContent = 'No AI backend reachable. Start the HOPEUP stack (ai-proxy / Ollama) or set the endpoint in extension storage.'; }
});

// ---- page info (headers + basics) via the active tab ----
async function inspect(){
  try{
    const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
    if(!tab?.url) return;
    const u = new URL(tab.url);
    document.getElementById('pageinfo').innerHTML =
      row('URL', tab.url) + row('Host', u.hostname) + row('Scheme', u.protocol.replace(':',''), u.protocol==='https:'?'ok':'bad') +
      row('Title', tab.title||'');
    // fetch headers (the extension host permission allows this)
    const res = await fetch(tab.url, {method:'GET'});
    const h = res.headers;
    const want = {
      'content-security-policy':'CSP','strict-transport-security':'HSTS','x-frame-options':'X-Frame-Options',
      'x-content-type-options':'X-Content-Type-Options','referrer-policy':'Referrer-Policy','permissions-policy':'Permissions-Policy'
    };
    let html='';
    for(const k in want){ const v=h.get(k); html += row(want[k], v?'present':'MISSING', v?'ok':'warn'); }
    html += row('Server', h.get('server')||'(hidden)');
    document.getElementById('headers').innerHTML = html;
  }catch(e){ document.getElementById('headers').innerHTML = '<div class="hint">Could not read headers for this page.</div>'; }
}
function row(k,v,cls){ return `<div class="row"><b>${k}</b><span class="${cls||''}">${(v||'').toString().slice(0,80)}</span></div>`; }

// ---- OWASP checklist ----
const OWASP = [
  ['A01 Broken access control','Test IDOR, forced browsing, privilege boundaries'],
  ['A02 Cryptographic failures','HTTPS everywhere, HSTS, no weak TLS, no secrets in JS'],
  ['A03 Injection','SQLi, NoSQLi, command/LDAP injection on every input'],
  ['A04 Insecure design','Abuse cases, rate limits, business-logic flaws'],
  ['A05 Security misconfig','Headers, default creds, verbose errors, open dirs'],
  ['A06 Vulnerable components','Outdated libs/deps (run hopeup scan)'],
  ['A07 Auth failures','Brute-force, weak reset, session fixation, MFA'],
  ['A08 Integrity failures','Unsigned updates, insecure deserialization'],
  ['A09 Logging failures','Monitoring, alerting on auth events'],
  ['A10 SSRF','Server-side request forgery via URL inputs'],
];
document.getElementById('owaspList').innerHTML = OWASP.map(([k,v])=>`<div class="row"><b>${k}</b><span class="hint" style="text-align:right;max-width:60%">${v}</span></div>`).join('');

inspect();
