// Live ring. Aik canvas, aik GSAP tween fi tabdeeli; jab kuch nahi hilta to kuch draw nahi hota.
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const COLOR = { on: '47,211,126', off: '169,177,171', line: '242,237,225' };

  window.createRing = function (canvas, onPick) {
    const ctx = canvas.getContext('2d');
    let size = 0, R = 0, lamps = [], geo = null, picked = null, first = true, queued = false;
    const flash = { v: 0 };

    function draw() {
      queued = false;
      if (!size) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, size / 2 * dpr, size / 2 * dpr);
      ctx.clearRect(-size / 2, -size / 2, size, size);
      // Bahar ki lakeer: naya user aye to aik lamha roshan hoti hai.
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${COLOR.line},.14)`;
      ctx.beginPath(); ctx.arc(0, 0, R + 11, 0, 7); ctx.stroke();
      if (flash.v > 0.01) {
        ctx.lineWidth = 2; ctx.strokeStyle = `rgba(${COLOR.on},${flash.v})`;
        ctx.beginPath(); ctx.arc(0, 0, R + 11, 0, 7); ctx.stroke();
      }
      // Pehle gol ki khali jaghein: ring khud batati hai ke bharne ko kitna baqi hai.
      const lane = geo.lanes[0];
      ctx.fillStyle = `rgba(${COLOR.line},.13)`;
      for (let i = lamps.length; i < lane.n; i++) {
        const a = -Math.PI / 2 + i / lane.n * 2 * Math.PI;
        ctx.beginPath(); ctx.arc(Math.cos(a) * lane.r, Math.sin(a) * lane.r, 1, 0, 7); ctx.fill();
      }
      const base = Math.min(4.6, geo.gap * 0.32);
      for (const l of lamps) {
        if (l.glow < 1) {
          ctx.globalAlpha = 1 - l.glow;
          ctx.fillStyle = `rgba(${COLOR.off},${l.gone ? 0.16 : 0.42})`;
          ctx.beginPath(); ctx.arc(l.x, l.y, base * 0.55, 0, 7); ctx.fill();
        }
        if (l.glow > 0) {
          ctx.globalAlpha = l.glow;
          ctx.fillStyle = `rgba(${COLOR.on},.2)`;
          ctx.beginPath(); ctx.arc(l.x, l.y, base * (1.7 + l.burst * 3), 0, 7); ctx.fill();
          ctx.fillStyle = `rgb(${COLOR.on})`;
          ctx.beginPath(); ctx.arc(l.x, l.y, base * (1 + l.burst * 0.5), 0, 7); ctx.fill();
        }
        ctx.globalAlpha = 1;
        if (l.id === picked) {
          ctx.lineWidth = 2; ctx.strokeStyle = `rgb(${COLOR.line})`;
          ctx.beginPath(); ctx.arc(l.x, l.y, base + 5, 0, 7); ctx.stroke();
        }
      }
    }
    const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };

    function tween(target, vars, instant) {
      if (!window.gsap || reduce.matches || instant) {
        for (const k in vars) if (!['duration', 'ease', 'delay'].includes(k)) target[k] = vars[k];
        redraw();
      } else gsap.to(target, { ...vars, overwrite: 'auto', onUpdate: redraw });
    }

    function layout() {
      const box = canvas.parentElement.clientWidth;
      if (!box) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = box; R = size / 2 - 20;
      canvas.width = canvas.height = Math.round(size * dpr);
      geo = Core.places(lamps.length, R);
      lamps = lamps.slice(0, geo.points.length);
      lamps.forEach((l, i) => Object.assign(l, geo.points[i]));
      draw();
    }
    new ResizeObserver(layout).observe(canvas.parentElement);

    canvas.addEventListener('click', e => {
      const b = canvas.getBoundingClientRect(), x = e.clientX - b.left - size / 2, y = e.clientY - b.top - size / 2;
      let best = null, d = 24;
      for (const l of lamps) { const k = Math.hypot(l.x - x, l.y - y) + (l.on ? 0 : 6); if (k < d) { d = k; best = l; } }
      picked = best ? best.id : null; redraw(); onPick(picked);
    });

    return {
      layout,
      clear() { picked = null; redraw(); },
      set(users) {
        // 1500 se zyada par sirf online wale dikhao, warna nuqte aik doosre par charh jate hain.
        const shown = Core.ringOrder(users.length > 1500 ? users.filter(u => u.status === 'online') : users);
        const old = new Map(lamps.map(l => [l.id, l]));
        const changed = [];
        lamps = shown.map(u => {
          const on = u.status === 'online', l = old.get(u.id) || { id: u.id, on: false, glow: 0, burst: 0 };
          l.gone = u.status === 'logged_out';
          if (l.on !== on) { l.on = on; changed.push(l); }
          return l;
        });
        const start = first; first = false;
        if (size) layout();
        let lit = false;
        // Bohat se aik sath badlein (pehla load, server restart) to seedha dikhao.
        const many = changed.length > 12;
        for (const l of changed) {
          if (l.on) { if (!start && !many) { l.burst = 1; lit = true; } tween(l, { glow: 1, burst: 0, duration: 0.24, ease: 'power2.out' }, many); }
          else tween(l, { glow: 0, burst: 0, duration: 0.2, ease: 'power1.in' }, many);
        }
        if (lit && !reduce.matches) { flash.v = 0.9; tween(flash, { v: 0, duration: 0.24, ease: 'power1.in' }); }
        redraw();
      }
    };
  };
})();
