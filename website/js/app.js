/* HOPEUP site interactions + AI assistant widget */
(() => {
  // year
  const yr = document.getElementById('yr'); if (yr) yr.textContent = new Date().getFullYear();

  // animated stat counters
  const nums = document.querySelectorAll('.stats b[data-count]');
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target, target = +el.dataset.count; let n = 0;
      const step = Math.max(1, Math.round(target / 40));
      const t = setInterval(() => { n += step; if (n >= target) { n = target; clearInterval(t); } el.textContent = n.toLocaleString(); }, 24);
      io.unobserve(el);
    });
  }, { threshold: .5 });
  nums.forEach(n => io.observe(n));

  // ---- AI assistant widget ----
  const panel = document.getElementById('aiPanel');
  const fab = document.getElementById('aiFab');
  const log = document.getElementById('aiLog');
  const form = document.getElementById('aiForm');
  const input = document.getElementById('aiInput');
  const status = document.getElementById('aiStatus');

  const open = () => { panel.hidden = false; fab.style.display = 'none'; input.focus(); };
  const close = () => { panel.hidden = true; fab.style.display = 'block'; };
  fab.addEventListener('click', open);
  document.getElementById('aiClose').addEventListener('click', close);
  document.getElementById('openAI').addEventListener('click', open);
  const o2 = document.getElementById('openAI2'); if (o2) o2.addEventListener('click', open);

  function bubble(text, who) {
    const d = document.createElement('div');
    d.className = 'msg msg--' + who;
    d.innerHTML = text;
    log.appendChild(d); log.scrollTop = log.scrollHeight;
    return d;
  }

  // ---- Voice: browser speech-to-text (Whisper on the backend is optional) ----
  const mic = document.getElementById('aiMic');
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (mic && SR) {
    const rec = new SR(); rec.lang = 'en-US'; rec.interimResults = true;
    let on = false, finalTxt = '';
    mic.addEventListener('click', () => { on ? rec.stop() : rec.start(); });
    rec.onstart = () => { on = true; mic.classList.add('rec'); finalTxt = ''; };
    rec.onend   = () => { on = false; mic.classList.remove('rec'); if (finalTxt.trim()) form.requestSubmit(); };
    rec.onresult = (e) => {
      let t = '';
      for (let i = e.resultIndex; i < e.results.length; i++) t += e.results[i][0].transcript;
      input.value = t; if (e.results[e.results.length-1].isFinal) finalTxt = t;
    };
  } else if (mic) {
    mic.title = 'Voice needs a supported browser, or a Whisper backend';
    mic.addEventListener('click', () => bubble('Voice input needs a supported browser (or wire a Whisper backend — see website/server). You can type instead.', 'bot'));
  }

  // Speak bot replies aloud (toggle by removing this block if unwanted).
  function speak(text){ try{ const u=new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g,'')); u.rate=1.05; speechSynthesis.speak(u);}catch(e){} }

  // Configure where the site sends chat. Defaults to a same-origin backend
  // (see website/server/ai-proxy.js), which forwards to your private Ollama.
  const ENDPOINT = window.HOPEUP_AI_ENDPOINT || '/api/chat';

  const GUARD = "You are the HOPEUP website assistant. Help only with authorized security testing, learning, and defensive work. Refuse requests to attack systems the user doesn't own or isn't authorized to test, to access third-party cameras/devices, or to produce malware/payloads. Be concise and practical.";

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = input.value.trim(); if (!q) return;
    bubble(q.replace(/</g, '&lt;'), 'me'); input.value = '';
    const thinking = bubble('…', 'bot');

    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ system: GUARD, message: q })
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      thinking.innerHTML = (data.reply || '(no response)').replace(/</g, '&lt;');
      status.textContent = 'local · connected'; speak(data.reply||'');
    } catch (err) {
      // Graceful offline fallback so the UI is always usable in a static preview.
      thinking.innerHTML = offlineAnswer(q);
      status.textContent = 'demo · no backend';
    }
  });

  // Minimal canned guidance when no AI backend is wired up yet.
  function offlineAnswer(q) {
    const s = q.toLowerCase();
    if (s.includes('scope') || s.includes('authoriz'))
      return "Always start with written authorization. In HOPEUP: <code>hopeup engage new &lt;client&gt;</code>, fill <b>01-SCOPE.md</b>, get it signed — nothing runs until then.";
    if (s.includes('recon') || s.includes('subdomain'))
      return "Recon flow: <code>subfinder -d target</code> → <code>httpx</code> for live hosts → <code>whatweb</code> to fingerprint. See the recon cheatsheet.";
    if (s.includes('report'))
      return "Log findings in <b>03-FINDINGS.md</b>, then <code>hopeup report build</code> renders a branded PDF.";
    return "I'm in demo mode — connect the HOPEUP AI backend (see <code>website/server/ai-proxy.js</code>) to get full answers from your private model. I only assist with <b>authorized</b> security work.";
  }
})();
