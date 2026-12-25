/* ==========================================================================
   Om Giri Goswami — Pop-Up Book Portfolio Interactions
   Lightweight vanilla JS:
   - Real loading progress → bookmark ribbon (scaleY only)
   - 3-second opening choreography (first visit only, skippable, reduced-motion safe)
   - Subtle mouse-tilt parallax on the 3D CSS book
   - Pointer-event draggable cut-paper stickers
   - "Open my work" 3D page turn into Projects
   ========================================================================== */

(() => {
    'use strict';

    const STORAGE_KEY = 'om_popup_book_seen_v1';
    const root = document.documentElement;
    const bookMover = document.getElementById('book-mover');
    const bookTilt = document.getElementById('book-tilt');
    const bookmarkFill = document.getElementById('bookmark-fill');
    const bookmarkPct = document.getElementById('bookmark-pct');
    const skipBtn = document.getElementById('skip-intro');
    const replayBtn = document.getElementById('replay-intro');
    const openWorkBtn = document.getElementById('open-work-btn');
    const replayTurnBtn = document.getElementById('replay-turn-btn');
    const turnLeaf = document.getElementById('turn-leaf');
    const menuToggle = document.getElementById('menu-toggle');
    const siteNav = document.getElementById('site-nav');
    const contactForm = document.getElementById('contact-form');
    const formStatus = document.getElementById('form-status');

    const prefersReducedMotion =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer =
        window.matchMedia && window.matchMedia('(pointer: fine)').matches;

    let introTimers = [];
    let isIntroActive = false;

    /* ----------------------------------------------------------------------
       Geometry helper: compute center offset for the opening book
       ---------------------------------------------------------------------- */
    function measureIntroOffsets() {
        if (!bookMover) return;

        // Measure the resting position without intro offsets
        const prevState = root.getAttribute('data-intro');
        const prevTransition = bookMover.style.transition;
        bookMover.style.transition = 'none';
        root.style.setProperty('--intro-dx', '0px');
        root.style.setProperty('--intro-dy', '0px');
        root.style.setProperty('--intro-scale', '1');
        root.style.setProperty('--intro-open-shift', '0px');

        const rect = bookMover.getBoundingClientRect();
        const isMobile = window.innerWidth <= 980;
        const closedW = rect.width;

        // Center of the CLOSED book box (relative to viewport center)
        const targetX = window.innerWidth * 0.5;
        const targetY = window.innerHeight * (isMobile ? 0.44 : 0.46);
        const currentCenterX = rect.left + rect.width * 0.5;
        const currentCenterY = rect.top + rect.height * 0.5;

        // Account for resting book shift (popup-book translates right by 0.5 * book-w when open)
        const dx = Math.round(targetX - currentCenterX);
        const dy = Math.round(targetY - currentCenterY);
        const scale = isMobile ? 0.94 : Math.min(1.12, Math.max(0.96, window.innerWidth / 1280));
        // Both closed cover and open spread share the same visual center inside popup-book
        const openShift = 0;

        root.style.setProperty('--intro-dx', `${dx}px`);
        root.style.setProperty('--intro-dy', `${dy}px`);
        root.style.setProperty('--intro-scale', scale.toFixed(3));
        root.style.setProperty('--intro-open-shift', `${openShift}px`);

        // Force reflow only if needed during active intro setup
        if (prevState) {
            void bookMover.offsetHeight;
        }
        bookMover.style.transition = prevTransition;
    }

    function clearIntroTimers() {
        introTimers.forEach((id) => window.clearTimeout(id));
        introTimers = [];
    }

    function schedule(fn, ms) {
        const id = window.setTimeout(fn, ms);
        introTimers.push(id);
    }

    function setProgress(ratio) {
        const clamped = Math.max(0, Math.min(1, ratio));
        if (bookmarkFill) {
            bookmarkFill.style.transform = `scaleY(${clamped.toFixed(3)})`;
        }
        if (bookmarkPct) {
            bookmarkPct.textContent = `${Math.round(clamped * 100)}%`;
        }
    }

    function markSeen() {
        try {
            localStorage.setItem(STORAGE_KEY, '1');
        } catch (e) {
            // Ignore storage errors (private browsing)
        }
    }

    function finishIntro() {
        clearIntroTimers();
        isIntroActive = false;
        setProgress(1);
        root.setAttribute('data-intro', 'ready');
        markSeen();
    }

    /* ----------------------------------------------------------------------
       Real loading progress tracker (fonts + document + key preview images)
       ---------------------------------------------------------------------- */
    function trackRealLoadingProgress(onDone) {
        const criticalAssets = [
            './jec-resolve-app.png',
            './robo-close-up.png',
            './door-lock.png',
            './hygiene.png',
            './winning-moment.png',
        ];

        const totalTasks = criticalAssets.length + 2; // + fonts + window load
        let completed = 0;
        let finished = false;

        const bump = () => {
            if (finished) return;
            completed += 1;
            setProgress(completed / totalTasks);
            if (completed >= totalTasks) {
                finished = true;
                onDone();
            }
        };

        setProgress(0.08);

        // Task 1: Fonts ready
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(bump).catch(bump);
        } else {
            bump();
        }

        // Task 2: Window load
        if (document.readyState === 'complete') {
            bump();
        } else {
            window.addEventListener('load', bump, { once: true });
        }

        // Tasks 3..N: Preload key portfolio imagery for real progress feedback
        criticalAssets.forEach((src) => {
            const img = new Image();
            img.onload = bump;
            img.onerror = bump;
            img.src = src;
        });

        // Safety cap so slow networks never trap the user on the loader
        schedule(() => {
            if (!finished) {
                finished = true;
                setProgress(1);
                onDone();
            }
        }, 2000);
    }

    /* ----------------------------------------------------------------------
       3-Second Opening Choreography
       0–1s: cover swings open in 3D
       1–2s: paper pop-up shapes unfold one by one with bounce
       2–3s: book glides right, headline drops in, menu & buttons appear
       ---------------------------------------------------------------------- */
    function runOpeningTimeline() {
        clearIntroTimers();
        isIntroActive = true;
        // 0–1s: Cover swings open in 3D
        root.setAttribute('data-intro', 'opening');

        // 1–2s: Paper shapes unfold one by one with bounce
        schedule(() => {
            if (!isIntroActive) return;
            root.setAttribute('data-intro', 'unfolding');
        }, 950);

        // 2–3s: Book moves to right slot, headline words drop in, menu & buttons appear
        schedule(() => {
            if (!isIntroActive) return;
            root.setAttribute('data-intro', 'settling');
        }, 1950);

        // Complete at 3.0s
        schedule(() => {
            if (!isIntroActive) return;
            finishIntro();
        }, 3000);
    }

    function startIntroFlow() {
        if (prefersReducedMotion) {
            finishIntro();
            return;
        }
        isIntroActive = true;
        root.setAttribute('data-intro', 'loading');
        measureIntroOffsets();
        trackRealLoadingProgress(() => {
            if (!isIntroActive) return;
            // Brief beat so 100% bookmark fill registers visually
            schedule(() => {
                if (isIntroActive) runOpeningTimeline();
            }, 180);
        });
    }

    // Boot opening sequence if initial pre-paint check set data-intro="loading"
    if (root.getAttribute('data-intro') === 'loading') {
        startIntroFlow();
    } else {
        setProgress(1);
    }

    // Skip button & Escape key
    skipBtn?.addEventListener('click', finishIntro);
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (isIntroActive) finishIntro();
            if (siteNav?.classList.contains('is-open')) {
                siteNav.classList.remove('is-open');
                menuToggle?.setAttribute('aria-expanded', 'false');
            }
        }
    });

    // Replay opening animation cleanly from top
    replayBtn?.addEventListener('click', () => {
        if (prefersReducedMotion) return;
        window.scrollTo({ top: 0, behavior: 'auto' });
        turnLeaf?.classList.remove('is-turning');
        setProgress(0);
        root.setAttribute('data-intro', 'loading');
        // Allow layout frame before measuring center offset
        window.requestAnimationFrame(() => {
            measureIntroOffsets();
            // Quick tactile bookmark fill on replay
            let p = 0.25;
            setProgress(p);
            const step = window.setInterval(() => {
                p += 0.25;
                setProgress(p);
                if (p >= 1) {
                    window.clearInterval(step);
                }
            }, 90);
            isIntroActive = true;
            schedule(() => {
                window.clearInterval(step);
                setProgress(1);
                runOpeningTimeline();
            }, 420);
        });
    });

    window.addEventListener('resize', () => {
        if (isIntroActive) {
            measureIntroOffsets();
        }
    });

    /* ----------------------------------------------------------------------
       Subtle Mouse Tilt on the Open 3D Book (transform via CSS custom props)
       ---------------------------------------------------------------------- */
    if (finePointer && !prefersReducedMotion && bookTilt) {
        const baseX = 11;
        const baseY = -9;
        let targetX = baseX;
        let targetY = baseY;
        let currentX = baseX;
        let currentY = baseY;
        let rafId = 0;

        function animateTilt() {
            currentX += (targetX - currentX) * 0.1;
            currentY += (targetY - currentY) * 0.1;
            root.style.setProperty('--tilt-x', `${currentX.toFixed(2)}deg`);
            root.style.setProperty('--tilt-y', `${currentY.toFixed(2)}deg`);

            if (Math.abs(targetX - currentX) > 0.03 || Math.abs(targetY - currentY) > 0.03) {
                rafId = window.requestAnimationFrame(animateTilt);
            } else {
                rafId = 0;
            }
        }

        const hero = document.getElementById('home');
        hero?.addEventListener('pointermove', (e) => {
            if (root.getAttribute('data-intro') !== 'ready') return;
            const nx = e.clientX / window.innerWidth - 0.5;
            const ny = e.clientY / window.innerHeight - 0.5;
            targetX = baseX - ny * 11;
            targetY = baseY + nx * 13;
            if (!rafId) rafId = window.requestAnimationFrame(animateTilt);
        });

        hero?.addEventListener('pointerleave', () => {
            targetX = baseX;
            targetY = baseY;
            if (!rafId) rafId = window.requestAnimationFrame(animateTilt);
        });
    }

    /* ----------------------------------------------------------------------
       Draggable Cut-Paper Stickers (Pointer Events, transform only)
       ---------------------------------------------------------------------- */
    const stickers = document.querySelectorAll('.drag-sticker');
    stickers.forEach((sticker) => {
        let startX = 0;
        let startY = 0;
        let offsetX = 0;
        let offsetY = 0;
        let dragging = false;

        sticker.addEventListener('pointerdown', (e) => {
            if (root.getAttribute('data-intro') !== 'ready') return;
            dragging = true;
            startX = e.clientX - offsetX;
            startY = e.clientY - offsetY;
            sticker.classList.add('is-dragging');
            sticker.setPointerCapture?.(e.pointerId);
        });

        sticker.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            offsetX = e.clientX - startX;
            offsetY = e.clientY - startY;
            sticker.style.setProperty('--sx', `${Math.round(offsetX)}px`);
            sticker.style.setProperty('--sy', `${Math.round(offsetY)}px`);
        });

        const endDrag = (e) => {
            if (!dragging) return;
            dragging = false;
            sticker.classList.remove('is-dragging');
            sticker.releasePointerCapture?.(e.pointerId);
        };

        sticker.addEventListener('pointerup', endDrag);
        sticker.addEventListener('pointercancel', endDrag);
    });

    /* ----------------------------------------------------------------------
       "Open my work" → 3D Page Turn into the Projects Section
       ---------------------------------------------------------------------- */
    openWorkBtn?.addEventListener('click', () => {
        const projects = document.getElementById('projects');
        if (!projects) return;

        if (prefersReducedMotion || !turnLeaf) {
            projects.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
            return;
        }

        // Swing the Chapter 02 page across in 3D, then glide to Projects
        turnLeaf.classList.add('is-turning');
        window.setTimeout(() => {
            projects.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 420);
    });

    replayTurnBtn?.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        window.setTimeout(() => {
            turnLeaf?.classList.remove('is-turning');
        }, 280);
    });

    /* ----------------------------------------------------------------------
       Tilted Black Strip Quick-Jump Spotlight
       ---------------------------------------------------------------------- */
    document.querySelectorAll('.strip-item[data-jump]').forEach((item) => {
        item.addEventListener('click', (e) => {
            const targetId = item.getAttribute('data-jump');
            const target = targetId ? document.getElementById(targetId) : null;
            if (!target) return;
            e.preventDefault();
            target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'center' });
            target.classList.add('is-spotlight');
            window.setTimeout(() => target.classList.remove('is-spotlight'), 1200);
        });
    });

    /* ----------------------------------------------------------------------
       Mobile Nav Toggle
       ---------------------------------------------------------------------- */
    menuToggle?.addEventListener('click', () => {
        const isOpen = siteNav?.classList.toggle('is-open');
        menuToggle.setAttribute('aria-expanded', String(Boolean(isOpen)));
    });

    siteNav?.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
            siteNav.classList.remove('is-open');
            menuToggle?.setAttribute('aria-expanded', 'false');
        });
    });

    /* ----------------------------------------------------------------------
       Contact Form Feedback
       ---------------------------------------------------------------------- */
    contactForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!contactForm.checkValidity()) {
            contactForm.reportValidity();
            return;
        }
        const nameInput = document.getElementById('contact-name');
        const sender = nameInput?.value?.trim() || 'friend';
        if (formStatus) {
            formStatus.textContent = `Stamped! Thanks, ${sender} — reach out directly on LinkedIn or GitHub for the fastest reply.`;
        }
        contactForm.reset();
    });
})();