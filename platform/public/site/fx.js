/* HOPEUP animated background — a living "constellation" network.
 * Self-contained, no deps. Respects prefers-reduced-motion and pauses when the
 * tab is hidden. Reacts gently to the cursor so the page feels alive. */
(function () {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var cv = document.getElementById('fx');
  if (!cv) { cv = document.createElement('canvas'); cv.id = 'fx'; document.body.appendChild(cv); }
  var ctx = cv.getContext('2d'), W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
  var nodes = [], mouse = { x: -9999, y: -9999 }, raf = null;
  var COLORS = ['109,94,252', '24,198,181', '255,122,198']; // purple / teal / pink

  function resize() {
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var target = Math.round(Math.min(90, (W * H) / 15000)); // density scales with screen, capped
    nodes = [];
    for (var i = 0; i < target; i++) nodes.push({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.8 + 0.8, c: COLORS[i % COLORS.length]
    });
  }

  function step() {
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      // gentle drift + soft pull toward the cursor
      var dx = mouse.x - n.x, dy = mouse.y - n.y, d2 = dx * dx + dy * dy;
      if (d2 < 24000 && d2 > 1) { var f = 0.0009; n.vx += dx * f; n.vy += dy * f; }
      n.x += n.vx; n.y += n.vy;
      n.vx *= 0.995; n.vy *= 0.995;
      if (n.x < 0 || n.x > W) n.vx *= -1;
      if (n.y < 0 || n.y > H) n.vy *= -1;
      n.x = Math.max(0, Math.min(W, n.x)); n.y = Math.max(0, Math.min(H, n.y));
      // links
      for (var j = i + 1; j < nodes.length; j++) {
        var m = nodes[j], lx = n.x - m.x, ly = n.y - m.y, dist = Math.sqrt(lx * lx + ly * ly);
        if (dist < 130) {
          ctx.strokeStyle = 'rgba(' + n.c + ',' + (0.14 * (1 - dist / 130)) + ')';
          ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y); ctx.stroke();
        }
      }
      ctx.fillStyle = 'rgba(' + n.c + ',0.75)';
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, 6.2832); ctx.fill();
    }
    raf = requestAnimationFrame(step);
  }

  function start() { if (!raf) step(); }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }

  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; });
  window.addEventListener('mouseleave', function () { mouse.x = mouse.y = -9999; });
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
  resize(); start();
})();
