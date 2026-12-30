/* HOPEUP animated background — a living galaxy.
 * Parallax starfield + twinkle + occasional shooting stars, over drifting
 * nebula clouds (CSS). Self-contained, no deps. Respects prefers-reduced-motion
 * and pauses when the tab is hidden. Reacts gently to the cursor (parallax). */
(function () {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var cv = document.getElementById('fx');
  if (!cv) { cv = document.createElement('canvas'); cv.id = 'fx'; document.body.appendChild(cv); }
  var ctx = cv.getContext('2d'), W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
  var stars = [], shoots = [], raf = null, t = 0;
  var par = { x: 0, y: 0, tx: 0, ty: 0 };
  var TINT = ['255,255,255', '186,205,255', '214,189,255', '180,255,239']; // white, blue, violet, teal

  function resize() {
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var n = Math.round(Math.min(220, (W * H) / 7000)); // star count scales with screen, capped
    stars = [];
    for (var i = 0; i < n; i++) stars.push({
      x: Math.random() * W, y: Math.random() * H,
      z: Math.random() * 0.8 + 0.2,               // depth → size, brightness & parallax
      r: Math.random() * 1.3 + 0.2,
      tw: Math.random() * 6.28, tws: Math.random() * 0.03 + 0.01,
      c: TINT[Math.random() * TINT.length | 0]
    });
  }

  function spawnShoot() {
    var edge = Math.random();
    shoots.push({
      x: Math.random() * W, y: Math.random() * H * 0.5,
      vx: 6 + Math.random() * 5, vy: 2 + Math.random() * 2.5,
      life: 0, max: 60 + Math.random() * 30
    });
  }

  function step() {
    t++;
    par.x += (par.tx - par.x) * 0.05; par.y += (par.ty - par.y) * 0.05;
    ctx.clearRect(0, 0, W, H);
    // stars
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      s.tw += s.tws; var a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(s.tw));
      var dx = par.x * s.z * 14, dy = par.y * s.z * 14;
      // slow drift
      s.x -= s.z * 0.12; if (s.x < -2) s.x = W + 2;
      ctx.fillStyle = 'rgba(' + s.c + ',' + a + ')';
      ctx.beginPath(); ctx.arc(s.x + dx, s.y + dy, s.r * (0.6 + s.z), 0, 6.2832); ctx.fill();
      if (s.z > 0.85 && s.r > 1) { // glow for the brightest
        ctx.fillStyle = 'rgba(' + s.c + ',' + (a * 0.15) + ')';
        ctx.beginPath(); ctx.arc(s.x + dx, s.y + dy, s.r * 3, 0, 6.2832); ctx.fill();
      }
    }
    // shooting stars
    if (Math.random() < 0.006 && shoots.length < 3) spawnShoot();
    for (var k = shoots.length - 1; k >= 0; k--) {
      var o = shoots[k]; o.life++; o.x += o.vx; o.y += o.vy;
      var g = ctx.createLinearGradient(o.x, o.y, o.x - o.vx * 8, o.y - o.vy * 8);
      g.addColorStop(0, 'rgba(255,255,255,' + (1 - o.life / o.max) + ')');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(o.x, o.y); ctx.lineTo(o.x - o.vx * 8, o.y - o.vy * 8); ctx.stroke();
      if (o.life > o.max || o.x > W + 40 || o.y > H + 40) shoots.splice(k, 1);
    }
    raf = requestAnimationFrame(step);
  }

  function start() { if (!raf) step(); }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }

  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', function (e) { par.tx = (e.clientX / W - 0.5) * 2; par.ty = (e.clientY / H - 0.5) * 2; });
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
  resize(); start();
})();
