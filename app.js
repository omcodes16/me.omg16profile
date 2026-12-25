/* ==========================================================================
   Om Giri Goswami — Flip-Book Portfolio JS (data.js driven)
   - Reads all content from window.PORTFOLIO_DATA
   - Under-3s 3D loading book (first visit only, Skip, tab pause, ?fps=1)
   - Working flip book: horizontal swipe/drag, corner click, buttons, keys
     (vertical swipe & wheel continue scrolling the page normally)
   - Web3Forms contact form (with honest fallback until access key is set)
   ========================================================================== */

(() => {
    'use strict';

    const DATA = window.PORTFOLIO_DATA;
    if (!DATA) return;

    const STORAGE_KEY = 'om_popup_book_seen_v8';
    const root = document.documentElement;
    const prefersReducedMotion =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const el = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    };

    /* ----------------------------------------------------------------------
       1. Complete Continuous 3D Hardcover Book Opening Sequence
          Single unbroken rAF timeline (zero cut shots):
          0.00–0.21  Arrive & orbit hardcover into hero 3/4 view + foil sweep
          0.18–0.42  Spine-hinged front cover opens (-175°) while centering spread
          0.37–0.72  4 staggered double-sided leaves peel & arch across the spine
          0.60–0.80  3D pop-up cards spring upright on the final spread
          0.80–1.00  Parting book-cover curtains & smooth 3D glide-to-dock onto hero
       ---------------------------------------------------------------------- */
    const introOverlay = document.getElementById('intro-overlay');
    const curtainLeft = document.getElementById('intro-curtain-left');
    const curtainRight = document.getElementById('intro-curtain-right');
    const curtainTrimLeft = curtainLeft?.querySelector('.curtain-trim');
    const curtainTrimRight = curtainRight?.querySelector('.curtain-trim');
    const introControls = introOverlay?.querySelector('.intro-controls');
    const heroFlipbookEl = document.getElementById('flipbook');
    const b3dStage = document.getElementById('b3d-stage');
    const b3dCamera = document.getElementById('b3d-camera');
    const b3dBook = document.getElementById('b3d-book');
    const b3dFront = document.getElementById('b3d-front');
    const b3dSpine = document.getElementById('b3d-spine');
    const b3dCoverFoil = document.getElementById('b3d-cover-foil');
    const b3dCoverInnerShade = document.getElementById('b3d-cover-inner-shade');
    const b3dFloorShadow = document.getElementById('b3d-floor-shadow');
    const b3dBlockRight = document.getElementById('b3d-block-right');
    const b3dBlockLeft = document.getElementById('b3d-block-left');
    const b3dRibbon = document.getElementById('b3d-ribbon');
    const b3dLeaves = Array.from(document.querySelectorAll('.b3d-leaf')).sort(
        (a, b) => Number(a.dataset.leaf) - Number(b.dataset.leaf)
    );
    const b3dLeafParts = b3dLeaves.map((leaf) => ({
        el: leaf,
        frontShade: leaf.querySelector('.b3d-leaf-front .b3d-leaf-shade'),
        frontSheen: leaf.querySelector('.b3d-leaf-front .b3d-leaf-sheen'),
        backShade: leaf.querySelector('.b3d-leaf-back .b3d-leaf-shade'),
        backSheen: leaf.querySelector('.b3d-leaf-back .b3d-leaf-sheen'),
    }));
    const b3dPopCards = Array.from(document.querySelectorAll('.b3d-pop-card'));

    const progressFill = document.getElementById('intro-progress-fill');
    const scrubThumb = document.getElementById('intro-scrub-thumb');
    const scrubEl = document.getElementById('intro-scrub');
    const progressPct = document.getElementById('intro-progress-pct');
    const captionEl = document.getElementById('intro-caption');
    const playToggleBtn = document.getElementById('intro-play-toggle');
    const toggleIconEl = document.getElementById('intro-toggle-icon');
    const skipBtn = document.getElementById('skip-intro');
    const replayIntroBtn = document.getElementById('replay-intro');

    const params = new URLSearchParams(window.location.search);
    const fpsEnabled = params.get('fps') === '1';
    const fpsHud = document.getElementById('fps-hud');
    const fpsNowEl = document.getElementById('fps-now');
    const fpsMinEl = document.getElementById('fps-min');
    const fpsReplayBtn = document.getElementById('fps-replay');

    const INTRO_IMAGES = [
        './images/profile.jpg',
        './images/weathergpt.jpg?v=20261225m',
        './images/jec-resolve.jpg',
        './images/robot.jpg',
    ];
    const INTRO_TOTAL_MS = 5400;
    const LEAF_WINDOWS = [
        { start: 0.36, end: 0.48, target: -174 },
        { start: 0.45, end: 0.57, target: -173 },
        { start: 0.54, end: 0.66, target: -172 },
        { start: 0.63, end: 0.75, target: -171 },
    ];
    const POP_CARD_TILTS = [-4, -1.5, 1, -1];

    const clamp01 = (v) => Math.max(0, Math.min(1, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const seg = (t, a, b) => clamp01((t - a) / (b - a));
    const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
    const easeInOutCubic = (x) =>
        x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    const easeInOutQuart = (x) =>
        x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
    const easeOutBack = (x, c1 = 1.45) => {
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    };

    let introRaf = 0;
    let loadTimer = 0;
    let introActive = false;
    let introUserPaused = false;
    let introTabPaused = false;
    let introScrubbing = false;
    let introElapsed = 0;
    let introLastNow = 0;

    // Cached dimensions & live hero book dock target (refreshed on start/replay/resize)
    let bookW = 300;
    let bookDepth = 40;
    let fitScaleOpen = 1;
    let dockOffsetX = 0;
    let dockOffsetY = 0;
    let dockScale = 0.8;

    // Smooth pointer parallax
    let ptrTargetX = 0;
    let ptrTargetY = 0;
    let ptrCurrX = 0;
    let ptrCurrY = 0;

    let fpsLastTs = 0;
    let fpsFrames = 0;
    let fpsWindow = 0;
    let fpsLowest = Infinity;

    function measureBook() {
        if (!introOverlay || !b3dBook) return;
        const measuredW = b3dBook.offsetWidth;
        if (measuredW > 0) bookW = measuredW;
        const measuredBd = b3dSpine ? b3dSpine.offsetWidth : 0;
        if (measuredBd > 0) {
            bookDepth = measuredBd;
        } else {
            const rawBd = parseFloat(window.getComputedStyle(introOverlay).getPropertyValue('--bd'));
            if (Number.isFinite(rawBd) && rawBd > 0) bookDepth = rawBd;
        }
        const vw = window.innerWidth || 1024;
        const vh = window.innerHeight || 768;
        const spreadW = bookW * 2 + 34;
        fitScaleOpen = vw < spreadW ? Math.max(0.72, vw / spreadW) : 1;

        // Compute smooth 3D dock destination matching the live hero #flipbook slot
        if (heroFlipbookEl) {
            const r = heroFlipbookEl.getBoundingClientRect();
            if (r.width > 60 && r.height > 60) {
                const stageCx = vw * 0.5;
                const stageCy = (vh - 68) * 0.5;
                dockOffsetX = r.left + r.width * 0.5 - stageCx;
                dockOffsetY = r.top + r.height * 0.5 - stageCy;
                dockScale = Math.max(0.56, Math.min(0.92, r.width / (bookW * 2)));
            }
        }
    }

    function updatePlayButtonUI() {
        const paused = introUserPaused || introScrubbing;
        if (toggleIconEl) toggleIconEl.textContent = paused ? '▶' : '❚❚';
        if (playToggleBtn) {
            playToggleBtn.setAttribute(
                'aria-label',
                paused ? 'Play opening animation' : 'Pause opening animation'
            );
        }
    }

    function setLoadProgress(ratio) {
        const c = clamp01(ratio);
        const pct = Math.round(c * 100);
        if (progressFill) progressFill.style.transform = `scaleX(${c.toFixed(4)})`;
        if (scrubThumb) scrubThumb.style.left = `${(c * 100).toFixed(2)}%`;
        if (progressPct) progressPct.textContent = `${pct}%`;
        if (scrubEl) scrubEl.setAttribute('aria-valuenow', String(pct));
    }

    function setIntroState(state) {
        if (root.getAttribute('data-intro') !== state) {
            root.setAttribute('data-intro', state);
        }
    }

    function updateCaption(t) {
        if (!captionEl) return;
        if (t < 0.19) captionEl.textContent = 'Setting the folio…';
        else if (t < 0.39) captionEl.textContent = 'Opening hardcover…';
        else if (t < 0.72) captionEl.textContent = 'Turning chapters…';
        else if (t < 0.87) captionEl.textContent = 'Pop-up spread ready';
        else captionEl.textContent = 'Entering portfolio…';
    }

    // Renders the complete volumetric 3D scene for any normalized time t ∈ [0, 1]
    function renderIntroFrame(tRaw) {
        const t = clamp01(tRaw);
        const bdHalf = bookDepth * 0.5;
        const pageGap = Math.max(2.2, (bookDepth - 14) / 6);

        // Smooth pointer parallax
        ptrCurrX += (ptrTargetX - ptrCurrX) * 0.09;
        ptrCurrY += (ptrTargetY - ptrCurrY) * 0.09;

        // 1. Arrival & orbit (0.00 -> 0.21)
        const arrive = easeOutCubic(seg(t, 0.0, 0.21));
        const arriveBounce = easeOutBack(seg(t, 0.0, 0.22), 1.05);

        // 2. Hardcover open (0.16 -> 0.36 — finishes completely before Leaf 0 starts turning!)
        const openRaw = seg(t, 0.16, 0.36);
        const openP = easeInOutCubic(openRaw);
        const coverAngle = lerp(0, -175, openP);
        // Hinge smoothly travels from front (+bdHalf) to flush beside back board (-bdHalf + 1.5)
        const coverZ = lerp(bdHalf, -bdHalf + 1.5, openP);

        // 3. Leaf progress tracking (generous stagger prevents any two leaves intersecting)
        let turnedSum = 0;
        const leafStates = LEAF_WINDOWS.map((win, idx) => {
            const lp = easeInOutCubic(seg(t, win.start, win.end));
            turnedSum += lp;
            return { idx, lp, angle: lerp(0, win.target, lp) };
        });
        const avgTurned = turnedSum / LEAF_WINDOWS.length;

        // 4. Parting book-cover curtains & 3D glide-to-dock transition (0.82 -> 1.00)
        const curtainP = easeInOutQuart(seg(t, 0.83, 1.0));
        const dockP = easeInOutCubic(seg(t, 0.82, 0.98));
        const settleP = easeInOutCubic(seg(t, 0.72, 0.82));
        const bookFadeP = easeInOutCubic(seg(t, 0.87, 0.99));

        // 5. Camera transform (single unbroken orbit + graceful dock glide!)
        let camRotX = lerp(32, 16, arrive);
        camRotX = lerp(camRotX, 11, openP);
        camRotX = lerp(camRotX, 9, settleP);
        camRotX = lerp(camRotX, 4, dockP);

        let camRotY = lerp(-42, -19, arrive);
        camRotY = lerp(camRotY, -2, openP);
        camRotY = lerp(camRotY, 0, settleP);
        camRotY = lerp(camRotY, -12, dockP);

        let camRotZ = lerp(-6, -1.4, arrive);
        camRotZ = lerp(camRotZ, 0, openP);
        camRotZ = lerp(camRotZ, 1.2, dockP);

        const camX = lerp(0, dockOffsetX, dockP);
        const camY = lerp(42, 0, arriveBounce) - Math.sin(openP * Math.PI) * 10 + lerp(0, dockOffsetY, dockP);
        const camZ = lerp(-240, 0, arrive) - lerp(0, 60, dockP);

        const baseScale = lerp(0.84, 1, arriveBounce);
        const spreadFit = lerp(1, fitScaleOpen, openP);
        const targetDockScale = dockScale / Math.max(0.5, spreadFit);
        const camScale = baseScale * spreadFit * lerp(1, targetDockScale, dockP);

        const parWeight = 1 - dockP;
        const parY = ptrCurrX * 7 * parWeight;
        const parX = -ptrCurrY * 5 * parWeight;

        if (b3dCamera) {
            b3dCamera.style.transform =
                `translate3d(${camX.toFixed(2)}px, ${camY.toFixed(2)}px, ${camZ.toFixed(1)}px) ` +
                `scale(${camScale.toFixed(4)}) ` +
                `rotateX(${(camRotX + parX).toFixed(2)}deg) ` +
                `rotateY(${(camRotY + parY).toFixed(2)}deg) ` +
                `rotateZ(${camRotZ.toFixed(2)}deg)`;
        }

        // Shift book right by half a cover width as the cover opens so the 2-page spread stays centered!
        const bookShiftX = bookW * 0.5 * openP;
        if (b3dBook) {
            b3dBook.style.transform = `translate3d(${bookShiftX.toFixed(2)}px, 0px, 0px)`;
        }

        // Dynamic floor shadow tracks spread width & gently softens away as book glides off table
        if (b3dFloorShadow) {
            const shShiftX = -bookW * 0.5 * openP;
            const shScaleX = lerp(0.92, 1.98, openP) * lerp(1, 0.85, dockP);
            const shScaleY = lerp(0.75, 1.05, arrive) * lerp(1, 0.6, dockP);
            const shOpacity = lerp(0.28, 0.9, arrive) * (1 - dockP);
            b3dFloorShadow.style.transform =
                `translate3d(${shShiftX.toFixed(1)}px, 0px, -40px) ` +
                `scale(${shScaleX.toFixed(3)}, ${shScaleY.toFixed(3)})`;
            b3dFloorShadow.style.opacity = shOpacity.toFixed(3);
        }

        // Front hardcover rotation, hinge depth, z-order swap at -90deg
        if (b3dFront) {
            b3dFront.style.transform =
                `translateZ(${coverZ.toFixed(2)}px) rotateY(${coverAngle.toFixed(2)}deg)`;
            b3dFront.style.zIndex = coverAngle > -90 ? '40' : '4';
        }

        // Diagonal specular foil sweep across closed cover (strictly inset:0 — zero 3D plane tearing)
        if (b3dCoverFoil) {
            const foilP = seg(t, 0.06, 0.28);
            const foilPos = lerp(0, 100, easeInOutCubic(foilP));
            const foilOpacity = Math.sin(foilP * Math.PI) * 0.9 * (1 - openP);
            b3dCoverFoil.style.backgroundPosition = `${foilPos.toFixed(1)}% 0%`;
            b3dCoverFoil.style.opacity = foilOpacity.toFixed(3);
        }

        if (b3dCoverInnerShade) {
            b3dCoverInnerShade.style.opacity = (Math.sin(openP * Math.PI) * 0.58).toFixed(3);
        }

        // Volumetric cloth spine compresses smoothly behind the hinge as cover lays flat open
        if (b3dSpine) {
            const spineZ = lerp(0, -bdHalf, openP);
            const spineScaleX = lerp(1, 0.34, openP);
            b3dSpine.style.transform =
                `translateZ(${spineZ.toFixed(2)}px) rotateY(-90deg) scaleX(${spineScaleX.toFixed(3)})`;
            b3dSpine.style.opacity = (1 - bookFadeP * 0.5).toFixed(3);
        }

        // Right & left page-block thickness rims
        if (b3dBlockRight) {
            const blockFade = clamp01(1 - Math.max(0, avgTurned - 0.1) * 1.12);
            b3dBlockRight.style.opacity = blockFade.toFixed(3);
        }
        if (b3dBlockLeft) {
            const leftStackVis = clamp01((avgTurned - 0.15) * 1.4);
            b3dBlockLeft.style.opacity = leftStackVis.toFixed(3);
        }

        // 4 double-sided flipping leaves with smooth parabolic Z-lift & monotonic stack order
        leafStates.forEach(({ idx, lp, angle }) => {
            const part = b3dLeafParts[idx];
            if (!part) return;
            const rightZ = -bdHalf + 6 + (LEAF_WINDOWS.length - 1 - idx) * pageGap;
            const leftZ = -bdHalf + 5 + idx * pageGap;
            const archZ = Math.sin(lp * Math.PI) * 10;
            const leafZ = lerp(rightZ, leftZ, lp) + archZ;

            part.el.style.transform =
                `translateZ(${leafZ.toFixed(2)}px) rotateY(${angle.toFixed(2)}deg)`;
            // Swap stacking order exactly at vertical (-90°) so leaves never intersect or flicker!
            part.el.style.zIndex = angle > -90 ? String(10 + (LEAF_WINDOWS.length - idx)) : String(20 + idx);

            const shade = Math.sin(lp * Math.PI) * 0.66;
            const sheen = Math.sin(lp * Math.PI) * 0.36;
            if (part.frontShade) part.frontShade.style.opacity = (angle > -90 ? shade : 0).toFixed(3);
            if (part.frontSheen) part.frontSheen.style.opacity = (angle > -90 ? sheen : 0).toFixed(3);
            if (part.backShade) part.backShade.style.opacity = (angle <= -90 ? shade : 0).toFixed(3);
            if (part.backSheen) part.backSheen.style.opacity = (angle <= -90 ? sheen : 0).toFixed(3);
        });

        // Hanging bookmark ribbon gently sways above the spine gutter with zero clipping
        if (b3dRibbon) {
            const sway =
                Math.sin(t * Math.PI * 5.2) * (1 - t * 0.55) * 6 * arrive +
                Math.sin(openP * Math.PI) * -4.5;
            const ribbonZ = -bdHalf + 11 + LEAF_WINDOWS.length * pageGap;
            b3dRibbon.style.transform =
                `translateZ(${ribbonZ.toFixed(2)}px) rotateZ(${sway.toFixed(2)}deg)`;
            b3dRibbon.style.opacity = (0.35 + 0.65 * openP).toFixed(3);
        }

        // 3D Pop-Up Diorama stays flat & hidden until Leaf 3 has cleared vertical (zero poking through!)
        b3dPopCards.forEach((card, idx) => {
            const cardStart = 0.69 + idx * 0.018;
            const cardP = clamp01(seg(t, cardStart, cardStart + 0.075));
            const spring = easeOutBack(cardP, 1.4);
            const popZ = lerp(0, 10 + idx * 3, spring);
            const tiltX = lerp(38, idx === 0 ? -4 : -7, spring);
            const scale = lerp(0.9, 1, spring);
            const rotZ = POP_CARD_TILTS[idx] || 0;
            card.style.transform =
                `translateZ(${popZ.toFixed(2)}px) rotateX(${tiltX.toFixed(2)}deg) ` +
                `rotateZ(${rotZ}deg) scale(${scale.toFixed(3)})`;
            card.style.opacity = cardP <= 0 ? '0' : clamp01(0.35 + cardP * 1.1).toFixed(3);
        });

        // Soft feathered studio curtains glide seamlessly outward (±124% clears the 110px feather!)
        const shiftPct = (curtainP * 124).toFixed(2);
        const trimOp = clamp01(seg(t, 0.82, 0.88) * (1 - seg(t, 0.96, 1.0))).toFixed(3);
        if (curtainLeft) curtainLeft.style.transform = `translate3d(-${shiftPct}%, 0, 0)`;
        if (curtainRight) curtainRight.style.transform = `translate3d(${shiftPct}%, 0, 0)`;
        if (curtainTrimLeft) curtainTrimLeft.style.opacity = trimOp;
        if (curtainTrimRight) curtainTrimRight.style.opacity = trimOp;

        // Stage smoothly fades right as the 3D book docks softly onto the live hero flipbook
        if (b3dStage) {
            const stageFade = easeInOutCubic(seg(t, 0.86, 0.97));
            b3dStage.style.opacity = (1 - stageFade).toFixed(3);
        }
        if (introControls) {
            const hudFade = easeInOutCubic(seg(t, 0.80, 0.90));
            introControls.style.opacity = (1 - hudFade).toFixed(3);
            introControls.style.transform = `translate3d(0, ${(hudFade * 16).toFixed(1)}px, 0)`;
        }
        if (introOverlay) {
            introOverlay.style.opacity = '1';
        }

        setIntroState(t >= 0.82 ? 'zooming' : 'playing');
        setLoadProgress(t);
        updateCaption(t);
    }

    function updateFpsUI(val, minVal) {
        if (!fpsEnabled) return;
        if (fpsNowEl && typeof val === 'number') fpsNowEl.textContent = String(Math.round(val));
        if (fpsMinEl) fpsMinEl.textContent = Number.isFinite(minVal) ? String(Math.round(minVal)) : '--';
    }

    function resetFps() {
        fpsLastTs = 0;
        fpsFrames = 0;
        fpsWindow = 0;
        fpsLowest = Infinity;
        if (fpsNowEl) fpsNowEl.textContent = '--';
        if (fpsMinEl) fpsMinEl.textContent = '--';
    }

    if (fpsEnabled && fpsHud) {
        fpsHud.hidden = false;
        if (prefersReducedMotion) {
            fpsHud.appendChild(el('span', '', 'OS Reduce Motion: ON'));
        }
    }

    function sampleFps(now) {
        if (!fpsEnabled) return;
        if (!fpsLastTs) {
            fpsLastTs = now;
            return;
        }
        const dt = now - fpsLastTs;
        fpsLastTs = now;
        if (dt <= 0 || dt > 120) return;
        fpsFrames += 1;
        fpsWindow += dt;
        if (fpsWindow >= 160) {
            const fps = (fpsFrames * 1000) / fpsWindow;
            if (fps < fpsLowest) fpsLowest = fps;
            updateFpsUI(fps, fpsLowest);
            fpsFrames = 0;
            fpsWindow = 0;
        }
    }

    function stopIntroTimers() {
        if (introRaf) {
            window.cancelAnimationFrame(introRaf);
            introRaf = 0;
        }
        if (loadTimer) {
            window.clearTimeout(loadTimer);
            loadTimer = 0;
        }
    }

    function resetIntroChrome() {
        if (introOverlay) introOverlay.style.opacity = '';
        if (b3dStage) b3dStage.style.opacity = '';
        if (curtainLeft) curtainLeft.style.transform = '';
        if (curtainRight) curtainRight.style.transform = '';
        if (curtainTrimLeft) curtainTrimLeft.style.opacity = '';
        if (curtainTrimRight) curtainTrimRight.style.opacity = '';
        if (introControls) {
            introControls.style.opacity = '';
            introControls.style.transform = '';
        }
    }

    function finishIntro() {
        stopIntroTimers();
        introActive = false;
        introUserPaused = false;
        introTabPaused = false;
        introScrubbing = false;
        introElapsed = INTRO_TOTAL_MS;
        resetIntroChrome();
        setLoadProgress(1);
        setIntroState('ready');
        updatePlayButtonUI();
        try {
            localStorage.setItem(STORAGE_KEY, '1');
        } catch (e) {
            // Private browsing can block localStorage
        }
    }

    function tickIntro(now) {
        if (!introActive) return;
        sampleFps(now);
        if (!introUserPaused && !introTabPaused && !introScrubbing) {
            if (!introLastNow) introLastNow = now;
            introElapsed += Math.min(50, Math.max(0, now - introLastNow));
            introLastNow = now;
        } else {
            introLastNow = now;
        }

        const t = clamp01(introElapsed / INTRO_TOTAL_MS);
        renderIntroFrame(t);

        if (t >= 1 && !introScrubbing && !introUserPaused) {
            finishIntro();
            return;
        }
        introRaf = window.requestAnimationFrame(tickIntro);
    }

    function beginOpenAnimation() {
        stopIntroTimers();
        resetIntroChrome();
        measureBook();
        introActive = true;
        introUserPaused = false;
        introTabPaused = Boolean(document.hidden);
        introScrubbing = false;
        introElapsed = 0;
        introLastNow = 0;
        ptrTargetX = 0;
        ptrTargetY = 0;
        ptrCurrX = 0;
        ptrCurrY = 0;
        if (introOverlay) introOverlay.style.opacity = '1';
        resetFps();
        updatePlayButtonUI();
        renderIntroFrame(0);
        if (!introTabPaused) introRaf = window.requestAnimationFrame(tickIntro);
    }

    function startIntro() {
        if (prefersReducedMotion) {
            finishIntro();
            return;
        }
        measureBook();
        introActive = true;
        setIntroState('loading');
        renderIntroFrame(0);

        let loaded = 0;
        let started = false;
        const done = () => {
            if (started) return;
            loaded += 1;
            if (loaded >= INTRO_IMAGES.length) {
                started = true;
                if (introActive) beginOpenAnimation();
            }
        };

        INTRO_IMAGES.forEach((src) => {
            const img = new Image();
            img.onload = done;
            img.onerror = done;
            img.src = src;
        });

        // Fallback so slow connections still begin smoothly
        loadTimer = window.setTimeout(() => {
            if (!started && introActive) {
                started = true;
                beginOpenAnimation();
            }
        }, 1200);
    }

    function replayOpening() {
        if (prefersReducedMotion) return;
        window.scrollTo({ top: 0, behavior: 'auto' });
        stopIntroTimers();
        beginOpenAnimation();
    }

    function toggleIntroPlayback() {
        if (!introActive) return;
        if (introElapsed >= INTRO_TOTAL_MS - 16) {
            introElapsed = 0;
        }
        introUserPaused = !introUserPaused;
        introLastNow = 0;
        updatePlayButtonUI();
        if (!introRaf && !introTabPaused) {
            introRaf = window.requestAnimationFrame(tickIntro);
        }
    }

    function scrubToClientX(clientX) {
        if (!scrubEl) return;
        const rect = scrubEl.getBoundingClientRect();
        if (rect.width <= 0) return;
        const ratio = clamp01((clientX - rect.left) / rect.width);
        introElapsed = ratio * INTRO_TOTAL_MS;
        renderIntroFrame(ratio);
    }

    if (scrubEl) {
        scrubEl.addEventListener('pointerdown', (e) => {
            if (!introActive) return;
            introScrubbing = true;
            scrubEl.setPointerCapture?.(e.pointerId);
            updatePlayButtonUI();
            scrubToClientX(e.clientX);
        });
        scrubEl.addEventListener('pointermove', (e) => {
            if (!introScrubbing) return;
            scrubToClientX(e.clientX);
        });
        const endScrub = () => {
            if (!introScrubbing) return;
            introScrubbing = false;
            introLastNow = 0;
            updatePlayButtonUI();
            if (introElapsed >= INTRO_TOTAL_MS * 0.995) {
                finishIntro();
            }
        };
        scrubEl.addEventListener('pointerup', endScrub);
        scrubEl.addEventListener('pointercancel', endScrub);
        scrubEl.addEventListener('keydown', (e) => {
            if (!introActive) return;
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault();
                introUserPaused = true;
                const delta = e.key === 'ArrowRight' ? 0.04 : -0.04;
                introElapsed = clamp01(introElapsed / INTRO_TOTAL_MS + delta) * INTRO_TOTAL_MS;
                updatePlayButtonUI();
                renderIntroFrame(introElapsed / INTRO_TOTAL_MS);
            }
        });
    }

    // Subtle live 3D camera parallax during the opening sequence
    b3dStage?.addEventListener('pointermove', (e) => {
        if (!introActive || e.pointerType === 'touch') return;
        ptrTargetX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        ptrTargetY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    });
    b3dStage?.addEventListener('pointerleave', () => {
        ptrTargetX = 0;
        ptrTargetY = 0;
    });

    window.addEventListener('resize', () => {
        if (introActive) measureBook();
    }, { passive: true });

    window.addEventListener('keydown', (e) => {
        if (!introActive) return;
        if (e.code === 'Space' && e.target === document.body) {
            e.preventDefault();
            toggleIntroPlayback();
        }
    });

    // Block accidental wheel/touch scrolling behind the fixed intro overlay
    introOverlay?.addEventListener('wheel', (e) => {
        if (introActive) e.preventDefault();
    }, { passive: false });
    introOverlay?.addEventListener('touchmove', (e) => {
        if (introActive && !introScrubbing) e.preventDefault();
    }, { passive: false });

    playToggleBtn?.addEventListener('click', toggleIntroPlayback);
    skipBtn?.addEventListener('click', finishIntro);
    replayIntroBtn?.addEventListener('click', replayOpening);
    fpsReplayBtn?.addEventListener('click', replayOpening);

    document.addEventListener('visibilitychange', () => {
        if (!introActive) return;
        if (document.hidden) {
            introTabPaused = true;
            if (introRaf) {
                window.cancelAnimationFrame(introRaf);
                introRaf = 0;
            }
        } else {
            introTabPaused = false;
            introLastNow = 0;
            fpsLastTs = 0;
            introRaf = window.requestAnimationFrame(tickIntro);
        }
    });

    if (root.getAttribute('data-intro') === 'loading') {
        startIntro();
    } else {
        setLoadProgress(1);
    }

    /* ----------------------------------------------------------------------
       2. Flipbook engine (data.js driven)
          - Custom layouts for all 10 spreads
          - Dynamic left/right page stack thickness
          - Cursor tilt, raised layers, sheen sweep, multi-sheet jumps
          - Unified click and horizontal drag handling (WAAPI)
          - Auto-flip toggle, optional flip SFX, and headline peek triggers
       ---------------------------------------------------------------------- */
    function buildBookPages() {
        const pages = [];

        // Ch 01: Profile intro
        pages.push({
            kind: 'intro',
            label: 'Profile',
            chip: 'CHAPTER 01',
            image: DATA.profile.photo,
            imageAlt: DATA.profile.name,
            title: DATA.profile.name,
            target: '#about',
        });

        // Ch 02-06: One spread per project
        DATA.projects.forEach((p, idx) => {
            pages.push({
                kind: 'project',
                label: `Project ${p.number}`,
                chip: `PG ${String(idx + 2).padStart(2, '0')}`,
                image: p.image,
                imageAlt: p.imageAlt,
                title: p.title,
                badge: p.badge || '',
                text: `${p.shortSummary} Role: ${p.role}.`,
                tools: p.tools.slice(0, 4),
                target: `#project-${p.id}`,
            });
        });

        // Ch 07: Visual B.Tech Journey mini-roadmap
        pages.push({
            kind: 'journey',
            label: 'Journey',
            chip: 'PG 07',
            title: 'My B.Tech Journey',
            target: '#about-journey',
        });

        // Ch 08: Color-coded skills folder tabs
        pages.push({
            kind: 'skills',
            label: 'Skills',
            chip: 'PG 08',
            title: 'Toolkit',
            target: '#skills',
        });

        // Ch 09: Achievements ticket stack
        pages.push({
            kind: 'awards',
            label: 'Awards',
            chip: 'PG 09',
            title: 'Achievements',
            target: '#achievements',
        });

        // Ch 10: Contact postcard with quick copy
        pages.push({
            kind: 'contact',
            label: 'Contact',
            chip: 'PG 10',
            title: "Let's connect",
            target: '#contact',
        });

        return pages;
    }

    const bookPages = buildBookPages();
    let currentPageIdx = 0;
    let isFlipping = false;
    let hintDismissed = false;
    let sfxEnabled = false;
    let audioCtx = null;
    let autoPlayTimer = 0;
    let autoPlayOn = false;

    const flipbookStage = document.getElementById('flipbook-stage');
    const flipbook = document.getElementById('flipbook');
    const flipPageCurrent = document.getElementById('flip-page-current');
    const flipLeaf = document.getElementById('flip-leaf');
    const flipLeafFront = document.getElementById('flip-leaf-front');
    const flipLeafBack = document.getElementById('flip-leaf-back');
    const flipCascade = document.getElementById('flip-cascade');
    const flipShade = document.getElementById('flip-shade');
    const flipSheen = document.getElementById('flip-sheen');
    const bookPrevBtn = document.getElementById('book-prev');
    const bookNextBtn = document.getElementById('book-next');
    const cornerPrev = document.getElementById('corner-prev');
    const cornerNext = document.getElementById('corner-next');
    const bookCounter = document.getElementById('book-counter');
    const bookDotsWrap = document.getElementById('book-dots');
    const bookHint = document.getElementById('book-hint');
    const bookAutoplayBtn = document.getElementById('book-autoplay');
    const bookSfxBtn = document.getElementById('book-sfx');
    const bookRibbonTab = document.getElementById('book-ribbon-tab');
    const viewport = document.getElementById('flipbook-viewport');

    /* Procedural soft paper-flip swoosh via Web Audio (zero external assets) */
    function playPaperFlipSound(heavy = false) {
        if (!sfxEnabled) return;
        try {
            if (!audioCtx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return;
                audioCtx = new AC();
            }
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const dur = heavy ? 0.22 : 0.14;
            const bufferSize = Math.floor(audioCtx.sampleRate * dur);
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                const env = Math.sin((i / bufferSize) * Math.PI);
                data[i] = (Math.random() * 2 - 1) * env * 0.24;
            }
            const src = audioCtx.createBufferSource();
            src.buffer = buffer;

            const filter = audioCtx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(heavy ? 900 : 1200, audioCtx.currentTime);
            filter.frequency.exponentialRampToValueAtTime(420, audioCtx.currentTime + dur);
            filter.Q.value = 0.8;

            const gain = audioCtx.createGain();
            gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
            gain.gain.linearRampToValueAtTime(0.28, audioCtx.currentTime + 0.025);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);

            src.connect(filter);
            filter.connect(gain);
            gain.connect(audioCtx.destination);
            src.start();
        } catch (e) {
            // Audio blocked or unsupported — fail silently
        }
    }

    function dismissHint() {
        if (hintDismissed) return;
        hintDismissed = true;
        bookHint?.classList.add('is-dismissed');
    }

    function updateStackThickness(idx) {
        if (!flipbook) return;
        const maxIdx = Math.max(1, bookPages.length - 1);
        const left = idx / maxIdx;
        const right = 1 - left;
        flipbook.style.setProperty('--stack-left', left.toFixed(3));
        flipbook.style.setProperty('--stack-right', right.toFixed(3));
    }

    function buildBookDots() {
        if (!bookDotsWrap) return;
        bookDotsWrap.replaceChildren();
        bookPages.forEach((p, idx) => {
            const dot = el('button', 'book-dot');
            dot.type = 'button';
            dot.setAttribute('role', 'tab');
            dot.setAttribute('aria-label', `Go to page ${idx + 1}: ${p.title}`);
            dot.title = `${idx + 1}. ${p.title}`;
            dot.addEventListener('click', () => {
                stopAutoPlay();
                goToPage(idx);
            });
            bookDotsWrap.appendChild(dot);
        });
    }

    function populateLeafBack(idx) {
        if (!flipLeafBack) return;
        const p = bookPages[idx];
        const plate = el('div', 'flip-back-plate');
        plate.appendChild(el('span', 'flip-back-num', p ? p.chip : ''));
        plate.appendChild(el('span', 'flip-back-label', p ? p.label : ''));
        plate.appendChild(el('strong', 'flip-back-title', p ? p.title : ''));
        flipLeafBack.replaceChildren(plate);
    }

    function makeReadMoreLink(page, label = 'Read more') {
        const link = el('a', 'page-readmore pop-layer pop-z-2', label);
        link.href = page.target;
        link.addEventListener('click', (e) => {
            stopAutoPlay();
            launchFromBook(e, page);
        });
        return link;
    }

    function populatePage(container, idx) {
        const page = bookPages[idx];
        if (!container || !page) return;
        container.replaceChildren();
        container.classList.remove('is-popped');

        // Shared editorial header bar
        const meta = el('div', 'page-meta');
        meta.appendChild(el('span', '', page.label));
        meta.appendChild(el('span', 'page-badge-chip pop-layer pop-z-2', page.chip));
        container.appendChild(meta);

        // Ch 01: Editorial Portrait Intro
        if (page.kind === 'intro') {
            const grid = el('div', 'intro-page-grid');

            const photoBox = el('div', 'intro-page-photo pop-layer pop-z-1');
            const img = document.createElement('img');
            img.src = page.image;
            img.alt = page.imageAlt || page.title;
            img.draggable = false;
            photoBox.appendChild(img);
            photoBox.appendChild(el('span', 'intro-photo-tag', `${DATA.profile.collegeShort} · ${DATA.profile.graduation}`));

            const info = el('div', 'intro-page-info');
            const nameHeading = el('h3', 'intro-page-name pop-layer pop-z-2');
            nameHeading.appendChild(document.createTextNode('Om Giri'));
            nameHeading.appendChild(document.createElement('br'));
            nameHeading.appendChild(document.createTextNode('Goswami'));

            const facts = el('ul', 'intro-page-facts pop-layer pop-z-1');
            facts.appendChild(el('li', '', DATA.profile.degree));
            facts.appendChild(el('li', '', DATA.profile.collegeShort));
            facts.appendChild(el('li', '', `Class of ${DATA.profile.graduation}`));

            const stamp = el('span', 'intro-mini-stamp pop-layer pop-z-3', 'Web · AI · Robotics');
            const link = makeReadMoreLink(page);
            const hint = el('p', 'intro-page-hint', 'flip or swipe to explore →');

            info.append(nameHeading, facts, stamp, link, hint);
            grid.append(photoBox, info);
            container.appendChild(grid);
            return;
        }

        // Ch 02–06: Project Easel Spread
        if (page.kind === 'project') {
            const mediaWrap = el('div', 'proj-page-media-wrap pop-layer pop-z-1');
            const media = el('div', 'page-media');
            const img = document.createElement('img');
            img.src = page.image;
            img.alt = page.imageAlt || page.title;
            img.draggable = false;
            media.appendChild(img);
            mediaWrap.appendChild(media);
            if (page.badge) {
                mediaWrap.appendChild(el('span', 'proj-pop-badge pop-layer pop-z-3', page.badge));
            }
            container.appendChild(mediaWrap);

            const head = el('div', 'proj-page-head');
            head.appendChild(el('h3', 'page-title pop-layer pop-z-2', page.title));
            container.appendChild(head);

            container.appendChild(el('p', 'page-text', page.text));

            const toolsUl = el('ul', 'page-tools-row pop-layer pop-z-1');
            page.tools.forEach((t) => toolsUl.appendChild(el('li', '', t)));
            container.appendChild(toolsUl);

            const foot = el('div', 'page-footer-row');
            foot.appendChild(makeReadMoreLink(page, 'Open case →'));
            container.appendChild(foot);
            return;
        }

        // Ch 07: Visual Journey Mini-Roadmap
        if (page.kind === 'journey') {
            container.appendChild(el('h3', 'page-title pop-layer pop-z-2', page.title));
            const grid = el('div', 'book-journey-grid pop-layer pop-z-1');
            DATA.semesters.forEach((s) => {
                const tile = el('div', `book-sem-tile is-${s.status}`);
                tile.appendChild(el('strong', '', s.sem));
                tile.appendChild(el('span', '', s.status === 'current' ? 'NOW' : s.status === 'completed' ? 'Done' : s.status === 'next' ? 'Next' : 'Plan'));
                grid.appendChild(tile);
            });
            container.appendChild(grid);
            container.appendChild(el('p', 'book-journey-note pop-layer pop-z-2', 'Currently in Sem 3 at JEC Jabalpur · Graduating 2029.'));
            const foot = el('div', 'page-footer-row');
            foot.appendChild(makeReadMoreLink(page, 'View roadmap →'));
            container.appendChild(foot);
            return;
        }

        // Ch 08: Color-Coded Skills Folder Tabs
        if (page.kind === 'skills') {
            container.appendChild(el('h3', 'page-title pop-layer pop-z-2', page.title));
            const stack = el('div', 'book-skills-stack');
            const colorMap = {
                'card-yellow': 'tab-yellow',
                'card-orange': 'tab-orange',
                'card-green': 'tab-green',
                'card-white': 'tab-white',
            };
            DATA.skills.forEach((s, i) => {
                const tab = el('div', `book-skill-tab ${colorMap[s.color] || 'tab-white'} pop-layer pop-z-${(i % 2) + 1}`);
                tab.appendChild(el('strong', '', s.group));
                tab.appendChild(el('span', '', s.items.join(' · ')));
                stack.appendChild(tab);
            });
            container.appendChild(stack);
            const foot = el('div', 'page-footer-row');
            foot.appendChild(makeReadMoreLink(page, 'All skills →'));
            container.appendChild(foot);
            return;
        }

        // Ch 09: Achievements Ticket Stack
        if (page.kind === 'awards') {
            container.appendChild(el('h3', 'page-title pop-layer pop-z-2', page.title));
            const list = el('div', 'book-awards-list');
            DATA.achievements.forEach((a) => {
                const row = el('div', 'book-award-ticket pop-layer pop-z-1');
                row.appendChild(el('span', 'book-award-num', a.num));
                const copy = el('div', 'book-award-copy');
                copy.appendChild(el('strong', '', a.title));
                copy.appendChild(el('span', '', a.detail));
                row.appendChild(copy);
                list.appendChild(row);
            });
            container.appendChild(list);
            const foot = el('div', 'page-footer-row');
            foot.appendChild(makeReadMoreLink(page, 'View proofs →'));
            container.appendChild(foot);
            return;
        }

        // Ch 10: Contact Postcard
        if (page.kind === 'contact') {
            container.appendChild(el('h3', 'page-title pop-layer pop-z-2', page.title));
            const card = el('div', 'book-postcard pop-layer pop-z-1');
            card.appendChild(el('span', 'postcard-stamp pop-layer pop-z-3', 'Say Hi'));
            card.appendChild(el('p', '', 'Open for web apps, AI tools, robotics builds & hackathons.'));

            const links = el('div', 'book-contact-links');
            const copyBtn = el('button', 'book-contact-chip');
            copyBtn.type = 'button';
            copyBtn.appendChild(el('span', '', DATA.profile.email));
            const copyHint = el('span', '', 'COPY');
            copyBtn.appendChild(copyHint);
            copyBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                copyText(DATA.profile.email, () => {
                    copyHint.textContent = 'COPIED!';
                    window.setTimeout(() => { copyHint.textContent = 'COPY'; }, 1600);
                });
            });

            const gh = el('a', 'book-contact-chip');
            gh.href = DATA.profile.github;
            gh.target = '_blank';
            gh.rel = 'noopener noreferrer';
            gh.append(el('span', '', 'github.com/omcodes16'), el('span', '', '↗'));

            const li = el('a', 'book-contact-chip');
            li.href = DATA.profile.linkedin;
            li.target = '_blank';
            li.rel = 'noopener noreferrer';
            li.append(el('span', '', 'linkedin.com/in/omgirigoswami'), el('span', '', '↗'));

            links.append(copyBtn, gh, li);
            card.appendChild(links);
            container.appendChild(card);

            const foot = el('div', 'page-footer-row');
            foot.appendChild(makeReadMoreLink(page, 'Write a message →'));
            container.appendChild(foot);
        }
    }

    function triggerPopUpLayers() {
        if (!flipPageCurrent) return;
        flipPageCurrent.classList.remove('is-popped');
        if (prefersReducedMotion) return;
        window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
                flipPageCurrent.classList.add('is-popped');
            });
        });
    }

    /* Multi-sheet riffle cascade when jumping 2+ chapters! */
    function runRiffleCascade(forward, steps) {
        if (!flipCascade || prefersReducedMotion) return;
        flipCascade.replaceChildren();
        const count = Math.min(4, Math.max(1, steps - 1));
        const colors = ['#FFD23F', '#19B88A', '#FF5A36', '#FFFFFF'];

        for (let i = 0; i < count; i++) {
            const sheet = el('div', 'cascade-leaf');
            sheet.style.backgroundColor = colors[i % colors.length];
            flipCascade.appendChild(sheet);

            const delay = i * 52;
            const kfs = forward
                ? [
                      { transform: 'rotateY(0deg) translateZ(1px)', opacity: 0.96, offset: 0 },
                      { transform: 'rotateY(-85deg) translateZ(42px)', opacity: 1, offset: 0.45 },
                      { transform: 'rotateY(-172deg) translateZ(0px)', opacity: 0, offset: 1 },
                  ]
                : [
                      { transform: 'rotateY(-172deg) translateZ(0px)', opacity: 0.96, offset: 0 },
                      { transform: 'rotateY(-85deg) translateZ(42px)', opacity: 1, offset: 0.45 },
                      { transform: 'rotateY(0deg) translateZ(1px)', opacity: 0, offset: 1 },
                  ];

            const a = sheet.animate(kfs, {
                duration: 360,
                delay,
                easing: 'cubic-bezier(0.22, 0.88, 0.3, 1)',
                fill: 'both',
            });
            a.finished.catch(() => {}).finally(() => sheet.remove());
        }
    }

    /* Animate a copy of the active page out toward the target section */
    let activeFlyEl = null;
    let flyTimers = [];
    function clearFlyTimers() {
        flyTimers.forEach((id) => window.clearTimeout(id));
        flyTimers = [];
    }

    function launchFromBook(e, page) {
        const target = document.querySelector(page.target);
        if (!target) return;
        e.preventDefault();

        if (prefersReducedMotion || !document.body.animate) {
            target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'center' });
            return;
        }

        clearFlyTimers();
        if (activeFlyEl) {
            activeFlyEl.remove();
            activeFlyEl = null;
        }

        const bookRect = viewport?.getBoundingClientRect();
        if (!bookRect) {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }

        const sheet = el('div', 'fly-sheet');
        sheet.style.left = `${Math.round(bookRect.left)}px`;
        sheet.style.top = `${Math.round(bookRect.top)}px`;
        sheet.style.width = `${Math.round(bookRect.width)}px`;
        sheet.style.height = `${Math.round(bookRect.height)}px`;

        const topRow = el('div', 'fly-sheet-top');
        topRow.appendChild(el('span', 'fly-sheet-chip', page.label));
        topRow.appendChild(el('span', 'fly-sheet-go', 'OPENING →'));
        sheet.appendChild(topRow);

        if (page.image) {
            const m = el('div', 'fly-sheet-media');
            const img = document.createElement('img');
            img.src = page.image;
            img.alt = '';
            m.appendChild(img);
            sheet.appendChild(m);
        }

        sheet.appendChild(el('h3', 'fly-sheet-title', page.title));
        document.body.appendChild(sheet);
        activeFlyEl = sheet;

        flipbook?.animate(
            [
                { transform: 'translate3d(0, 0, 0) scale(1)' },
                { transform: 'translate3d(0, 8px, 0) scale(0.968)' },
                { transform: 'translate3d(0, -4px, 0) scale(1.015)' },
                { transform: 'translate3d(0, 0, 0) scale(1)' },
            ],
            { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );

        const targetIsCard = target.classList.contains('paper-card');
        const destCenterX = window.innerWidth * 0.5;
        const destCenterY = window.innerHeight * 0.42;
        const startCenterX = bookRect.left + bookRect.width * 0.5;
        const startCenterY = bookRect.top + bookRect.height * 0.5;
        const flyDx = Math.round(destCenterX - startCenterX);
        const flyDy = Math.round(destCenterY - startCenterY);

        const flyAnim = sheet.animate(
            [
                { transform: 'perspective(1200px) translate3d(0, 0, 0) scale(0.94) rotateZ(0deg)', opacity: 1, offset: 0 },
                { transform: 'perspective(1200px) translate3d(-18px, -50px, 60px) scale(1.1) rotateZ(-3deg)', opacity: 1, offset: 0.28 },
                { transform: `perspective(1200px) translate3d(${flyDx}px, ${flyDy}px, 20px) scale(0.92) rotateZ(2deg)`, opacity: 1, offset: 0.72 },
                { transform: `perspective(1200px) translate3d(${flyDx}px, ${flyDy + 18}px, 0) scale(0.76) rotateZ(0deg)`, opacity: 0, offset: 1 },
            ],
            { duration: 920, easing: 'cubic-bezier(0.22, 0.9, 0.28, 1)', fill: 'forwards' }
        );

        flyTimers.push(
            window.setTimeout(() => {
                target.scrollIntoView({ behavior: 'smooth', block: targetIsCard ? 'center' : 'start' });
            }, 210)
        );

        flyTimers.push(
            window.setTimeout(() => {
                target.classList.add('is-arrived');
                target.animate(
                    [
                        { transform: 'translate3d(0, 10px, 0) scale(0.985)' },
                        { transform: 'translate3d(0, -4px, 0) scale(1.015)' },
                        { transform: 'translate3d(0, 0, 0) scale(1)' },
                    ],
                    { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
                );
                flyTimers.push(
                    window.setTimeout(() => target.classList.remove('is-arrived'), 1100)
                );
            }, 680)
        );

        flyAnim.finished
            .catch(() => {})
            .finally(() => {
                if (activeFlyEl === sheet) activeFlyEl = null;
                sheet.remove();
            });
    }

    function updateBookControls() {
        if (bookCounter) bookCounter.textContent = `${currentPageIdx + 1} / ${bookPages.length}`;
        if (bookPrevBtn) bookPrevBtn.disabled = currentPageIdx === 0;
        if (bookNextBtn) bookNextBtn.disabled = currentPageIdx === bookPages.length - 1;
        if (cornerPrev) cornerPrev.disabled = currentPageIdx === 0;
        if (cornerNext) cornerNext.disabled = currentPageIdx === bookPages.length - 1;
        updateStackThickness(currentPageIdx);
        if (bookDotsWrap) {
            Array.from(bookDotsWrap.children).forEach((dot, idx) => {
                const active = idx === currentPageIdx;
                dot.classList.toggle('is-active', active);
                dot.setAttribute('aria-selected', String(active));
            });
        }
    }

    function pulseBookAndRibbon(forward) {
        if (prefersReducedMotion) return;
        flipPageCurrent?.animate(
            [
                { opacity: 0.68, transform: 'translate3d(10px, 0, 0) scale(0.98)' },
                { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
            ],
            { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
        bookRibbonTab?.animate(
            [
                { transform: 'rotate(0deg) translate3d(0, 0, 0)' },
                { transform: `rotate(${forward ? '-12deg' : '12deg'}) translate3d(0, 7px, 0)` },
                { transform: `rotate(${forward ? '6deg' : '-6deg'}) translate3d(0, 2px, 0)` },
                { transform: 'rotate(0deg) translate3d(0, 0, 0)' },
            ],
            { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
        flipSheen?.animate(
            [
                { transform: `translate3d(${forward ? '260%' : '-120%'}, 0, 0)`, opacity: 0 },
                { transform: 'translate3d(60%, 0, 0)', opacity: 0.42, offset: 0.45 },
                { transform: `translate3d(${forward ? '-120%' : '260%'}, 0, 0)`, opacity: 0 },
            ],
            { duration: 480, easing: 'ease-out' }
        );
    }

    let activeFlipAnim = null;
    function goToPage(targetIdx) {
        const clamped = Math.max(0, Math.min(bookPages.length - 1, targetIdx));
        if (clamped === currentPageIdx) return;

        dismissHint();

        if (activeFlipAnim) {
            activeFlipAnim.cancel();
            activeFlipAnim = null;
            isFlipping = false;
        }

        const steps = Math.abs(clamped - currentPageIdx);
        const forward = clamped > currentPageIdx;
        const departingIdx = currentPageIdx;
        currentPageIdx = clamped;

        if (prefersReducedMotion || !flipLeaf || !flipLeafFront || !flipLeafBack || !flipLeaf.animate) {
            populatePage(flipPageCurrent, currentPageIdx);
            updateBookControls();
            return;
        }

        isFlipping = true;
        playPaperFlipSound(steps >= 2);
        populatePage(flipLeafFront, departingIdx);
        populateLeafBack(clamped);
        populatePage(flipPageCurrent, clamped);
        updateBookControls();
        pulseBookAndRibbon(forward);

        if (steps >= 2) {
            runRiffleCascade(forward, steps);
        }

        flipShade?.animate(
            [{ opacity: 0 }, { opacity: 0.32, offset: 0.4 }, { opacity: 0 }],
            { duration: 520, easing: 'ease-out' }
        );

        flipLeaf.style.opacity = '1';
        flipLeaf.style.transform = '';
        flipLeaf.className = 'flip-leaf';

        const keyframes = forward
            ? [
                  { transform: 'rotateY(0deg) translateZ(2px) scale(1)', offset: 0 },
                  { transform: 'rotateY(-64deg) translateZ(58px) scale(1.03)', offset: 0.36 },
                  { transform: 'rotateY(-136deg) translateZ(28px) scale(1.01)', offset: 0.74 },
                  { transform: 'rotateY(-174deg) translateZ(0px) scale(0.98)', offset: 1 },
              ]
            : [
                  { transform: 'rotateY(-174deg) translateZ(0px) scale(0.98)', offset: 0 },
                  { transform: 'rotateY(-118deg) translateZ(54px) scale(1.02)', offset: 0.36 },
                  { transform: 'rotateY(-46deg) translateZ(28px) scale(1.02)', offset: 0.74 },
                  { transform: 'rotateY(0deg) translateZ(0px) scale(1)', offset: 1 },
              ];

        const anim = flipLeaf.animate(keyframes, {
            duration: steps >= 2 ? 560 : 490,
            easing: 'cubic-bezier(0.22, 0.88, 0.3, 1)',
        });
        activeFlipAnim = anim;

        anim.finished
            .catch(() => {})
            .finally(() => {
                if (activeFlipAnim === anim) {
                    activeFlipAnim = null;
                    flipLeaf.style.opacity = '0';
                    flipLeaf.style.transform = '';
                    isFlipping = false;
                    triggerPopUpLayers();
                }
            });
    }

    /* Auto Flip-Through Mode */
    function stopAutoPlay() {
        autoPlayOn = false;
        if (autoPlayTimer) {
            window.clearInterval(autoPlayTimer);
            autoPlayTimer = 0;
        }
        if (bookAutoplayBtn) bookAutoplayBtn.setAttribute('aria-pressed', 'false');
    }

    function startAutoPlay() {
        stopAutoPlay();
        if (prefersReducedMotion) return;
        autoPlayOn = true;
        if (bookAutoplayBtn) bookAutoplayBtn.setAttribute('aria-pressed', 'true');
        autoPlayTimer = window.setInterval(() => {
            if (document.hidden || isFlipping) return;
            const nextIdx = (currentPageIdx + 1) % bookPages.length;
            goToPage(nextIdx);
        }, 2800);
    }

    bookAutoplayBtn?.addEventListener('click', () => {
        if (autoPlayOn) stopAutoPlay();
        else {
            goToPage((currentPageIdx + 1) % bookPages.length);
            startAutoPlay();
        }
    });

    bookSfxBtn?.addEventListener('click', () => {
        sfxEnabled = !sfxEnabled;
        bookSfxBtn.setAttribute('aria-pressed', String(sfxEnabled));
        if (sfxEnabled) playPaperFlipSound(false);
    });

    // Hanging orange ribbon tab jumps straight to Contact spread!
    bookRibbonTab?.addEventListener('click', () => {
        stopAutoPlay();
        goToPage(bookPages.length - 1);
    });

    // Cursor 3D spring-tilt on book stage
    if (flipbookStage && flipbook && !prefersReducedMotion) {
        flipbookStage.addEventListener('pointermove', (e) => {
            if (trackingDrag || e.pointerType === 'touch') return;
            const r = flipbookStage.getBoundingClientRect();
            const nx = (e.clientX - r.left) / r.width - 0.5;
            const ny = (e.clientY - r.top) / r.height - 0.5;
            flipbook.classList.add('is-tilting');
            flipbook.style.setProperty('--tilt-x', `${(-ny * 6.5).toFixed(2)}deg`);
            flipbook.style.setProperty('--tilt-y', `${(nx * 7.5).toFixed(2)}deg`);
        });
        flipbookStage.addEventListener('pointerleave', () => {
            flipbook.classList.remove('is-tilting');
            flipbook.style.setProperty('--tilt-x', '0deg');
            flipbook.style.setProperty('--tilt-y', '0deg');
        });
    }

    buildBookDots();
    populatePage(flipPageCurrent, 0);
    updateBookControls();
    triggerPopUpLayers();

    bookPrevBtn?.addEventListener('click', () => { stopAutoPlay(); goToPage(currentPageIdx - 1); });
    bookNextBtn?.addEventListener('click', () => { stopAutoPlay(); goToPage(currentPageIdx + 1); });
    cornerPrev?.addEventListener('click', () => { stopAutoPlay(); goToPage(currentPageIdx - 1); });
    cornerNext?.addEventListener('click', () => { stopAutoPlay(); goToPage(currentPageIdx + 1); });

    // Hero headline keywords ("web apps" & "robots") peek chapters inside the book!
    document.querySelectorAll('.hero-book-trigger').forEach((btn) => {
        const targetPage = Number(btn.getAttribute('data-book-page'));
        const peek = () => {
            if (Number.isFinite(targetPage)) {
                stopAutoPlay();
                goToPage(targetPage);
            }
        };
        btn.addEventListener('mouseenter', peek);
        btn.addEventListener('click', peek);
    });

    // Keyboard navigation when flip book is focused
    flipbook?.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            stopAutoPlay();
            goToPage(currentPageIdx + 1);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            stopAutoPlay();
            goToPage(currentPageIdx - 1);
        } else if (e.key === 'Home') {
            e.preventDefault();
            stopAutoPlay();
            goToPage(0);
        } else if (e.key === 'End') {
            e.preventDefault();
            stopAutoPlay();
            goToPage(bookPages.length - 1);
        }
    });

    // Unified live 3D horizontal drag-follow (vertical swipe & wheel still scroll page normally)
    let dragStartX = 0;
    let dragStartY = 0;
    let trackingDrag = false;
    let lockedHorizontal = false;
    let dragDir = 0;
    let dragTarget = -1;
    let currentAngle = 0;

    viewport?.addEventListener('pointerdown', (e) => {
        if (isFlipping || e.target.closest('a, button')) return;
        stopAutoPlay();
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        trackingDrag = true;
        lockedHorizontal = false;
        dragDir = 0;
        dragTarget = -1;
        currentAngle = 0;
    });

    viewport?.addEventListener('pointermove', (e) => {
        if (!trackingDrag) return;
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;

        if (!lockedHorizontal && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15) {
            lockedHorizontal = true;
            dragDir = dx < 0 ? 1 : -1;
            dragTarget = currentPageIdx + dragDir;
            if (dragTarget < 0 || dragTarget >= bookPages.length) {
                dragTarget = -1;
                return;
            }
            dismissHint();
            viewport.classList.add('is-dragging');
            flipbook?.classList.remove('is-tilting');
            flipbook?.style.setProperty('--tilt-x', '0deg');
            flipbook?.style.setProperty('--tilt-y', '0deg');
            if (!prefersReducedMotion && flipLeaf && flipLeafFront && flipLeafBack) {
                populatePage(flipLeafFront, currentPageIdx);
                populateLeafBack(dragTarget);
                populatePage(flipPageCurrent, dragTarget);
                flipLeaf.style.opacity = '1';
                flipLeaf.className = 'flip-leaf is-dragging';
                flipShade?.classList.add('is-active');
            }
        }

        if (lockedHorizontal && dragTarget !== -1 && !prefersReducedMotion && flipLeaf) {
            const width = Math.max(220, viewport.clientWidth);
            const ratio = Math.max(0, Math.min(1, Math.abs(dx) / (width * 0.7)));
            currentAngle = dragDir === 1 ? -ratio * 172 : -172 + ratio * 172;
            const lift = Math.sin(ratio * Math.PI) * 34;
            flipLeaf.style.transform = `rotateY(${currentAngle.toFixed(1)}deg) translateZ(${lift.toFixed(1)}px)`;
        }
    });

    function resetLeaf() {
        if (!flipLeaf) return;
        flipLeaf.className = 'flip-leaf';
        flipLeaf.style.opacity = '0';
        flipLeaf.style.transform = '';
        flipShade?.classList.remove('is-active');
    }

    const finishDrag = (e) => {
        if (!trackingDrag) return;
        trackingDrag = false;
        const dx = (e?.clientX ?? dragStartX) - dragStartX;
        const dy = (e?.clientY ?? dragStartY) - dragStartY;
        viewport?.classList.remove('is-dragging');

        if (lockedHorizontal && dragTarget !== -1 && !prefersReducedMotion && flipLeaf && flipLeaf.animate) {
            const commit = Math.abs(dx) >= 52;
            const finalTarget = commit ? dragTarget : currentPageIdx;
            const endAngle = commit
                ? dragDir === 1 ? -174 : 0
                : dragDir === 1 ? 0 : -174;

            if (commit) {
                currentPageIdx = finalTarget;
                updateBookControls();
                playPaperFlipSound(false);
                pulseBookAndRibbon(dragDir === 1);
            }

            isFlipping = true;
            const anim = flipLeaf.animate(
                [
                    { transform: `rotateY(${currentAngle.toFixed(1)}deg) translateZ(20px)` },
                    { transform: `rotateY(${endAngle}deg) translateZ(0px)` },
                ],
                { duration: 300, easing: 'cubic-bezier(0.22, 0.9, 0.28, 1)' }
            );
            activeFlipAnim = anim;

            anim.finished
                .catch(() => {})
                .finally(() => {
                    if (activeFlipAnim === anim) activeFlipAnim = null;
                    if (!commit) populatePage(flipPageCurrent, currentPageIdx);
                    resetLeaf();
                    isFlipping = false;
                    triggerPopUpLayers();
                });
        } else if ((lockedHorizontal || Math.abs(dx) > Math.abs(dy) * 1.2) && Math.abs(dx) >= 48) {
            if (dx < 0) goToPage(currentPageIdx + 1);
            else goToPage(currentPageIdx - 1);
        }

        lockedHorizontal = false;
        dragDir = 0;
        dragTarget = -1;
    };

    const cancelDrag = () => {
        if (!trackingDrag) return;
        if (lockedHorizontal && dragTarget !== -1) {
            populatePage(flipPageCurrent, currentPageIdx);
            resetLeaf();
        }
        viewport?.classList.remove('is-dragging');
        trackingDrag = false;
        lockedHorizontal = false;
        dragDir = 0;
        dragTarget = -1;
    };

    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', cancelDrag);

    // "Open my work" flips to WeatherGPT (page 2) and scrolls to Projects
    document.getElementById('open-work-btn')?.addEventListener('click', () => {
        stopAutoPlay();
        if (currentPageIdx === 0) goToPage(1);
        document.getElementById('projects')?.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
        });
    });

    // Interactive closing back cover replays the opening
    document.getElementById('closing-book')?.addEventListener('click', replayOpening);

    /* ----------------------------------------------------------------------
       3. Render Sections from data.js
       ---------------------------------------------------------------------- */
    let activeProjectFilter = 'all';
    function renderProjects(filter = activeProjectFilter, animateCards = false) {
        activeProjectFilter = filter;
        const grid = document.getElementById('projects-grid');
        if (!grid) return;
        grid.replaceChildren();
        grid.classList.toggle('is-all', filter === 'all');

        const list =
            filter === 'all'
                ? DATA.projects
                : DATA.projects.filter((p) => p.category === filter);

        list.forEach((p, idx) => {
            const card = el('article', `paper-card project-card ${p.cardColor}`);
            if (animateCards && !prefersReducedMotion) {
                card.classList.add('is-entering');
                card.style.animationDelay = `${idx * 45}ms`;
            }
            card.id = `project-${p.id}`;

            const imgBox = el('div', 'project-image');
            const img = document.createElement('img');
            img.src = p.image;
            img.alt = p.imageAlt || p.title;
            img.loading = 'lazy';
            imgBox.appendChild(img);
            card.appendChild(imgBox);

            const head = el('div', 'project-head');
            head.appendChild(el('h3', '', p.title));
            head.appendChild(el('span', 'project-num', p.number));
            card.appendChild(head);

            const dl = el('dl', 'project-details');
            [
                ['Problem', p.problem],
                ['My role', p.role],
                ['Result', p.result],
            ].forEach(([label, val]) => {
                const wrap = el('div');
                wrap.appendChild(el('dt', '', label));
                wrap.appendChild(el('dd', '', val));
                dl.appendChild(wrap);
            });
            card.appendChild(dl);

            const toolsLabel = el('strong', '', 'Tools');
            card.appendChild(toolsLabel);
            const ul = el('ul', 'tag-list');
            p.tools.forEach((t) => ul.appendChild(el('li', '', t)));
            card.appendChild(ul);

            // Links (hide empty links automatically)
            const linkDefs = [
                ['live', 'Live Demo', 'paper-btn btn-black btn-sm'],
                ['repo', 'GitHub', 'paper-btn btn-white btn-sm'],
                ['proof', 'Proof Post', 'text-link'],
            ];
            const validLinks = linkDefs.filter(([k]) => (p.links?.[k] || '').trim().length > 0);
            if (validLinks.length > 0) {
                const row = el('div', 'project-links');
                validLinks.forEach(([k, label, cls]) => {
                    const a = el('a', cls, label);
                    a.href = p.links[k];
                    a.target = '_blank';
                    a.rel = 'noopener noreferrer';
                    row.appendChild(a);
                });
                card.appendChild(row);
            }

            grid.appendChild(card);
        });
    }

    document.querySelectorAll('#project-filters .filter-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
            const filter = chip.getAttribute('data-filter') || 'all';
            document.querySelectorAll('#project-filters .filter-chip').forEach((c) => {
                const on = c === chip;
                c.classList.toggle('is-active', on);
                c.setAttribute('aria-pressed', String(on));
            });
            renderProjects(filter, true);
        });
    });

    let journeyDriven = false;
    function createRacerSVG() {
        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', '0 0 88 52');
        svg.setAttribute('aria-hidden', 'true');

        const add = (tag, attrs, parent = svg) => {
            const node = document.createElementNS(ns, tag);
            Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
            parent.appendChild(node);
            return node;
        };

        const body = add('g', { class: 'racer-body' });
        // RC antenna + LED tip
        add('line', { x1: 22, y1: 16, x2: 16, y2: 4, stroke: '#171720', 'stroke-width': 3, 'stroke-linecap': 'round' }, body);
        add('circle', { cx: 16, cy: 4, r: 4, fill: '#1FA97E', stroke: '#171720', 'stroke-width': 2 }, body);
        // Cabin & coral chassis
        add('path', { d: 'M18 22 L28 10 H54 L64 22 Z', fill: '#F5C84B', stroke: '#171720', 'stroke-width': 3, 'stroke-linejoin': 'round' }, body);
        add('path', { d: 'M32 14 H50 L56 22 H26 Z', fill: '#FDF9F1', stroke: '#171720', 'stroke-width': 2, 'stroke-linejoin': 'round' }, body);
        add('rect', { x: 8, y: 21, width: 70, height: 18, rx: 6, fill: '#EC5B3B', stroke: '#171720', 'stroke-width': 3 }, body);
        // Headlight
        add('rect', { x: 73, y: 25, width: 7, height: 7, rx: 2, fill: '#F5C84B', stroke: '#171720', 'stroke-width': 2 }, body);
        // Racing stripe
        add('rect', { x: 20, y: 28, width: 34, height: 5, rx: 2, fill: '#FDF9F1' }, body);

        // Two spinning wheels
        [24, 60].forEach((cx) => {
            const wg = add('g', { class: 'racer-wheel' });
            add('circle', { cx, cy: 40, r: 9.5, fill: '#171720', stroke: '#FDF9F1', 'stroke-width': 2 }, wg);
            add('circle', { cx, cy: 40, r: 4, fill: '#F5C84B' }, wg);
            add('line', { x1: cx - 3, y1: 40, x2: cx + 3, y2: 40, stroke: '#171720', 'stroke-width': 1.5 }, wg);
        });

        return svg;
    }

    function positionJourneyRacer(animate = false) {
        const wrap = document.getElementById('journey-road-wrap');
        const track = document.getElementById('journey-track');
        const racer = wrap?.querySelector('.journey-racer');
        const fill = track?.querySelector('.journey-progress-fill');
        const currentNode = track?.querySelector('.sem-current');
        if (!wrap || !track || !racer || !fill || !currentNode) return;

        const isVertical = window.innerWidth <= 1024;
        const wrapRect = wrap.getBoundingClientRect();
        const trackRect = track.getBoundingClientRect();
        const nodeRect = currentNode.getBoundingClientRect();

        if (isVertical) {
            const targetY = Math.max(0, nodeRect.top - wrapRect.top + nodeRect.height / 2 - racer.offsetHeight / 2);
            const fillH = Math.max(0, nodeRect.top - trackRect.top + nodeRect.height / 2 - 16);
            racer.style.setProperty('--racer-y', `${Math.round(targetY)}px`);
            fill.style.setProperty('--road-fill-y', `${Math.round(fillH)}px`);
        } else {
            const targetX = Math.max(0, nodeRect.left - wrapRect.left + nodeRect.width / 2 - racer.offsetWidth / 2);
            const fillPct = Math.max(0, Math.min(100, ((nodeRect.left - trackRect.left + nodeRect.width / 2 - 16) / Math.max(1, trackRect.width)) * 100));
            racer.style.setProperty('--racer-x', `${Math.round(targetX)}px`);
            fill.style.setProperty('--road-fill', `${fillPct.toFixed(1)}%`);
        }

        if (animate && !prefersReducedMotion) {
            racer.classList.add('is-driving');
            window.setTimeout(() => racer.classList.remove('is-driving'), 1220);
        }
    }

    function renderJourney() {
        const wrap = document.getElementById('journey-road-wrap');
        const track = document.getElementById('journey-track');
        const toggleBtn = document.getElementById('journey-toggle');
        if (!wrap || !track) return;
        track.replaceChildren();

        const fill = el('div', 'journey-progress-fill');
        fill.setAttribute('aria-hidden', 'true');
        track.appendChild(fill);

        const currentIdx = DATA.semesters.findIndex((s) => s.status === 'current');
        DATA.semesters.forEach((s, idx) => {
            const lockedAfterCurrent = currentIdx !== -1 && idx > currentIdx;
            const btn = el('button', `sem-node sem-${s.status}${lockedAfterCurrent ? ' is-locked-hidden' : ''}`);
            btn.type = 'button';
            btn.setAttribute('role', 'listitem');
            btn.appendChild(el('strong', '', s.sem));
            btn.appendChild(el('span', '', s.label));
            btn.addEventListener('click', () => openSemesterModal(s));
            track.appendChild(btn);
        });

        const flag = el('div', 'road-flag');
        flag.appendChild(el('span', '', '2029'));
        flag.appendChild(el('small', '', 'Target'));
        track.appendChild(flag);

        // Add RC racer above the track (once)
        wrap.querySelector('.journey-racer')?.remove();
        const racer = el('div', 'journey-racer');
        racer.setAttribute('aria-hidden', 'true');
        racer.appendChild(el('span', 'racer-tag', 'Sem 3'));
        racer.appendChild(createRacerSVG());
        wrap.appendChild(racer);

        toggleBtn?.addEventListener('click', () => {
            const expanded = wrap.classList.toggle('is-expanded');
            toggleBtn.setAttribute('aria-pressed', String(expanded));
            toggleBtn.textContent = expanded ? 'Focus Sem 1–3' : 'Show Sem 4–8';
            window.requestAnimationFrame(() => positionJourneyRacer(true));
        });

        // Drive car to Sem 3 the first time the journey section scrolls into view
        if (prefersReducedMotion || !('IntersectionObserver' in window)) {
            journeyDriven = true;
            window.requestAnimationFrame(() => positionJourneyRacer(false));
        } else {
            const jObserver = new IntersectionObserver(
                (entries) => {
                    if (entries.some((e) => e.isIntersecting) && !journeyDriven) {
                        journeyDriven = true;
                        window.setTimeout(() => positionJourneyRacer(true), 180);
                        jObserver.disconnect();
                    }
                },
                { threshold: 0.25 }
            );
            jObserver.observe(wrap);
        }

        window.addEventListener(
            'resize',
            () => {
                if (journeyDriven) positionJourneyRacer(false);
            },
            { passive: true }
        );
    }

    function renderSkills() {
        const grid = document.getElementById('skills-grid');
        if (!grid) return;
        grid.replaceChildren();
        DATA.skills.forEach((g) => {
            const card = el('article', `paper-card ${g.color}`);
            card.appendChild(el('h3', 'card-title', g.group));
            const ul = el('ul', 'tag-list');
            g.items.forEach((i) => ul.appendChild(el('li', '', i)));
            card.appendChild(ul);
            grid.appendChild(card);
        });
    }

    function renderAchievements() {
        const grid = document.getElementById('achievements-grid');
        if (!grid) return;
        grid.replaceChildren();
        DATA.achievements.forEach((a) => {
            const card = el('article', `paper-card ${a.color}`);
            card.appendChild(el('p', 'project-num', a.num));
            card.appendChild(el('h3', 'card-title', a.title));
            card.appendChild(el('p', 'body-copy', a.detail));
            if ((a.link || '').trim()) {
                const link = el('a', 'text-link', 'View proof');
                link.href = a.link;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                card.appendChild(link);
            }
            grid.appendChild(card);
        });
    }

    function renderCertificates() {
        const grid = document.getElementById('certs-grid');
        if (!grid) return;
        grid.replaceChildren();
        DATA.certificates.forEach((c) => {
            const btn = el('button', 'paper-card card-white cert-card lightbox-trigger');
            btn.type = 'button';
            btn.setAttribute('data-lightbox-src', c.src);
            btn.setAttribute('data-lightbox-title', c.title);
            btn.setAttribute('data-lightbox-meta', c.meta);

            const img = document.createElement('img');
            img.src = c.src;
            img.alt = c.title;
            img.loading = 'lazy';
            btn.appendChild(img);
            btn.appendChild(el('h3', '', c.title));
            btn.appendChild(el('span', '', c.meta));
            grid.appendChild(btn);
        });
    }

    function renderLeadership() {
        const grid = document.getElementById('leadership-grid');
        if (!grid) return;
        grid.replaceChildren();
        DATA.leadership.forEach((item) => {
            const card = el('article', `paper-card ${item.color}`);
            card.appendChild(el('h3', 'card-title', item.title));
            card.appendChild(el('p', 'body-copy', item.role));
            grid.appendChild(card);
        });
    }

    /* ----------------------------------------------------------------------
       4. Modals (Semester Highlight/Goal + Lightbox)
       ---------------------------------------------------------------------- */
    const semModal = document.getElementById('sem-modal');
    const lightboxModal = document.getElementById('lightbox-modal');
    let lastFocused = null;
    let activeModal = null;

    function trapModalFocus(e) {
        if (!activeModal || e.key !== 'Tab') return;
        const focusable = Array.from(
            activeModal.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!activeModal.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
            return;
        }
        if (focusable.length === 1) {
            e.preventDefault();
            first.focus();
            return;
        }
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
        }
    }

    function openModal(modal) {
        if (!modal) return;
        lastFocused = document.activeElement;
        activeModal = modal;
        modal.hidden = false;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', trapModalFocus);
        modal.querySelector('.modal-close')?.focus?.();
    }

    function closeModals() {
        let closed = false;
        [semModal, lightboxModal].forEach((m) => {
            if (m && !m.hidden) {
                m.hidden = true;
                closed = true;
            }
        });
        if (closed) {
            activeModal = null;
            window.removeEventListener('keydown', trapModalFocus);
            document.body.style.overflow = '';
            lastFocused?.focus?.();
            lastFocused = null;
        }
    }

    document.querySelectorAll('[data-close-modal]').forEach((node) => {
        node.addEventListener('click', closeModals);
    });

    function openSemesterModal(s) {
        const pill = document.getElementById('sem-pill');
        if (pill) {
            pill.textContent = s.label;
            pill.style.backgroundColor =
                s.status === 'completed'
                    ? '#19B88A'
                    : s.status === 'current'
                    ? '#FFD23F'
                    : s.status === 'next'
                    ? '#FF5A36'
                    : '#FFFFFF';
            pill.style.color = s.status === 'next' ? '#FFFFFF' : '#111111';
        }
        document.getElementById('sem-title').textContent = s.sem;
        document.getElementById('sem-label').textContent = s.label;
        document.getElementById('sem-prompt').textContent = s.promptTitle;
        document.getElementById('sem-note').textContent = s.note;
        openModal(semModal);
    }

    document.addEventListener('click', (e) => {
        const trigger = e.target.closest('.lightbox-trigger');
        if (!trigger) return;
        const src = trigger.getAttribute('data-lightbox-src');
        if (!src) return;
        const img = document.getElementById('lightbox-img');
        img.src = src;
        img.alt = trigger.getAttribute('data-lightbox-title') || '';
        document.getElementById('lightbox-title').textContent = trigger.getAttribute('data-lightbox-title') || '';
        document.getElementById('lightbox-meta').textContent = trigger.getAttribute('data-lightbox-meta') || '';
        openModal(lightboxModal);
    });

    /* ----------------------------------------------------------------------
       5. Interactive Chapter Rail, Sliding Nav Pill & Mobile Progress Bar
       ---------------------------------------------------------------------- */
    const sections = Array.from(document.querySelectorAll('section[data-section-name]'));
    const navLinks = Array.from(document.querySelectorAll('.site-nav .nav-link'));
    const navPill = document.getElementById('nav-pill-indicator');
    const ribbonLabel = document.getElementById('ribbon-label');
    const ribbonDotsWrap = document.getElementById('ribbon-dots');
    const ribbonFill = document.getElementById('ribbon-fill');
    const mobileFill = document.getElementById('mobile-progress-fill');
    const menuToggle = document.getElementById('menu-toggle');
    const siteNav = document.getElementById('site-nav');

    function buildRibbonDots() {
        if (!ribbonDotsWrap) return;
        ribbonDotsWrap.replaceChildren();
        sections.forEach((sec) => {
            const label = sec.getAttribute('data-section-name') || 'Section';
            const dot = el('button', 'ribbon-dot');
            dot.type = 'button';
            dot.setAttribute('data-label', label);
            dot.setAttribute('aria-label', `Jump to ${label}`);
            dot.addEventListener('click', () => {
                sec.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
            });
            ribbonDotsWrap.appendChild(dot);
        });
    }

    function updateNavPill() {
        if (!navPill || !siteNav) return;
        const activeLink = navLinks.find((a) => a.classList.contains('is-active'));
        if (!activeLink || window.innerWidth <= 720) {
            navPill.classList.remove('is-visible');
            return;
        }
        const offsetX = activeLink.offsetLeft - 5;
        navPill.style.width = `${activeLink.offsetWidth}px`;
        navPill.style.transform = `translate3d(${offsetX}px, 0, 0)`;
        navPill.classList.add('is-visible');
    }

    buildRibbonDots();

    let ticking = false;
    function updateScrollUI() {
        ticking = false;
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const pct = Math.max(0, Math.min(1, window.scrollY / max));
        if (ribbonFill) ribbonFill.style.transform = `scaleY(${pct.toFixed(3)})`;
        if (mobileFill) mobileFill.style.transform = `scaleX(${pct.toFixed(3)})`;

        const probe = window.scrollY + window.innerHeight * 0.3;
        let currentIdx = 0;
        sections.forEach((sec, idx) => {
            if (sec.offsetTop <= probe) currentIdx = idx;
        });
        const current = sections[currentIdx];
        if (current) {
            if (ribbonLabel) ribbonLabel.textContent = current.getAttribute('data-section-name') || 'Home';
            const id = current.id ? `#${current.id}` : '';
            navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === id));
            updateNavPill();
            if (ribbonDotsWrap) {
                Array.from(ribbonDotsWrap.children).forEach((dot, idx) => {
                    dot.classList.toggle('is-active', idx === currentIdx);
                });
            }
        }
    }

    window.addEventListener(
        'scroll',
        () => {
            if (!ticking) {
                ticking = true;
                window.requestAnimationFrame(updateScrollUI);
            }
        },
        { passive: true }
    );
    window.addEventListener('resize', updateNavPill, { passive: true });

    menuToggle?.addEventListener('click', () => {
        const open = siteNav?.classList.toggle('is-open');
        menuToggle.setAttribute('aria-expanded', String(Boolean(open)));
    });

    navLinks.forEach((a) => {
        a.addEventListener('click', () => {
            siteNav?.classList.remove('is-open');
            menuToggle?.setAttribute('aria-expanded', 'false');
        });
    });

    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (introActive) finishIntro();
            closeModals();
            siteNav?.classList.remove('is-open');
            menuToggle?.setAttribute('aria-expanded', 'false');
        }
    });

    /* ----------------------------------------------------------------------
       6. Contact Form (Web3Forms + honest mailto/copy fallback)
       ---------------------------------------------------------------------- */
    const form = document.getElementById('contact-form');
    const status = document.getElementById('form-status');
    const keyInput = document.getElementById('web3forms-key');
    const copyEmailBtn = document.getElementById('copy-email-btn');

    if (keyInput && DATA.profile.web3formsAccessKey) {
        keyInput.value = DATA.profile.web3formsAccessKey;
    }

    function copyText(text, done) {
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(text).then(done).catch(() => {});
        }
    }

    copyEmailBtn?.addEventListener('click', () => {
        copyText(DATA.profile.email, () => {
            copyEmailBtn.textContent = 'Copied';
            copyEmailBtn.classList.add('is-copied');
            window.setTimeout(() => {
                copyEmailBtn.textContent = 'Copy';
                copyEmailBtn.classList.remove('is-copied');
            }, 1800);
        });
    });

    form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const name = document.getElementById('contact-name').value.trim();
        const email = document.getElementById('contact-email').value.trim();
        const message = document.getElementById('contact-message').value.trim();
        const accessKey = (DATA.profile.web3formsAccessKey || '').trim();

        if (accessKey) {
            status.textContent = 'Sending…';
            try {
                const res = await fetch('https://api.web3forms.com/submit', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                    body: JSON.stringify({
                        access_key: accessKey,
                        subject: `Portfolio message from ${name}`,
                        name,
                        email,
                        message,
                    }),
                });
                const json = await res.json();
                if (res.ok && json.success) {
                    status.textContent = 'Message sent! Thank you.';
                    form.reset();
                } else {
                    status.textContent = json.message || 'Could not send message. Please email directly.';
                }
            } catch (err) {
                status.textContent = 'Network error. Please email directly at ' + DATA.profile.email;
            }
            return;
        }

        // Honest fallback until Web3Forms key is added in data.js
        const mailto = `mailto:${DATA.profile.email}?subject=${encodeURIComponent(
            `Portfolio message from ${name}`
        )}&body=${encodeURIComponent(`Hi Om,\n\n${message}\n\n— ${name} (${email})`)}`;
        window.location.href = mailto;

        status.replaceChildren(
            el('span', '', `Add your Web3Forms key in data.js to send inline. Opened email draft to ${DATA.profile.email}.`)
        );
    });

    /* ----------------------------------------------------------------------
       7. Scroll-Triggered Cut-Paper Reveals (respects reduced motion)
       ---------------------------------------------------------------------- */
    function initScrollReveals() {
        const targets = document.querySelectorAll(
            '.section .paper-card, .section .sem-node, .section .road-flag, .section .closing-book'
        );
        if (!targets.length) return;
        if (prefersReducedMotion || !('IntersectionObserver' in window)) {
            targets.forEach((n) => n.classList.add('is-visible'));
            return;
        }
        const io = new IntersectionObserver(
            (entries) => {
                let stagger = 0;
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const node = entry.target;
                    node.style.transitionDelay = `${Math.min(stagger * 55, 220)}ms`;
                    node.classList.add('is-visible');
                    stagger += 1;
                    io.unobserve(node);
                    window.setTimeout(() => {
                        node.style.transitionDelay = '';
                    }, 700);
                });
            },
            { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
        );
        targets.forEach((n) => {
            n.classList.add('reveal-card');
            io.observe(n);
        });
    }

    /* ----------------------------------------------------------------------
       8. Inline Vintage 6/8 Ballad Cassette Player (OFF by default)
          - Plays DATA.profile.musicUrl inline if set (e.g. licensed MP3)
          - Otherwise synthesizes a lush, warm 6/8 doo-wop ballad tribute
            (Rhodes electric piano, upright bass, bell melody, soft echo,
            brushed snare, vinyl warmth) via Web Audio API with zero redirects
          - Pulses the hanging bookmark ribbon gently on every downbeat
       ---------------------------------------------------------------------- */
    function initLofiCassette() {
        const btn = document.getElementById('lofi-toggle');
        const label = document.getElementById('lofi-label');
        if (!btn) return;

        const baseLabel = (DATA.profile.musicLabel || 'I Think They Call This Love').trim();
        if (label) label.textContent = baseLabel;

        let playing = false;
        let customAudio = null;
        let musicCtx = null;
        let masterGain = null;
        let delayNode = null;
        let beatTimer = 0;
        let crackleNode = null;
        let step = 0;

        // Lush original slow 6/8 vintage-ballad progression: Gmaj7 -> Em7 -> Cmaj7 -> D9 (Hz)
        const CHORDS = [
            [196.0, 246.94, 293.66, 369.99],
            [164.81, 196.0, 246.94, 329.63],
            [130.81, 196.0, 246.94, 329.63],
            [146.83, 220.0, 261.63, 329.63],
        ];
        // Plucked upright bass roots + fifths (Hz)
        const BASS = [
            [98.0, 146.83],
            [82.41, 123.47],
            [65.41, 98.0],
            [73.42, 110.0],
        ];
        // Warm nostalgic 6/8 music-box melody line (0 = rest)
        const MELODY = [
            [587.33, 493.88, 0, 587.33, 659.25, 739.99],
            [659.25, 587.33, 493.88, 440.0, 0, 493.88],
            [523.25, 0, 493.88, 440.0, 392.0, 440.0],
            [493.88, 440.0, 392.0, 369.99, 0, 440.0],
        ];
        const STEP_MS = 325; // Swaying 6/8 slow-dance tempo (~61 dotted-quarter BPM)

        function pulseRibbonBeat() {
            if (prefersReducedMotion || !bookRibbonTab) return;
            bookRibbonTab.classList.add('is-beat');
            window.setTimeout(() => bookRibbonTab.classList.remove('is-beat'), 150);
        }

        function setUI(on) {
            btn.classList.toggle('is-playing', on);
            btn.setAttribute('aria-pressed', String(on));
            if (label) label.textContent = on ? 'Playing · Love Ballad' : baseLabel;
        }

        function playChord(freqs) {
            if (!musicCtx || !masterGain) return;
            const now = musicCtx.currentTime;
            freqs.forEach((f, idx) => {
                // Slightly rolled Rhodes electric piano voicing for warm natural feel
                const onset = now + idx * 0.028;
                const osc = musicCtx.createOscillator();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(f + (idx % 2 ? 0.35 : -0.35), onset);

                const over = musicCtx.createOscillator();
                over.type = 'sine';
                over.frequency.setValueAtTime(f * 2, onset);

                const lp = musicCtx.createBiquadFilter();
                lp.type = 'lowpass';
                lp.frequency.setValueAtTime(860, onset);
                lp.frequency.exponentialRampToValueAtTime(420, onset + 1.9);

                const g = musicCtx.createGain();
                g.gain.setValueAtTime(0.0001, onset);
                g.gain.linearRampToValueAtTime(0.044, onset + 0.045);
                g.gain.exponentialRampToValueAtTime(0.0007, onset + 2.05);

                const overG = musicCtx.createGain();
                overG.gain.setValueAtTime(0.008, onset);
                overG.gain.exponentialRampToValueAtTime(0.0002, onset + 0.48);

                osc.connect(lp);
                over.connect(overG);
                overG.connect(lp);
                lp.connect(g);
                g.connect(masterGain);

                osc.start(onset);
                over.start(onset);
                osc.stop(onset + 2.15);
                over.stop(onset + 0.55);
            });
        }

        function playBass(freq) {
            if (!musicCtx || !masterGain || !freq) return;
            const now = musicCtx.currentTime;
            const osc = musicCtx.createOscillator();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now);

            const lp = musicCtx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(280, now);

            const g = musicCtx.createGain();
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.14, now + 0.025);
            g.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);

            osc.connect(lp);
            lp.connect(g);
            g.connect(masterGain);
            osc.start(now);
            osc.stop(now + 0.92);
        }

        function playMelodyNote(freq) {
            if (!musicCtx || !masterGain || !freq) return;
            const now = musicCtx.currentTime;
            const osc = musicCtx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now);

            const g = musicCtx.createGain();
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.056, now + 0.028);
            g.gain.exponentialRampToValueAtTime(0.0007, now + 0.82);

            osc.connect(g);
            g.connect(masterGain);
            if (delayNode) g.connect(delayNode);
            osc.start(now);
            osc.stop(now + 0.88);
        }

        function playKick() {
            if (!musicCtx || !masterGain) return;
            const now = musicCtx.currentTime;
            const osc = musicCtx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(98, now);
            osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);

            const g = musicCtx.createGain();
            g.gain.setValueAtTime(0.13, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

            osc.connect(g);
            g.connect(masterGain);
            osc.start(now);
            osc.stop(now + 0.26);
            pulseRibbonBeat();
        }

        function playBrush(accent = false) {
            if (!musicCtx || !masterGain) return;
            const now = musicCtx.currentTime;
            const dur = accent ? 0.11 : 0.048;
            const len = Math.floor(musicCtx.sampleRate * dur);
            const buf = musicCtx.createBuffer(1, len, musicCtx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < len; i++) {
                data[i] = (Math.random() * 2 - 1) * (1 - i / len);
            }
            const src = musicCtx.createBufferSource();
            src.buffer = buf;

            const bp = musicCtx.createBiquadFilter();
            bp.type = accent ? 'bandpass' : 'highpass';
            bp.frequency.setValueAtTime(accent ? 2100 : 4800, now);

            const g = musicCtx.createGain();
            g.gain.setValueAtTime(accent ? 0.04 : 0.018, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + dur);

            src.connect(bp);
            bp.connect(g);
            g.connect(masterGain);
            src.start(now);
        }

        function startCrackle() {
            if (!musicCtx || !masterGain || crackleNode) return;
            const len = musicCtx.sampleRate * 2;
            const buf = musicCtx.createBuffer(1, len, musicCtx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < len; i++) {
                data[i] = Math.random() > 0.9965 ? (Math.random() * 2 - 1) * 0.12 : 0;
            }
            const src = musicCtx.createBufferSource();
            src.buffer = buf;
            src.loop = true;

            const g = musicCtx.createGain();
            g.gain.value = 0.16;
            src.connect(g);
            g.connect(masterGain);
            src.start();
            crackleNode = src;
        }

        function startSynthLoop() {
            try {
                if (!musicCtx) {
                    const AC = window.AudioContext || window.webkitAudioContext;
                    if (!AC) return;
                    musicCtx = new AC();
                    masterGain = musicCtx.createGain();
                    masterGain.gain.setValueAtTime(0.001, musicCtx.currentTime);
                    masterGain.connect(musicCtx.destination);

                    // Subtle dreamy tape echo send for the bell melody
                    delayNode = musicCtx.createDelay(0.6);
                    delayNode.delayTime.value = 0.325;
                    const fb = musicCtx.createGain();
                    fb.gain.value = 0.24;
                    const wet = musicCtx.createGain();
                    wet.gain.value = 0.28;
                    delayNode.connect(fb);
                    fb.connect(delayNode);
                    delayNode.connect(wet);
                    wet.connect(masterGain);
                }
                if (musicCtx.state === 'suspended') musicCtx.resume();
                masterGain.gain.cancelScheduledValues(musicCtx.currentTime);
                masterGain.gain.linearRampToValueAtTime(0.78, musicCtx.currentTime + 0.35);
                startCrackle();

                const tick = () => {
                    if (!playing) return;
                    const barStep = step % 6;
                    const chordIdx = Math.floor(step / 6) % CHORDS.length;
                    if (barStep === 0) {
                        playChord(CHORDS[chordIdx]);
                        playBass(BASS[chordIdx][0]);
                        playKick();
                    } else if (barStep === 3) {
                        playBass(BASS[chordIdx][1]);
                        playBrush(true);
                    } else if (barStep === 2 || barStep === 5) {
                        playBrush(false);
                    }
                    playMelodyNote(MELODY[chordIdx][barStep]);
                    step += 1;
                };
                tick();
                beatTimer = window.setInterval(tick, STEP_MS);
            } catch (e) {
                // Unsupported audio environment — fail silently
            }
        }

        function stopMusic() {
            playing = false;
            setUI(false);
            if (beatTimer) {
                window.clearInterval(beatTimer);
                beatTimer = 0;
            }
            if (customAudio) {
                customAudio.pause();
            }
            if (crackleNode) {
                try {
                    crackleNode.stop();
                    crackleNode.disconnect();
                } catch (e) {}
                crackleNode = null;
            }
            if (musicCtx && masterGain) {
                try {
                    masterGain.gain.cancelScheduledValues(musicCtx.currentTime);
                    masterGain.gain.linearRampToValueAtTime(0.0001, musicCtx.currentTime + 0.22);
                    const ctxRef = musicCtx;
                    window.setTimeout(() => {
                        if (!playing && ctxRef.state === 'running') {
                            ctxRef.suspend().catch(() => {});
                        }
                    }, 260);
                } catch (e) {}
            }
        }

        function startMusic() {
            playing = true;
            setUI(true);
            const customUrl = (DATA.profile.musicUrl || '').trim();
            if (customUrl) {
                if (!customAudio) {
                    customAudio = new Audio(customUrl);
                    customAudio.loop = true;
                    customAudio.volume = 0.55;
                }
                customAudio.play().catch(() => {
                    // Fallback to built-in vintage 6/8 synth loop if custom file is absent
                    startSynthLoop();
                });
                return;
            }
            startSynthLoop();
        }

        btn.addEventListener('click', () => {
            if (playing) stopMusic();
            else startMusic();
        });

        document.addEventListener('visibilitychange', () => {
            if (document.hidden && playing) {
                stopMusic();
            }
        });
    }

    /* ----------------------------------------------------------------------
       9. Dual Theme Switcher (Editorial Cobalt <-> Executive Slate & Brass)
       ---------------------------------------------------------------------- */
    function initThemeToggle() {
        const btn = document.getElementById('theme-toggle');
        const text = document.getElementById('theme-toggle-text');
        const themeMeta = document.querySelector('meta[name="theme-color"]');
        if (!btn) return;

        const THEME_KEY = 'om_portfolio_theme_v1';
        let switchTimer = 0;

        function applyTheme(theme, animate = false) {
            const isPro = theme === 'professional';
            if (animate && !prefersReducedMotion) {
                root.classList.add('is-theme-switching');
                window.clearTimeout(switchTimer);
                switchTimer = window.setTimeout(() => {
                    root.classList.remove('is-theme-switching');
                }, 320);
            }
            root.setAttribute('data-theme', isPro ? 'professional' : 'editorial');
            btn.setAttribute('aria-pressed', String(isPro));
            btn.setAttribute(
                'aria-label',
                isPro ? 'Switch to vibrant Editorial theme' : 'Switch to professional Slate & Brass theme'
            );
            btn.setAttribute('title', isPro ? 'Switch to Editorial theme' : 'Switch to Professional theme');
            if (text) text.textContent = isPro ? 'Editorial' : 'Pro';
            if (themeMeta) themeMeta.setAttribute('content', isPro ? '#141923' : '#1C2E8F');
            try {
                localStorage.setItem(THEME_KEY, isPro ? 'professional' : 'editorial');
            } catch (e) {
                // Private browsing can block localStorage
            }
        }

        const current = root.getAttribute('data-theme') === 'professional' ? 'professional' : 'editorial';
        applyTheme(current, false);

        btn.addEventListener('click', () => {
            const next = root.getAttribute('data-theme') === 'professional' ? 'editorial' : 'professional';
            applyTheme(next, true);
        });
    }

    /* ----------------------------------------------------------------------
       Init
       ---------------------------------------------------------------------- */
    const storyEl = document.getElementById('story-text');
    if (storyEl && DATA.profile.storyPlaceholder) {
        storyEl.textContent = DATA.profile.storyPlaceholder;
    }
    initThemeToggle();
    renderProjects();
    renderJourney();
    renderSkills();
    renderAchievements();
    renderCertificates();
    renderLeadership();
    updateScrollUI();
    initScrollReveals();
    initLofiCassette();
})();