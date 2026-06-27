/* ===================================================================
   COSMOS ENGINE
   A single canvas renders the entire persistent backdrop:
   starfield, parallax nebula clouds, a rotating galaxy, and the
   black hole centerpiece with a faux gravitational-lensing effect.
   Driven by a single progress value (0..1) mapped from page scroll.
   =================================================================== */

(function(){
  const canvas = document.getElementById('cosmos-canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const lensingOverlay = document.getElementById('lensing-overlay');

  let W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
  let reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lowPower = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);

  // global progress driven by main.js (0 = top of page, 1 = bottom)
  let progress = 0;
  let bhProgress = 0; // 0..1 local progress through the black-hole chapter
  let mouseX = 0.5, mouseY = 0.5;
  let targetMouseX = 0.5, targetMouseY = 0.5;

  function resize(){
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR,0,0,DPR,0,0);
    buildStars();
  }

  /* ---------------- STARFIELD ---------------- */
  let stars = [];
  function buildStars(){
    const count = lowPower ? 260 : 480;
    stars = [];
    for(let i=0;i<count;i++){
      stars.push({
        x: Math.random(),
        y: Math.random(),
        r: Math.random()*1.3 + 0.25,
        baseAlpha: Math.random()*0.6 + 0.25,
        twinkleSpeed: Math.random()*0.015 + 0.004,
        twinklePhase: Math.random()*Math.PI*2,
        depth: Math.random() // parallax depth: 0 = far, 1 = near
      });
    }
  }

  /* ---------------- SHOOTING STARS ---------------- */
  let shootingStars = [];
  function maybeSpawnShootingStar(){
    if(reduceMotion) return;
    if(Math.random() < 0.0035 && shootingStars.length < 2){
      const y = Math.random()*H*0.5;
      shootingStars.push({
        x: Math.random()*W*0.3,
        y: y,
        vx: 6 + Math.random()*5,
        vy: 2 + Math.random()*2,
        life: 1
      });
    }
  }

  /* ---------------- GALAXY ---------------- */
  let galaxyRotation = 0;

  function drawGalaxy(cx, cy, scale, alpha, t){
    if(alpha <= 0.001) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(galaxyRotation);
    ctx.globalAlpha = alpha;

    // core glow
    let coreGrad = ctx.createRadialGradient(0,0,0,0,0, 90*scale);
    coreGrad.addColorStop(0, 'rgba(255,245,225,0.95)');
    coreGrad.addColorStop(0.3, 'rgba(255,210,160,0.55)');
    coreGrad.addColorStop(1, 'rgba(255,210,160,0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath(); ctx.arc(0,0,90*scale,0,Math.PI*2); ctx.fill();

    // spiral arms made of particles
    const arms = 3;
    const particlesPerArm = lowPower ? 110 : 220;
    for(let a=0; a<arms; a++){
      const armOffset = (Math.PI*2/arms)*a;
      for(let i=0;i<particlesPerArm;i++){
        const tt = i/particlesPerArm;
        const radius = tt * 340 * scale;
        const angle = armOffset + tt*6.2 + Math.sin(t*0.0002 + a)*0.1;
        const x = Math.cos(angle)*radius;
        const y = Math.sin(angle)*radius*0.42; // flatten for perspective
        const size = (1 - tt)*2.2 + 0.3;
        const hue = tt < 0.5 ? '255,225,190' : '124,180,255';
        ctx.globalAlpha = alpha * (1-tt) * 0.8;
        ctx.fillStyle = `rgba(${hue},${0.5 + Math.random()*0.4})`;
        ctx.beginPath();
        ctx.arc(x,y,size,0,Math.PI*2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /* ---------------- NEBULA ---------------- */
  const nebulaBlobs = [
    { x:0.25, y:0.35, r:0.34, color:'93,111,255', speed:0.00012, phase:0 },
    { x:0.7,  y:0.55, r:0.30, color:'157,111,255', speed:0.00009, phase:2 },
    { x:0.45, y:0.7,  r:0.26, color:'255,143,200', speed:0.00015, phase:4 },
    { x:0.6,  y:0.25, r:0.22, color:'124,232,255', speed:0.0001, phase:1 },
  ];

  function drawNebula(alpha, t, parallax){
    if(alpha <= 0.001) return;
    for(const b of nebulaBlobs){
      const driftX = Math.sin(t*b.speed + b.phase)*40;
      const driftY = Math.cos(t*b.speed*0.8 + b.phase)*30;
      const px = b.x*W + driftX + (mouseX-0.5)*parallax*30;
      const py = b.y*H + driftY + (mouseY-0.5)*parallax*30;
      const r = b.r * Math.max(W,H);
      const grad = ctx.createRadialGradient(px,py,0,px,py,r);
      grad.addColorStop(0, `rgba(${b.color},${0.22*alpha})`);
      grad.addColorStop(0.5, `rgba(${b.color},${0.10*alpha})`);
      grad.addColorStop(1, `rgba(${b.color},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px,py,r,0,Math.PI*2);
      ctx.fill();
    }
  }

  /* ---------------- BLACK HOLE ---------------- */
  let bhParticles = [];
  function initBHParticles(){
    bhParticles = [];
    const n = lowPower ? 70 : 140;
    for(let i=0;i<n;i++){
      bhParticles.push({
        angle: Math.random()*Math.PI*2,
        radius: 0.55 + Math.random()*0.9,
        speed: 0.004 + Math.random()*0.01,
        size: Math.random()*1.8 + 0.4
      });
    }
  }

  function drawBlackHole(cx, cy, bp, t){
    // bp: 0..1 envelope, rises through approach, peaks at horizon-crossing, falls away after
    if(bp <= 0.001) return;

    const maxR = Math.min(W,H);
    const eased = bp;
    // capped well below half the viewport so the sticky caption text never gets swallowed
    const horizonR = 14 + eased * maxR * 0.16;
    const diskR = horizonR * 2.6;

    ctx.save();
    ctx.globalAlpha = Math.min(1, bp*1.6);

    // accretion disk glow (behind)
    const diskGrad = ctx.createRadialGradient(cx,cy,horizonR*0.9, cx,cy, diskR);
    diskGrad.addColorStop(0, 'rgba(255,210,160,0.0)');
    diskGrad.addColorStop(0.35, `rgba(255,180,120,${0.55*eased})`);
    diskGrad.addColorStop(0.55, `rgba(255,140,200,${0.35*eased})`);
    diskGrad.addColorStop(0.8, `rgba(157,111,255,${0.18*eased})`);
    diskGrad.addColorStop(1, 'rgba(157,111,255,0)');
    ctx.fillStyle = diskGrad;
    ctx.beginPath(); ctx.arc(cx,cy,diskR,0,Math.PI*2); ctx.fill();

    // rotating plasma ring (ellipse to fake perspective tilt)
    ctx.save();
    ctx.translate(cx,cy);
    ctx.rotate(t*0.00018);
    ctx.scale(1, 0.32);
    const ringGrad = ctx.createConicGradient ? ctx.createConicGradient(t*0.0006, 0, 0) : null;
    for(let layer=0; layer<3; layer++){
      const rr = horizonR*1.15 + layer*horizonR*0.32;
      ctx.beginPath();
      ctx.arc(0,0,rr,0,Math.PI*2);
      ctx.lineWidth = horizonR*0.18;
      ctx.strokeStyle = `rgba(${layer===0?'255,210,160':layer===1?'255,150,210':'124,180,255'},${0.5*eased - layer*0.1})`;
      ctx.stroke();
    }
    ctx.restore();

    // particles being consumed (spiral inward)
    for(const p of bhParticles){
      p.angle += p.speed * (1+eased*2);
      p.radius -= 0.0009 * (1+eased*3);
      if(p.radius < 0.18){ p.radius = 0.55 + Math.random()*0.9; p.angle = Math.random()*Math.PI*2; }
      const rad = p.radius*diskR;
      const x = cx + Math.cos(p.angle)*rad;
      const y = cy + Math.sin(p.angle)*rad*0.32;
      ctx.globalAlpha = eased*0.85;
      ctx.fillStyle = 'rgba(255,225,200,0.9)';
      ctx.beginPath();
      ctx.arc(x,y,p.size,0,Math.PI*2);
      ctx.fill();
    }

    // event horizon (pure black, lensing halo)
    const haloGrad = ctx.createRadialGradient(cx,cy,horizonR*0.7, cx,cy, horizonR*1.5);
    haloGrad.addColorStop(0, 'rgba(0,0,0,1)');
    haloGrad.addColorStop(0.75, 'rgba(0,0,0,1)');
    haloGrad.addColorStop(0.85, 'rgba(124,232,255,0.4)');
    haloGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = haloGrad;
    ctx.beginPath(); ctx.arc(cx,cy,horizonR*1.5,0,Math.PI*2); ctx.fill();

    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(cx,cy,horizonR,0,Math.PI*2); ctx.fill();

    ctx.restore();
  }

  /* ---------------- MAIN LOOP ---------------- */
  let t0 = performance.now();
  let rafId = null;

  function frame(now){
    const t = now;
    galaxyRotation += 0.00006;
    mouseX += (targetMouseX - mouseX) * 0.04;
    mouseY += (targetMouseY - mouseY) * 0.04;

    // base wash
    ctx.fillStyle = '#000000';
    ctx.fillRect(0,0,W,H);

    const bgGrad = ctx.createRadialGradient(W*0.5, H*0.35, 0, W*0.5, H*0.5, Math.max(W,H)*0.9);
    bgGrad.addColorStop(0, '#040612');
    bgGrad.addColorStop(1, '#000000');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0,0,W,H);

    // ---- compute scene weights from scroll progress ----
    // progress 0..1 across whole page. Map narrative beats:
    const introFade   = clamp01(1 - progress*14);                 // stars always fade up from 0
    const galaxyAlpha = bell(progress, 0.231, 0.06);
    const nebulaAlpha = bell(progress, 0.324, 0.06);
    // bhProgress supplied externally with its own rise/fall envelope

    // starfield (always present, subtle parallax with mouse + depth)
    for(const s of stars){
      const tw = s.baseAlpha + Math.sin(t*s.twinkleSpeed + s.twinklePhase)*0.18;
      const px = s.x*W + (mouseX-0.5)*s.depth*18;
      const py = s.y*H + (mouseY-0.5)*s.depth*18;
      ctx.globalAlpha = Math.max(0, tw);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, py, s.r, 0, Math.PI*2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // shooting stars
    maybeSpawnShootingStar();
    shootingStars = shootingStars.filter(s => s.life > 0);
    for(const s of shootingStars){
      s.x += s.vx; s.y += s.vy; s.life -= 0.012;
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life);
      const grad = ctx.createLinearGradient(s.x, s.y, s.x - s.vx*8, s.y - s.vy*8);
      grad.addColorStop(0, 'rgba(255,255,255,0.95)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx*8, s.y - s.vy*8);
      ctx.stroke();
      ctx.restore();
    }

    // nebula layer
    drawNebula(nebulaAlpha, t, 1);

    // galaxy layer
    drawGalaxy(W*0.5, H*0.42, 1, galaxyAlpha, t);

    // black hole centerpiece
    if(bhProgress > 0.001){
      drawBlackHole(W*0.5, H*0.5, bhProgress, t);
    }

    // lensing overlay (CSS layer) intensity
    lensingOverlay.style.opacity = Math.min(0.85, bhProgress*1.1);
    const blurAmt = (bhProgress*5).toFixed(2);
    lensingOverlay.style.backdropFilter = `blur(${blurAmt}px)`;
    lensingOverlay.style.webkitBackdropFilter = `blur(${blurAmt}px)`;

    rafId = requestAnimationFrame(frame);
  }

  function clamp01(v){ return Math.max(0, Math.min(1, v)); }
  // bell-ish visibility window centered at `center` with half-width `width`
  function bell(p, center, width){
    const d = Math.abs(p - center);
    if(d > width) return 0;
    return 1 - (d/width);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', (e) => {
    targetMouseX = e.clientX / W;
    targetMouseY = e.clientY / H;
  });
  window.addEventListener('touchmove', (e) => {
    if(e.touches && e.touches[0]){
      targetMouseX = e.touches[0].clientX / W;
      targetMouseY = e.touches[0].clientY / H;
    }
  }, { passive:true });

  resize();
  initBHParticles();
  rafId = requestAnimationFrame(frame);

  // exposed API for main.js to drive the scene from scroll
  window.CosmosEngine = {
    setProgress(p){ progress = p; },
    setBlackHoleProgress(p){ bhProgress = clamp01(p); }
  };
})();
