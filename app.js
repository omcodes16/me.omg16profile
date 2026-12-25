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

    const STORAGE_KEY = 'om_popup_book_seen_v3';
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
       1. Loading Book Animation (< 3 s) + ?fps=1 Counter + Tab Pause
       ---------------------------------------------------------------------- */
    const progressFill = document.getElementById('intro-progress-fill');
    const progressPct = document.getElementById('intro-progress-pct');
    const skipBtn = document.getElementById('skip-intro');
    const replayIntroBtn = document.getElementById('replay-intro');

    const params = new URLSearchParams(window.location.search);
    const fpsEnabled = params.get('fps') === '1';
    const fpsHud = document.getElementById('fps-hud');
    const fpsNowEl = document.getElementById('fps-now');
    const fpsMinEl = document.getElementById('fps-min');
    const fpsReplayBtn = document.getElementById('fps-replay');

    let introRaf = 0;
    let loadTimer = 0;
    let introActive = false;
    let introPaused = false;
    let introElapsed = 0;
    let introLastNow = 0;
    let fpsLastTs = 0;
    let fpsFrames = 0;
    let fpsWindow = 0;
    let fpsLowest = Infinity;

    const OPEN_START_MS = 0;
    const INTRO_TOTAL_MS = 1550; // Crisp 3D cover open + welcome beat (< 3 s total)

    function setLoadProgress(ratio) {
        const c = Math.max(0, Math.min(1, ratio));
        if (progressFill) progressFill.style.transform = `scaleX(${c.toFixed(3)})`;
        if (progressPct) progressPct.textContent = `${Math.round(c * 100)}%`;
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

    function finishIntro() {
        stopIntroTimers();
        introActive = false;
        introPaused = false;
        setLoadProgress(1);
        root.setAttribute('data-intro', 'ready');
        try {
            localStorage.setItem(STORAGE_KEY, '1');
        } catch (e) {
            // Ignore private mode errors
        }
    }

    function tickIntro(now) {
        if (!introActive || introPaused) return;
        sampleFps(now);
        if (!introLastNow) introLastNow = now;
        introElapsed += Math.min(50, Math.max(0, now - introLastNow));
        introLastNow = now;

        if (introElapsed >= OPEN_START_MS) {
            root.setAttribute('data-intro', 'opening');
        }
        if (introElapsed >= INTRO_TOTAL_MS) {
            finishIntro();
            return;
        }
        introRaf = window.requestAnimationFrame(tickIntro);
    }

    function beginOpenAnimation() {
        stopIntroTimers();
        introActive = true;
        introPaused = Boolean(document.hidden);
        introElapsed = 0;
        introLastNow = 0;
        resetFps();
        root.setAttribute('data-intro', 'opening');
        if (!introPaused) introRaf = window.requestAnimationFrame(tickIntro);
    }

    function startIntro() {
        if (prefersReducedMotion) {
            finishIntro();
            return;
        }
        introActive = true;
        root.setAttribute('data-intro', 'loading');
        setLoadProgress(0.15);

        let doneCount = 0;
        let started = false;
        const total = 3; // fonts + window load + profile photo
        const bump = () => {
            if (started) return;
            doneCount += 1;
            setLoadProgress(doneCount / total);
            if (doneCount >= total) {
                started = true;
                loadTimer = window.setTimeout(() => {
                    if (introActive) beginOpenAnimation();
                }, 140);
            }
        };

        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(bump).catch(bump);
        } else {
            bump();
        }
        if (document.readyState === 'complete') {
            bump();
        } else {
            window.addEventListener('load', bump, { once: true });
        }
        const img = new Image();
        img.onload = bump;
        img.onerror = bump;
        img.src = DATA.profile.photo;

        loadTimer = window.setTimeout(() => {
            if (!started && introActive) {
                started = true;
                setLoadProgress(1);
                beginOpenAnimation();
            }
        }, 900);
    }

    function replayOpening() {
        if (prefersReducedMotion) return;
        window.scrollTo({ top: 0, behavior: 'auto' });
        stopIntroTimers();
        setLoadProgress(0.3);
        root.setAttribute('data-intro', 'loading');
        introActive = true;
        resetFps();
        loadTimer = window.setTimeout(() => {
            setLoadProgress(1);
            if (introActive) beginOpenAnimation();
        }, 260);
    }

    skipBtn?.addEventListener('click', finishIntro);
    replayIntroBtn?.addEventListener('click', replayOpening);
    fpsReplayBtn?.addEventListener('click', replayOpening);

    document.addEventListener('visibilitychange', () => {
        if (!introActive) return;
        if (document.hidden) {
            introPaused = true;
            if (introRaf) {
                window.cancelAnimationFrame(introRaf);
                introRaf = 0;
            }
        } else {
            introPaused = false;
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
       2. Build Flip Book Pages from data.js
       Pages: photo & intro, 1 per project, semester track, skills,
              achievements, contact
       ---------------------------------------------------------------------- */
    function buildBookPages() {
        const pages = [];

        // Page 1: Photo & intro
        pages.push({
            label: 'Intro',
            image: DATA.profile.photo,
            imageAlt: DATA.profile.name,
            isPortrait: true,
            title: DATA.profile.name,
            text: `${DATA.profile.degree}, ${DATA.profile.college}, graduating ${DATA.profile.graduation}.`,
            target: '#about',
        });

        // One page per project
        DATA.projects.forEach((p) => {
            pages.push({
                label: `Project ${p.number}`,
                image: p.image,
                imageAlt: p.imageAlt,
                title: p.title,
                text: `${p.shortSummary} Role: ${p.role}.`,
                target: `#project-${p.id}`,
            });
        });

        // Semester track page
        pages.push({
            label: 'Journey',
            title: 'My B.Tech Journey',
            list: [
                'Sem 1–2: Done',
                'Sem 3: You are here',
                'Sem 4: Starting next',
                'Sem 5–8: Graduation 2029',
            ],
            target: '#about-journey',
        });

        // Skills page
        pages.push({
            label: 'Skills',
            title: 'Toolkit',
            list: DATA.skills.map((s) => `${s.group}: ${s.items.join(', ')}`),
            target: '#skills',
        });

        // Achievements page
        pages.push({
            label: 'Awards',
            title: 'Achievements',
            list: DATA.achievements.map((a) => `${a.title} — ${a.detail}`),
            target: '#achievements',
        });

        // Contact page
        pages.push({
            label: 'Contact',
            title: "Let's connect",
            list: [
                'github.com/omcodes16',
                'linkedin.com/in/omgirigoswami',
                DATA.profile.email,
            ],
            target: '#contact',
        });

        return pages;
    }

    const bookPages = buildBookPages();
    let currentPageIdx = 0;
    let isFlipping = false;

    const flipbook = document.getElementById('flipbook');
    const flipPageCurrent = document.getElementById('flip-page-current');
    const flipLeaf = document.getElementById('flip-leaf');
    const flipLeafFront = document.getElementById('flip-leaf-front');
    const flipLeafBack = document.getElementById('flip-leaf-back');
    const bookPrevBtn = document.getElementById('book-prev');
    const bookNextBtn = document.getElementById('book-next');
    const cornerPrev = document.getElementById('corner-prev');
    const cornerNext = document.getElementById('corner-next');
    const bookCounter = document.getElementById('book-counter');
    const flipShade = document.getElementById('flip-shade');
    const bookDotsWrap = document.getElementById('book-dots');

    function buildBookDots() {
        if (!bookDotsWrap) return;
        bookDotsWrap.replaceChildren();
        bookPages.forEach((p, idx) => {
            const dot = el('button', 'book-dot');
            dot.type = 'button';
            dot.setAttribute('role', 'tab');
            dot.setAttribute('aria-label', `Go to page ${idx + 1}: ${p.title}`);
            dot.addEventListener('click', () => goToPage(idx));
            bookDotsWrap.appendChild(dot);
        });
    }

    function populateLeafBack(idx) {
        if (!flipLeafBack) return;
        const p = bookPages[idx];
        flipLeafBack.replaceChildren(
            el('span', 'flip-back-label', p ? p.label : ''),
            el('strong', 'flip-back-title', p ? p.title : '')
        );
    }

    function populatePage(container, idx) {
        const page = bookPages[idx];
        if (!container || !page) return;
        container.replaceChildren();

        const meta = el('div', 'page-meta');
        meta.appendChild(el('span', '', idx === 0 ? 'Profile' : page.label));
        const badge = el('span', 'page-badge-chip', idx === 0 ? 'CHAPTER 01' : `PG ${String(idx + 1).padStart(2, '0')}`);
        meta.appendChild(badge);
        container.appendChild(meta);

        // Bespoke two-column editorial Front Page (edge-to-edge vertical portrait!)
        if (idx === 0) {
            const grid = el('div', 'intro-page-grid');

            const photoBox = el('div', 'intro-page-photo');
            const img = document.createElement('img');
            img.src = page.image;
            img.alt = page.imageAlt || page.title;
            img.draggable = false;
            photoBox.appendChild(img);

            const info = el('div', 'intro-page-info');
            const nameHeading = el('h3', 'intro-page-name');
            nameHeading.appendChild(document.createTextNode('Om Giri'));
            nameHeading.appendChild(document.createElement('br'));
            nameHeading.appendChild(document.createTextNode('Goswami'));

            const facts = el('ul', 'intro-page-facts');
            facts.appendChild(el('li', '', DATA.profile.degree));
            facts.appendChild(el('li', '', DATA.profile.collegeShort));
            facts.appendChild(el('li', '', `Class of ${DATA.profile.graduation}`));

            const link = el('a', 'page-readmore', 'Read more');
            link.href = page.target;
            link.addEventListener('click', (e) => launchFromBook(e, page));

            const hint = el('p', 'intro-page-hint', 'flip or swipe to explore →');

            info.appendChild(nameHeading);
            info.appendChild(facts);
            info.appendChild(link);
            info.appendChild(hint);

            grid.appendChild(photoBox);
            grid.appendChild(info);
            container.appendChild(grid);
            return;
        }

        if (page.image) {
            const media = el('div', 'page-media');
            const img = document.createElement('img');
            img.src = page.image;
            img.alt = page.imageAlt || page.title;
            img.draggable = false;
            media.appendChild(img);
            container.appendChild(media);
        }

        container.appendChild(el('h3', 'page-title', page.title));

        if (page.text) {
            container.appendChild(el('p', 'page-text', page.text));
        }

        if (page.list) {
            const ul = el('ul', 'page-list');
            page.list.forEach((item) => ul.appendChild(el('li', '', item)));
            container.appendChild(ul);
        }

        const link = el('a', 'page-readmore', 'Read more');
        link.href = page.target;
        link.addEventListener('click', (e) => launchFromBook(e, page));
        container.appendChild(link);
    }

    /* Showstopper: Pop a cut-paper sheet straight OUT of the book and guide the visitor to the target section/card */
    let activeFlyEl = null;
    function launchFromBook(e, page) {
        const target = document.querySelector(page.target);
        if (!target) return;
        e.preventDefault();

        if (prefersReducedMotion || !document.body.animate) {
            target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'center' });
            return;
        }

        // Clean up any previous flying sheet if clicked twice quickly
        if (activeFlyEl) {
            activeFlyEl.remove();
            activeFlyEl = null;
        }

        const bookRect = document.getElementById('flipbook-viewport')?.getBoundingClientRect();
        if (!bookRect) {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }

        // Build crisp flying cut-paper sheet from current page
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

        // Tactile recoil on the book itself as the card launches OUT of it!
        flipbook?.animate(
            [
                { transform: 'translate3d(0, 0, 0) scale(1)' },
                { transform: 'translate3d(0, 7px, 0) scale(0.975)' },
                { transform: 'translate3d(0, -3px, 0) scale(1.01)' },
                { transform: 'translate3d(0, 0, 0) scale(1)' },
            ],
            { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );

        // Compute destination offset relative to viewport center where scroll lands
        const targetIsCard = target.classList.contains('paper-card');
        const destCenterX = window.innerWidth * 0.5;
        const destCenterY = window.innerHeight * 0.42;
        const startCenterX = bookRect.left + bookRect.width * 0.5;
        const startCenterY = bookRect.top + bookRect.height * 0.5;
        const flyDx = Math.round(destCenterX - startCenterX);
        const flyDy = Math.round(destCenterY - startCenterY);

        // Phase 1 (pop UP straight out of the book) -> Phase 2 (swoop into center as page scrolls) -> Phase 3 (stamp fade)
        const flyAnim = sheet.animate(
            [
                { transform: 'translate3d(0, 0, 0) scale(0.94)', opacity: 1, offset: 0 },
                { transform: 'translate3d(-16px, -46px, 0) scale(1.12)', opacity: 1, offset: 0.28 },
                { transform: `translate3d(${flyDx}px, ${flyDy}px, 0) scale(0.92)`, opacity: 1, offset: 0.72 },
                { transform: `translate3d(${flyDx}px, ${flyDy + 18}px, 0) scale(0.76)`, opacity: 0, offset: 1 },
            ],
            { duration: 920, easing: 'cubic-bezier(0.22, 0.9, 0.28, 1)', fill: 'forwards' }
        );

        // Trigger smooth scroll right as the card pops clear of the book
        window.setTimeout(() => {
            target.scrollIntoView({ behavior: 'smooth', block: targetIsCard ? 'center' : 'start' });
        }, 210);

        // Stamp-highlight the destination card/section when the card arrives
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
            window.setTimeout(() => target.classList.remove('is-arrived'), 1100);
        }, 680);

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
        if (bookDotsWrap) {
            Array.from(bookDotsWrap.children).forEach((dot, idx) => {
                const active = idx === currentPageIdx;
                dot.classList.toggle('is-active', active);
                dot.setAttribute('aria-selected', String(active));
            });
        }
    }

    function pulsePageEnter() {
        if (!flipPageCurrent || prefersReducedMotion) return;
        flipPageCurrent.animate(
            [
                { opacity: 0.6, transform: 'translate3d(14px, 0, 0) scale(0.97)' },
                { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
            ],
            { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
    }

    function recoilBookOnFlip(forward) {
        if (prefersReducedMotion) return;
        flipbook?.animate(
            [
                { transform: 'translate3d(0, 0, 0)' },
                { transform: `translate3d(${forward ? '-4px' : '4px'}, 2px, 0)` },
                { transform: 'translate3d(0, 0, 0)' },
            ],
            { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
        const tab = flipbook?.querySelector('.flipbook-tab');
        tab?.animate(
            [
                { transform: 'translate3d(0, 0, 0)' },
                { transform: 'translate3d(0, 8px, 0)' },
                { transform: 'translate3d(0, 0, 0)' },
            ],
            { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
    }

    let activeFlipAnim = null;
    function goToPage(targetIdx) {
        const clamped = Math.max(0, Math.min(bookPages.length - 1, targetIdx));
        if (clamped === currentPageIdx) return;

        // Cancel any in-flight animation cleanly so rapid Next clicks stay snappy!
        if (activeFlipAnim) {
            activeFlipAnim.cancel();
            activeFlipAnim = null;
            isFlipping = false;
        }

        if (prefersReducedMotion || !flipLeaf || !flipLeafFront || !flipLeafBack || !flipLeaf.animate) {
            currentPageIdx = clamped;
            populatePage(flipPageCurrent, currentPageIdx);
            updateBookControls();
            return;
        }

        const forward = clamped > currentPageIdx;
        const departingIdx = currentPageIdx;
        currentPageIdx = clamped;
        isFlipping = true;

        populatePage(flipLeafFront, departingIdx);
        populateLeafBack(clamped);
        populatePage(flipPageCurrent, clamped);
        updateBookControls();
        recoilBookOnFlip(forward);
        pulsePageEnter();

        // Flat shadow pulse behind turning page
        flipShade?.animate(
            [{ opacity: 0 }, { opacity: 0.28, offset: 0.42 }, { opacity: 0 }],
            { duration: 500, easing: 'ease-out' }
        );

        // Guaranteed unmistakable 3D WAAPI page peel with lift!
        flipLeaf.style.opacity = '1';
        flipLeaf.style.transform = '';
        flipLeaf.className = 'flip-leaf';

        const keyframes = forward
            ? [
                  { transform: 'rotateY(0deg) translateZ(2px) scale(1)', offset: 0 },
                  { transform: 'rotateY(-62deg) translateZ(52px) scale(1.03)', offset: 0.36 },
                  { transform: 'rotateY(-138deg) translateZ(26px) scale(1.01)', offset: 0.74 },
                  { transform: 'rotateY(-174deg) translateZ(0px) scale(0.98)', offset: 1 },
              ]
            : [
                  { transform: 'rotateY(-174deg) translateZ(0px) scale(0.98)', offset: 0 },
                  { transform: 'rotateY(-120deg) translateZ(48px) scale(1.02)', offset: 0.36 },
                  { transform: 'rotateY(-46deg) translateZ(26px) scale(1.02)', offset: 0.74 },
                  { transform: 'rotateY(0deg) translateZ(0px) scale(1)', offset: 1 },
              ];

        const anim = flipLeaf.animate(keyframes, {
            duration: 500,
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
                }
            });
    }

    buildBookDots();
    populatePage(flipPageCurrent, 0);
    updateBookControls();

    bookPrevBtn?.addEventListener('click', () => goToPage(currentPageIdx - 1));
    bookNextBtn?.addEventListener('click', () => goToPage(currentPageIdx + 1));
    cornerPrev?.addEventListener('click', () => goToPage(currentPageIdx - 1));
    cornerNext?.addEventListener('click', () => goToPage(currentPageIdx + 1));

    // Keyboard navigation when flip book is focused
    flipbook?.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            goToPage(currentPageIdx + 1);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            goToPage(currentPageIdx - 1);
        }
    });

    // Live 3D horizontal drag-follow (vertical swipe & mouse wheel still scroll the page!)
    const viewport = document.getElementById('flipbook-viewport');
    let dragStartX = 0;
    let dragStartY = 0;
    let trackingDrag = false;
    let lockedHorizontal = false;
    let dragDir = 0; // 1 = forward, -1 = backward
    let dragTarget = -1;

    viewport?.addEventListener('pointerdown', (e) => {
        if (isFlipping || e.target.closest('a, button')) return;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        trackingDrag = true;
        lockedHorizontal = false;
        dragDir = 0;
        dragTarget = -1;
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
            viewport.classList.add('is-dragging');
            if (!prefersReducedMotion && flipLeaf && flipLeafFront && flipLeafBack) {
                populatePage(flipLeafFront, currentPageIdx);
                populateLeafBack(dragTarget);
                populatePage(flipPageCurrent, dragTarget);
                flipLeaf.className = 'flip-leaf is-dragging';
                flipShade?.classList.add('is-active');
            }
        }

        if (lockedHorizontal && dragTarget !== -1 && !prefersReducedMotion && flipLeaf) {
            const width = Math.max(220, viewport.clientWidth);
            const ratio = Math.max(0, Math.min(1, Math.abs(dx) / (width * 0.72)));
            const angle = dragDir === 1 ? -ratio * 172 : -172 + ratio * 172;
            flipLeaf.style.transform = `rotateY(${angle.toFixed(1)}deg)`;
        }
    });

    const finishDrag = (e) => {
        if (!trackingDrag) return;
        trackingDrag = false;
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        viewport?.classList.remove('is-dragging');

        if (lockedHorizontal && dragTarget !== -1 && !prefersReducedMotion && flipLeaf) {
            const commit = Math.abs(dx) >= 52;
            isFlipping = true;
            flipLeaf.className = dragDir === 1 ? 'flip-leaf is-next' : 'flip-leaf is-prev';
            const finalTarget = commit ? dragTarget : currentPageIdx;
            const endTransform = commit
                ? dragDir === 1
                    ? 'rotateY(-172deg)'
                    : 'rotateY(0deg)'
                : dragDir === 1
                ? 'rotateY(0deg)'
                : 'rotateY(-172deg)';

            window.requestAnimationFrame(() => {
                flipLeaf.style.transform = endTransform;
            });

            window.setTimeout(() => {
                currentPageIdx = finalTarget;
                populatePage(flipPageCurrent, currentPageIdx);
                flipLeaf.className = 'flip-leaf';
                flipLeaf.style.transform = '';
                flipShade?.classList.remove('is-active');
                if (commit) pulsePageEnter();
                updateBookControls();
                isFlipping = false;
            }, 340);
        } else if ((lockedHorizontal || Math.abs(dx) > Math.abs(dy) * 1.2) && Math.abs(dx) >= 48) {
            if (dx < 0) goToPage(currentPageIdx + 1);
            else goToPage(currentPageIdx - 1);
        }

        lockedHorizontal = false;
        dragDir = 0;
        dragTarget = -1;
    };

    viewport?.addEventListener('pointerup', finishDrag);
    viewport?.addEventListener('pointercancel', () => {
        if (lockedHorizontal && dragTarget !== -1) {
            populatePage(flipPageCurrent, currentPageIdx);
            flipLeaf.className = 'flip-leaf';
            flipLeaf.style.transform = '';
            flipShade?.classList.remove('is-active');
        }
        viewport?.classList.remove('is-dragging');
        trackingDrag = false;
        lockedHorizontal = false;
        dragDir = 0;
        dragTarget = -1;
    });

    // "Open my work" flips to WeatherGPT (page 2) and scrolls to Projects
    document.getElementById('open-work-btn')?.addEventListener('click', () => {
        if (currentPageIdx === 0) goToPage(1);
        document.getElementById('projects')?.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
        });
    });

    /* ----------------------------------------------------------------------
       3. Render Sections from data.js
       ---------------------------------------------------------------------- */
    function renderProjects() {
        const grid = document.getElementById('projects-grid');
        if (!grid) return;
        grid.replaceChildren();

        DATA.projects.forEach((p) => {
            const card = el('article', `paper-card project-card ${p.cardColor}`);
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

    function renderJourney() {
        const track = document.getElementById('journey-track');
        if (!track) return;
        track.replaceChildren();

        DATA.semesters.forEach((s) => {
            const btn = el('button', `sem-node sem-${s.status}`);
            btn.type = 'button';
            btn.setAttribute('role', 'listitem');
            btn.appendChild(el('strong', '', s.sem));
            btn.appendChild(el('span', '', s.label));
            btn.addEventListener('click', () => openSemesterModal(s));
            track.appendChild(btn);
        });

        track.appendChild(el('div', 'road-flag', '2029'));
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

    function openModal(modal) {
        if (!modal) return;
        lastFocused = document.activeElement;
        modal.hidden = false;
        document.body.style.overflow = 'hidden';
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
       5. Bookmark Ribbon & Mobile Progress Bar + Nav
       ---------------------------------------------------------------------- */
    const sections = Array.from(document.querySelectorAll('section[data-section-name]'));
    const navLinks = Array.from(document.querySelectorAll('.site-nav .nav-link'));
    const ribbonLabel = document.getElementById('ribbon-label');
    const ribbonFill = document.getElementById('ribbon-fill');
    const mobileFill = document.getElementById('mobile-progress-fill');
    const menuToggle = document.getElementById('menu-toggle');
    const siteNav = document.getElementById('site-nav');

    let ticking = false;
    function updateScrollUI() {
        ticking = false;
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const pct = Math.max(0, Math.min(1, window.scrollY / max));
        if (ribbonFill) ribbonFill.style.transform = `scaleY(${pct.toFixed(3)})`;
        if (mobileFill) mobileFill.style.transform = `scaleX(${pct.toFixed(3)})`;

        const probe = window.scrollY + window.innerHeight * 0.3;
        let current = sections[0];
        for (const sec of sections) {
            if (sec.offsetTop <= probe) current = sec;
        }
        if (current) {
            if (ribbonLabel) ribbonLabel.textContent = current.getAttribute('data-section-name') || 'Home';
            const id = current.id ? `#${current.id}` : '';
            navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === id));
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
       Init
       ---------------------------------------------------------------------- */
    renderProjects();
    renderJourney();
    renderSkills();
    renderAchievements();
    renderCertificates();
    renderLeadership();
    updateScrollUI();
})();