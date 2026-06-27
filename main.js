/* ===================================================================
   MAIN — page choreography, intro sequence, nav, audio, interactivity
   =================================================================== */
(function(){
  const body = document.body;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- INTRO STARS (DOM sparkle layer for the intro only) ---------------- */
  const introStarsEl = document.getElementById('intro-stars');
  function buildIntroStars(){
    const frag = document.createDocumentFragment();
    const count = reduceMotion ? 40 : 90;
    for(let i=0;i<count;i++){
      const s = document.createElement('span');
      const size = Math.random()*2 + 0.6;
      s.style.position = 'absolute';
      s.style.left = (Math.random()*100) + '%';
      s.style.top = (Math.random()*100) + '%';
      s.style.width = size + 'px';
      s.style.height = size + 'px';
      s.style.borderRadius = '50%';
      s.style.background = '#fff';
      s.style.opacity = '0';
      s.style.boxShadow = '0 0 4px rgba(255,255,255,0.6)';
      s.style.animation = `introStarFade ${1.2 + Math.random()*1.8}s ease-out ${Math.random()*2.5}s forwards`;
      frag.appendChild(s);
    }
    introStarsEl.appendChild(frag);
  }
  const styleSheet = document.createElement('style');
  styleSheet.textContent = `
    @keyframes introStarFade { to { opacity: 0.9; } }
    #intro-stars{ position:absolute; inset:0; overflow:hidden; }
  `;
  document.head.appendChild(styleSheet);
  buildIntroStars();

  /* ---------------- BEGIN BUTTON ---------------- */
  const btnBegin = document.getElementById('btn-begin');
  const btnRestart = document.getElementById('btn-restart');
  const intro = document.getElementById('intro');

  // The intro section always stays in normal document flow at its full
  // height. "Dismissing" it is purely a visual fade + disabling its own
  // pointer-events so it doesn't intercept clicks once the user has moved
  // on — it never changes layout, because every scroll-progress calculation
  // elsewhere on the page depends on section offsets staying stable.
  function fadeIntroOut(){
    intro.style.transition = 'opacity 1s ease, transform 1.2s ease';
    intro.style.opacity = '0';
    intro.style.transform = 'scale(1.04)';
    intro.style.pointerEvents = 'none';
  }
  function fadeIntroIn(){
    intro.style.transition = 'opacity .6s ease, transform .6s ease';
    intro.style.opacity = '1';
    intro.style.transform = 'scale(1)';
    intro.style.pointerEvents = 'auto';
  }

  function dismissIntro(){
    fadeIntroOut();
    document.getElementById('section-birth').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  }
  btnBegin.addEventListener('click', dismissIntro);

  if(btnRestart){
    btnRestart.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      fadeIntroIn();
    });
  }

  // once the user scrolls roughly past the intro viewport, fade it out so it
  // doesn't sit there at opacity 1 behind the next section; scrolling back
  // up near the top brings it back. Purely cosmetic — layout never changes.
  let introVisible = true;
  function syncIntroVisibility(){
    const shouldBeVisible = window.scrollY < window.innerHeight * 0.7;
    if(shouldBeVisible && !introVisible){
      fadeIntroIn();
      introVisible = true;
    } else if(!shouldBeVisible && introVisible){
      fadeIntroOut();
      introVisible = false;
    }
  }
  window.addEventListener('scroll', syncIntroVisibility, { passive: true });

  /* ---------------- ORBIT NAV ---------------- */
  const orbitNav = document.getElementById('orbit-nav');
  const orbitToggle = document.getElementById('orbit-toggle');
  const orbitMenu = document.getElementById('orbit-menu');
  const orbitLabel = document.getElementById('orbit-progress-label');
  const navLinks = Array.from(orbitMenu.querySelectorAll('a'));

  orbitToggle.addEventListener('click', () => {
    orbitMenu.classList.toggle('open');
  });
  navLinks.forEach(link => {
    link.addEventListener('click', () => orbitMenu.classList.remove('open'));
  });

  /* ---------------- SCROLL-DRIVEN STATE ---------------- */
  const chapters = Array.from(document.querySelectorAll('.chapter'));
  const chapterInners = Array.from(document.querySelectorAll('.chapter-inner'));
  const bhSection = document.getElementById('section-blackhole');
  const bhReadout = document.getElementById('bh-readout');

  // reveal-on-scroll for chapter content
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if(entry.isIntersecting) entry.target.classList.add('in-view');
    });
  }, { threshold: 0.25 });
  chapterInners.forEach(el => io.observe(el));

  function smoothstep(x){
    x = Math.max(0, Math.min(1, x));
    return x*x*(3-2*x);
  }

  let ticking = false;
  function onScroll(){
    if(ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      updateScrollState();
      ticking = false;
    });
  }

  function updateScrollState(){
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const scrollY = window.scrollY;
    const progress = docH > 0 ? scrollY / docH : 0;

    if(window.CosmosEngine) window.CosmosEngine.setProgress(progress);

    // show orbit nav once user is past intro
    if(scrollY > window.innerHeight * 0.6){
      orbitNav.classList.add('visible');
    } else {
      orbitNav.classList.remove('visible');
    }

    // black hole local progress: the centerpiece text is `position: sticky`,
    // so the meaningful scroll window is while the section's top has scrolled
    // past the viewport top but its bottom hasn't yet reached the viewport top.
    // raw = 0 right when the sticky content locks into place (section top hits
    // viewport top); raw = 1 right when it unlocks (section bottom hits top).
    const rect = bhSection.getBoundingClientRect();
    const scrollableDistance = Math.max(1, rect.height - window.innerHeight);
    let raw = (-rect.top) / scrollableDistance;
    raw = Math.max(0, Math.min(1, raw));

    // envelope: ramp up over first 30% of the sticky window, hold near peak
    // through the middle, ramp back down over the last 35% so it reaches
    // exactly 0 by the time the section finishes scrolling past.
    let bp;
    if(raw < 0.30){
      bp = smoothstep(raw / 0.30);
    } else if(raw < 0.65){
      bp = 1;
    } else {
      bp = 1 - smoothstep((raw - 0.65) / 0.35);
    }
    bp = Math.max(0, Math.min(1, bp));

    if(window.CosmosEngine) window.CosmosEngine.setBlackHoleProgress(bp);
    if(bhReadout){
      if(bp > 0.92){
        bhReadout.textContent = 'EVENT HORIZON CROSSED';
      } else {
        const pct = Math.round((1 - bp) * 100);
        bhReadout.textContent = `DISTANCE TO HORIZON: ${pct}%`;
      }
    }

    // active nav highlighting
    let activeId = null;
    for(const ch of chapters){
      const r = ch.getBoundingClientRect();
      if(r.top < window.innerHeight*0.55 && r.bottom > window.innerHeight*0.45){
        activeId = ch.id;
        break;
      }
    }
    navLinks.forEach(link => {
      const match = link.getAttribute('href') === '#' + activeId;
      link.classList.toggle('active', match);
      if(match) orbitLabel.textContent = link.dataset.idx;
    });
  }

  window.addEventListener('scroll', onScroll, { passive:true });
  updateScrollState();

  /* ---------------- GALAXY TYPE SWITCHER ---------------- */
  const gtypeButtons = document.querySelectorAll('.gtype');
  const gtypeFact = document.getElementById('gtype-fact');
  const facts = {
    spiral: 'Our Milky Way is a barred spiral, roughly 100,000 light-years across, completing one rotation every 230 million years.',
    elliptical: 'Elliptical galaxies hold some of the oldest stars in the universe — vast, smooth, and largely finished forming new ones.',
    irregular: 'Irregular galaxies have no defined shape at all, often the result of gravitational collisions between two galaxies long ago.'
  };
  gtypeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      gtypeButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      gtypeFact.style.opacity = 0;
      setTimeout(() => {
        gtypeFact.textContent = facts[btn.dataset.type];
        gtypeFact.style.opacity = 1;
      }, 200);
    });
  });
  gtypeFact.style.transition = 'opacity .25s ease';

  /* ---------------- DARK MATTER FIELD (subtle drifting dim particles) ---------------- */
  const dmField = document.getElementById('dm-field');
  if(dmField && !reduceMotion){
    const n = 14;
    for(let i=0;i<n;i++){
      const dot = document.createElement('div');
      const size = Math.random()*3 + 1;
      dot.style.position = 'absolute';
      dot.style.left = Math.random()*100 + '%';
      dot.style.top = Math.random()*100 + '%';
      dot.style.width = size + 'px';
      dot.style.height = size + 'px';
      dot.style.borderRadius = '50%';
      dot.style.background = 'rgba(168,168,179,0.25)';
      dot.style.filter = 'blur(0.5px)';
      const dur = 14 + Math.random()*14;
      dot.style.animation = `dmDrift ${dur}s ease-in-out ${Math.random()*-dur}s infinite`;
      dmField.appendChild(dot);
    }
    const dmStyle = document.createElement('style');
    dmStyle.textContent = `
      @keyframes dmDrift {
        0%,100% { transform: translate(0,0); }
        50% { transform: translate(${(Math.random()*60-30).toFixed(0)}px, ${(Math.random()*60-30).toFixed(0)}px); }
      }
    `;
    document.head.appendChild(dmStyle);
  }

  /* ---------------- AMBIENT AUDIO ---------------- */
  const audioToggle = document.getElementById('audio-toggle');
  const iconOn = document.getElementById('audio-icon-on');
  const iconOff = document.getElementById('audio-icon-off');
  let audioCtx = null;
  let droneNodes = null;
  let audioOn = false;

  function initAudio(){
    if(audioCtx) return;
    try{
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const masterGain = audioCtx.createGain();
      masterGain.gain.value = 0;
      masterGain.connect(audioCtx.destination);

      // low drone
      const osc1 = audioCtx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.value = 55;
      const osc2 = audioCtx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.value = 82.5;
      const oscGain = audioCtx.createGain();
      oscGain.gain.value = 0.5;

      // gentle LFO on filter for "wind-like" movement
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 400;
      const lfo = audioCtx.createOscillator();
      lfo.frequency.value = 0.05;
      const lfoGain = audioCtx.createGain();
      lfoGain.gain.value = 150;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      osc1.connect(oscGain);
      osc2.connect(oscGain);
      oscGain.connect(filter);
      filter.connect(masterGain);

      osc1.start(); osc2.start(); lfo.start();

      droneNodes = { masterGain, osc1, osc2, lfo, filter };
    } catch(e){
      console.warn('Audio init failed', e);
    }
  }

  audioToggle.addEventListener('click', () => {
    audioOn = !audioOn;
    iconOn.style.display = audioOn ? 'block' : 'none';
    iconOff.style.display = audioOn ? 'none' : 'block';
    if(audioOn){
      initAudio();
      if(audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      if(droneNodes) droneNodes.masterGain.gain.linearRampToValueAtTime(0.05, audioCtx.currentTime + 1.5);
    } else if(droneNodes){
      droneNodes.masterGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.8);
    }
  });

})();
