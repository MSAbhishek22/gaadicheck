(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const inr = v => '₹' + Math.round(v).toLocaleString('en-IN');
  const lakh = v => v >= 100000 ? '₹' + (v / 100000).toFixed(2).replace(/\.?0+$/, '') + ' L' : inr(v);
  const fields = ['ageYears','kmDriven','askingPrice','newPrice','owners','fuel','serviceCompleteness','annualKm','accident','insuranceClaim'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function read() {
    return {
      ageYears: +$('ageYears').value, kmDriven: +$('kmDriven').value,
      askingPrice: +$('askingPrice').value, newPrice: +$('newPrice').value,
      owners: +$('owners').value, fuel: $('fuel').value,
      serviceCompleteness: +$('serviceCompleteness').value, annualKm: +$('annualKm').value,
      accident: $('accident').checked, insuranceClaim: $('insuranceClaim').checked
    };
  }

  /* ---------- Three.js: 5 yearly cost bars ---------- */
  const canvas = $('cost3d');
  let renderer, scene, camera, bars = [], targets = [], visible = true, raf = null;
  const TEAL = new THREE.Color(0x1fc8b4), AMBER = new THREE.Color(0xf5a623), RED = new THREE.Color(0xff5a4e);
  function barColour(t) { return t < .5 ? TEAL.clone().lerp(AMBER, t * 2) : AMBER.clone().lerp(RED, (t - .5) * 2); }

  function init3d() {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(42, 1, .1, 100);
    camera.position.set(0, 4.6, 10.5); camera.lookAt(0, 1.5, 0);
    scene.add(new THREE.AmbientLight(0xffffff, .75));
    const key = new THREE.DirectionalLight(0xffd9a0, 1.6); key.position.set(5, 9, 6); scene.add(key);
    const rim = new THREE.DirectionalLight(0x1fc8b4, .9); rim.position.set(-6, 4, -4); scene.add(rim);
    const grid = new THREE.GridHelper(11, 22, 0x3a454e, 0x232a30);
    grid.position.y = -.01; scene.add(grid);
    const road = new THREE.Mesh(new THREE.BoxGeometry(10.6, .08, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x1a1f24, roughness: .9 }));
    road.position.y = -.05; scene.add(road);
    for (let i = 0; i < 5; i++) {
      const geo = new THREE.BoxGeometry(1.25, 1, 1.25); geo.translate(0, .5, 0);
      const bar = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x1fc8b4, roughness: .32, metalness: .15 }));
      bar.position.x = (i - 2) * 2.05; bar.scale.y = .1;
      scene.add(bar); bars.push(bar); targets.push(.1);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.34, .07, 1.34),
        new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: .4 }));
      cap.position.x = bar.position.x; scene.add(cap); bar.userData.cap = cap;
    }
    resize();
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) loop(); }, { threshold: .05 }).observe(canvas);
  }
  function resize() {
    if (!renderer) return;
    const w = canvas.clientWidth, h = canvas.clientHeight; // buffer sized from the canvas element itself
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    if (reduced) renderer.render(scene, camera);
  }
  function loop() {
    if (raf || !visible) return;
    const step = () => {
      raf = null;
      let moving = false;
      bars.forEach((b, i) => {
        const d = targets[i] - b.scale.y;
        if (Math.abs(d) > .002) { b.scale.y += d * .12; moving = true; } else b.scale.y = targets[i];
        b.userData.cap.position.y = b.scale.y + .04;
      });
      renderer.render(scene, camera);
      if (moving && visible && !reduced) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function updateBars(years) {
    const max = Math.max(...years.map(y => y.total), 1);
    const min = Math.min(...years.map(y => y.total));
    years.forEach((y, i) => {
      targets[i] = .45 + (y.total / max) * 3.6;
      const t = max === min ? .3 : (y.total - min) / (max - min);
      bars[i].material.color.copy(barColour(.15 + t * .8));
      if (reduced) { bars[i].scale.y = targets[i]; bars[i].userData.cap.position.y = targets[i] + .04; }
    });
    if (reduced) renderer.render(scene, camera); else loop();
  }

  /* ---------- Render ---------- */
  let checklistKey = '';
  function render() {
    const a = GaadiLogic.analyse(read());
    $('serviceOut').textContent = a.input.serviceCompleteness + '%';
    $('score').textContent = a.risk.score;
    $('scoreBand').textContent = a.risk.band;
    $('scoreVerdict').textContent = a.risk.verdict;
    const arc = $('gaugeArc');
    arc.style.strokeDashoffset = String(267 * (1 - a.risk.score / 100));
    arc.style.stroke = a.risk.score < 30 ? '#1fc8b4' : a.risk.score < 55 ? '#f5a623' : '#ff5a4e';
    $('reasons').innerHTML = a.risk.reasons.length
      ? a.risk.reasons.map(r => `<li><span class="pts">+${r.points}</span><div><b>${r.label}</b><span>${r.detail}</span></div></li>`).join('')
      : '<li><div><b>No risk flags from these inputs.</b><span>Still inspect — inputs are only what the seller told you.</span></div></li>';

    if (a.fair) {
      $('fairLow').textContent = lakh(a.fair.low);
      $('fairMid').textContent = lakh(a.fair.mid) + ' mid';
      $('fairHigh').textContent = lakh(a.fair.high);
      $('fairVerdict').textContent = a.fair.verdict;
      $('fairMaths').textContent = a.fair.maths;
      const lo = a.fair.low * .82, hi = a.fair.high * 1.18, span = hi - lo;
      $('bandFill').style.left = ((a.fair.low - lo) / span * 100) + '%';
      $('bandFill').style.width = ((a.fair.high - a.fair.low) / span * 100) + '%';
      $('bandDot').style.left = Math.min(98, Math.max(2, (a.input.askingPrice - lo) / span * 100)) + '%';
      $('bandDot').title = 'Asking ' + inr(a.input.askingPrice);
    } else {
      $('fairVerdict').textContent = 'Enter the price when new to estimate a fair band.';
      $('fairMaths').textContent = 'Without a new-car price there is nothing honest to depreciate from.';
    }

    $('hp-score').textContent = a.risk.score + ' · ' + a.risk.band.split(' ')[0];
    $('hp-fair').textContent = a.fair ? lakh(a.fair.mid) : '—';
    $('hp-5yr').textContent = lakh(a.forecast.total5);

    $('forecastBody').innerHTML = a.forecast.years.map(y =>
      `<tr><td>Year ${y.year}<br><small class="muted">car age ${y.age}, ${y.cumKm.toLocaleString('en-IN')} km</small></td><td>${inr(y.maintenance)}</td><td>${inr(y.energy)}</td><td>${inr(y.insurance)}</td><td><strong>${inr(y.total)}</strong></td></tr>`).join('');
    $('ftMaint').textContent = inr(a.forecast.maintenance5);
    $('ftPerKm').textContent = '≈ ₹' + a.forecast.perKm + ' / km all-in';
    $('ftTotal').textContent = inr(a.forecast.total5);
    $('mathsList').innerHTML = a.forecast.years.map(y => `<li><b>Year ${y.year}:</b> ${y.maths} = <b>${inr(y.total)}</b></li>`).join('');
    $('barLabels').innerHTML = a.forecast.years.map(y => `<div><b>${lakh(y.total)}</b><span>Year ${y.year}</span></div>`).join('');
    updateBars(a.forecast.years);

    $('printSummary').textContent = `Car: ${a.input.ageYears} yrs, ${a.input.kmDriven.toLocaleString('en-IN')} km, ${a.input.owners} owner(s), ${GaadiLogic.FUEL[a.input.fuel].label}, asking ${inr(a.input.askingPrice)}. Risk ${a.risk.score}/100 (${a.risk.band}). Fair band ${a.fair ? lakh(a.fair.low) + '–' + lakh(a.fair.high) : 'n/a'} (estimate). 5-year cost ${inr(a.forecast.total5)} (estimate).`;

    const key = JSON.stringify([a.input.accident, a.input.insuranceClaim, a.input.serviceCompleteness < 70, a.input.fuel]);
    if (key !== checklistKey) {
      checklistKey = key;
      $('checklistGroups').innerHTML = a.checklist.map(g =>
        `<article class="card check-group"><h3>${g.title}</h3>${g.items.map(it =>
          `<label><input type="checkbox"><span>${it}</span></label>`).join('')}</article>`).join('');
      $('checklistGroups').querySelectorAll('input').forEach(cb => cb.addEventListener('change', () => {
        cb.closest('label').classList.toggle('done', cb.checked);
        const all = $('checklistGroups').querySelectorAll('input');
        const done = [...all].filter(x => x.checked).length;
        $('checkProgress').textContent = `${done} of ${all.length} ticked`;
      }));
      $('checkProgress').textContent = '0 ticked';
    }
  }

  const presets = {
    sample: { ageYears: 6, kmDriven: 72000, askingPrice: 485000, newPrice: 950000, owners: 2, fuel: 'petrol', serviceCompleteness: 60, annualKm: 12000, accident: false, insuranceClaim: true },
    clean: { ageYears: 2, kmDriven: 19000, askingPrice: 720000, newPrice: 950000, owners: 1, fuel: 'petrol', serviceCompleteness: 100, annualKm: 10000, accident: false, insuranceClaim: false },
    risky: { ageYears: 11, kmDriven: 168000, askingPrice: 310000, newPrice: 1100000, owners: 4, fuel: 'diesel', serviceCompleteness: 15, annualKm: 15000, accident: true, insuranceClaim: true }
  };
  document.querySelectorAll('[data-preset]').forEach(btn => btn.addEventListener('click', () => {
    const p = presets[btn.dataset.preset];
    Object.entries(p).forEach(([k, v]) => { const el = $(k); if (el.type === 'checkbox') el.checked = v; else el.value = v; });
    render();
  }));
  fields.forEach(id => $(id).addEventListener('input', render));
  $('printBtn').addEventListener('click', () => window.print());

  init3d();
  render();
})();
