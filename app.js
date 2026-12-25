/* ==========================================================================
   Om Giri Goswami — Pop-Up Book Portfolio JS (data.js driven)
   - Reads projects & semesters from window.PORTFOLIO_DATA
   - Under 3s 3D opening animation (first visit only, skippable, reduced-motion safe)
   - Missing images/videos fall back to existing real repo asset if mapped,
     otherwise render a flat paper "Photo coming soon" card
   - Empty links automatically hide their button
   - Orange bookmark ribbon tracks current section (progress bar on mobile)
   ========================================================================== */

(() => {
    'use strict';

    const DATA = window.PORTFOLIO_DATA || { projects: [], semesters: [] };
    const STORAGE_KEY = 'om_popup_book_seen_v2';
    const CONTACT_EMAIL = 'omgiri68649@gmail.com';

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
    const ribbonLabel = document.getElementById('ribbon-label');
    const ribbonFill = document.getElementById('ribbon-progress-fill');
    const mobileFill = document.getElementById('mobile-progress-fill');

    const prefersReducedMotion =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer =
        window.matchMedia && window.matchMedia('(pointer: fine)').matches;

    /* ----------------------------------------------------------------------
       Paper "Photo coming soon" helper & smart media loader
       ---------------------------------------------------------------------- */
    function makePhotoSoonCard(labelText, subText) {
        const box = document.createElement('div');
        box.className = 'photo-soon';
        const badge = document.createElement('span');
        badge.className = 'photo-soon-badge';
        badge.textContent = labelText || 'Paper placeholder';
        const title = document.createElement('strong');
        title.textContent = 'Photo coming soon';
        box.appendChild(badge);
        box.appendChild(title);
        if (subText) {
            const sub = document.createElement('span');
            sub.textContent = subText;
            box.appendChild(sub);
        }
        return box;
    }

    function fileNameFromPath(path) {
        return (path || '').split('/').pop() || '';
    }

    function renderMediaInto(container, mediaItem, badgeInfo) {
        container.replaceChildren();

        const attachBadge = () => {
            if (!badgeInfo) return;
            const span = document.createElement('span');
            span.className = `project-badge ${badgeInfo.color || 'badge-white'}`;
            span.textContent = badgeInfo.text;
            container.appendChild(span);
        };

        if (!mediaItem) {
            container.appendChild(makePhotoSoonCard('No media', ''));
            attachBadge();
            return;
        }

        if (mediaItem.type === 'video') {
            const video = document.createElement('video');
            video.controls = true;
            video.playsInline = true;
            video.preload = 'metadata';
            video.setAttribute('aria-label', mediaItem.alt || 'Project video');

            const source = document.createElement('source');
            source.src = mediaItem.src;
            source.type = 'video/mp4';

            const showSoon = () => {
                container.replaceChildren(
                    makePhotoSoonCard('Video', `Add ${fileNameFromPath(mediaItem.src)} to /images`)
                );
                attachBadge();
            };

            source.addEventListener('error', showSoon);
            video.addEventListener('error', showSoon);
            video.appendChild(source);
            container.appendChild(video);
            attachBadge();
            return;
        }

        const img = document.createElement('img');
        img.alt = mediaItem.alt || 'Project preview';
        img.loading = 'lazy';
        let triedFallback = false;

        img.addEventListener('error', () => {
            if (!triedFallback && mediaItem.fallback) {
                triedFallback = true;
                img.src = mediaItem.fallback;
                return;
            }
            container.replaceChildren(
                makePhotoSoonCard('Snapshot', `Add ${fileNameFromPath(mediaItem.src)} to /images`)
            );
            attachBadge();
        });

        img.src = mediaItem.src;
        container.appendChild(img);
        attachBadge();
    }

    function appendProjectLinks(container, links, includeCaseBtn, onCaseOpen) {
        container.replaceChildren();
        if (includeCaseBtn && onCaseOpen) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'paper-btn btn-black btn-small';
            btn.textContent = 'View details →';
            btn.addEventListener('click', onCaseOpen);
            container.appendChild(btn);
        }

        if (!links) return;
        const linkDefs = [
            { key: 'live', label: 'Live Demo ↗', cls: 'paper-btn btn-orange btn-small' },
            { key: 'repo', label: 'GitHub ↗', cls: 'text-link' },
            { key: 'proof', label: 'Award Proof ↗', cls: 'text-link' },
        ];
        linkDefs.forEach((def) => {
            const url = (links[def.key] || '').trim();
            if (!url) return; // Empty link: hide the button
            const a = document.createElement('a');
            a.href = url;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.className = includeCaseBtn && def.key === 'live' ? 'text-link' : def.cls;
            a.textContent = def.label;
            container.appendChild(a);
        });
    }

    /* ----------------------------------------------------------------------
       Render Projects from data.js
       ---------------------------------------------------------------------- */
    const projectsGrid = document.getElementById('projects-grid');
    function renderProjects() {
        if (!projectsGrid) return;
        projectsGrid.replaceChildren();

        DATA.projects.forEach((project) => {
            const card = document.createElement('article');
            card.className = `paper-card project-card ${project.cardColor || 'card-white'}`;
            card.id = `project-${project.id}`;

            const mediaBtn = document.createElement('button');
            mediaBtn.type = 'button';
            mediaBtn.className = 'project-media-btn';
            mediaBtn.setAttribute('aria-label', `Open details for ${project.title}`);
            const primaryImage = project.images.find((m) => m.type === 'image') || project.images[0];
            renderMediaInto(
                mediaBtn,
                primaryImage,
                project.badge ? { text: project.badge, color: project.badgeColor } : null
            );
            mediaBtn.addEventListener('click', () => openCaseStudy(project.id));

            const body = document.createElement('div');
            body.className = 'project-body';

            const idx = document.createElement('span');
            idx.className = 'project-index';
            idx.textContent = `${project.number} / ${project.category}`;

            const h3 = document.createElement('h3');
            h3.textContent = project.title;

            const desc = document.createElement('p');
            desc.textContent = project.summary;

            const tags = document.createElement('ul');
            tags.className = 'mini-tags';
            project.stack.forEach((tech) => {
                const li = document.createElement('li');
                li.textContent = tech;
                tags.appendChild(li);
            });

            const linksRow = document.createElement('div');
            linksRow.className = 'project-links';
            appendProjectLinks(linksRow, project.links, true, () => openCaseStudy(project.id));

            body.appendChild(idx);
            body.appendChild(h3);
            body.appendChild(desc);
            body.appendChild(tags);
            body.appendChild(linksRow);

            card.appendChild(mediaBtn);
            card.appendChild(body);
            projectsGrid.appendChild(card);
        });
    }

    /* ----------------------------------------------------------------------
       Render "My B.Tech Journey" Paper Road from data.js
       ---------------------------------------------------------------------- */
    const journeyRoad = document.getElementById('journey-road');
    function renderJourney() {
        if (!journeyRoad) return;
        journeyRoad.replaceChildren();

        DATA.semesters.forEach((item) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `sem-node sem-${item.status}`;
            btn.setAttribute('role', 'listitem');
            btn.setAttribute('aria-label', `${item.sem}: ${item.label}`);

            const title = document.createElement('strong');
            title.textContent = item.sem;

            const sub = document.createElement('span');
            sub.textContent = item.label;

            btn.appendChild(title);
            btn.appendChild(sub);
            btn.addEventListener('click', () => openSemesterModal(item));
            journeyRoad.appendChild(btn);
        });

        const flag = document.createElement('div');
        flag.className = 'road-flag';
        flag.setAttribute('aria-label', 'Graduation year 2029');
        flag.textContent = '2029 ⚑';
        journeyRoad.appendChild(flag);
    }

    /* ----------------------------------------------------------------------
       Modal System (Case Study, Semester Details, Certificate Lightbox)
       ---------------------------------------------------------------------- */
    const caseModal = document.getElementById('case-modal');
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

    function closeAllModals() {
        let closedAny = false;
        [caseModal, semModal, lightboxModal].forEach((m) => {
            if (m && !m.hidden) {
                m.hidden = true;
                closedAny = true;
            }
        });
        if (closedAny) {
            document.body.style.overflow = '';
            lastFocused?.focus?.();
            lastFocused = null;
        }
    }

    document.querySelectorAll('[data-close-modal]').forEach((el) => {
        el.addEventListener('click', closeAllModals);
    });

    function openCaseStudy(id) {
        const project = DATA.projects.find((p) => p.id === id);
        if (!project || !caseModal) return;

        const stageEl = document.getElementById('case-media-stage');
        const thumbsEl = document.getElementById('case-thumbs');
        const eyebrowEl = document.getElementById('case-eyebrow');
        const titleEl = document.getElementById('case-title');
        const summaryEl = document.getElementById('case-summary');
        const roleEl = document.getElementById('case-role');
        const stackEl = document.getElementById('case-stack');
        const actionsEl = document.getElementById('case-actions');

        if (eyebrowEl) eyebrowEl.textContent = project.badge || project.category;
        if (titleEl) titleEl.textContent = project.title;
        if (summaryEl) summaryEl.textContent = project.summary;
        if (roleEl) roleEl.textContent = `Role: ${project.role}`;

        if (stageEl) {
            renderMediaInto(stageEl, project.images[0], null);
        }

        if (thumbsEl) {
            thumbsEl.replaceChildren();
            if (project.images.length > 1) {
                thumbsEl.hidden = false;
                project.images.forEach((media, idx) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = `case-thumb-btn${idx === 0 ? ' is-active' : ''}`;
                    btn.setAttribute('aria-label', `View media ${idx + 1}: ${media.alt}`);

                    if (media.type === 'video') {
                        btn.textContent = '▶ Video';
                    } else {
                        const ti = document.createElement('img');
                        ti.alt = '';
                        let usedFb = false;
                        ti.addEventListener('error', () => {
                            if (!usedFb && media.fallback) {
                                usedFb = true;
                                ti.src = media.fallback;
                                return;
                            }
                            btn.replaceChildren();
                            btn.textContent = `Img ${idx + 1}`;
                        });
                        ti.src = media.src;
                        btn.appendChild(ti);
                    }

                    btn.addEventListener('click', () => {
                        if (stageEl) renderMediaInto(stageEl, media, null);
                        thumbsEl.querySelectorAll('.case-thumb-btn').forEach((b) => b.classList.remove('is-active'));
                        btn.classList.add('is-active');
                    });
                    thumbsEl.appendChild(btn);
                });
            } else {
                thumbsEl.hidden = true;
            }
        }

        if (stackEl) {
            stackEl.replaceChildren();
            project.stack.forEach((tech) => {
                const li = document.createElement('li');
                li.textContent = tech;
                stackEl.appendChild(li);
            });
        }

        if (actionsEl) {
            appendProjectLinks(actionsEl, project.links, false, null);
        }

        openModal(caseModal);
    }

    function openSemesterModal(item) {
        if (!semModal) return;
        const pillEl = document.getElementById('sem-status-pill');
        const titleEl = document.getElementById('sem-title');
        const labelEl = document.getElementById('sem-label');
        const promptTitleEl = document.getElementById('sem-prompt-title');
        const noteEl = document.getElementById('sem-note');

        if (pillEl) {
            pillEl.textContent = item.status === 'current' ? 'Active' : item.status;
            pillEl.style.backgroundColor =
                item.status === 'completed'
                    ? '#19B88A'
                    : item.status === 'current'
                    ? '#FFD23F'
                    : item.status === 'next'
                    ? '#FF5A36'
                    : '#FFFFFF';
            pillEl.style.color = item.status === 'next' ? '#FFFFFF' : '#111111';
        }
        if (titleEl) titleEl.textContent = item.sem;
        if (labelEl) labelEl.textContent = item.label;
        if (promptTitleEl) promptTitleEl.textContent = item.promptTitle;
        if (noteEl) noteEl.textContent = item.note;

        openModal(semModal);
    }

    /* Lightbox triggers for certificates & CodeKumbh proof photos */
    document.querySelectorAll('.lightbox-trigger').forEach((trigger) => {
        trigger.addEventListener('click', () => {
            const src = trigger.getAttribute('data-lightbox-src');
            const title = trigger.getAttribute('data-lightbox-title') || '';
            const meta = trigger.getAttribute('data-lightbox-meta') || '';
            const imgEl = document.getElementById('lightbox-img');
            const titleEl = document.getElementById('lightbox-title');
            const metaEl = document.getElementById('lightbox-meta');
            if (!src || !imgEl) return;
            imgEl.src = src;
            imgEl.alt = title;
            if (titleEl) titleEl.textContent = title;
            if (metaEl) metaEl.textContent = meta;
            openModal(lightboxModal);
        });
    });

    /* ----------------------------------------------------------------------
       Under-3s Opening Choreography (pausable rAF, zero layout shift)
       Laptop: closed center -> 3D 2-page spread -> pop-ups -> slide right + headline
       Phone:  smaller fitted cover -> open -> fewer shapes -> settle below text
       Total animation: 2.45 s (< 3 s). Pauses when tab is hidden.
       ---------------------------------------------------------------------- */
    const INTRO_DURATION_MS = 2450;
    const PHASE_UNFOLD_MS = 800;
    const PHASE_SETTLE_MS = 1550;

    const urlParams = new URLSearchParams(window.location.search);
    const fpsEnabled = urlParams.get('fps') === '1';
    const fpsHud = document.getElementById('fps-hud');
    const fpsNowEl = document.getElementById('fps-now');
    const fpsMinEl = document.getElementById('fps-min');
    const fpsShapesEl = document.getElementById('fps-shapes');
    const fpsReplayBtn = document.getElementById('fps-replay');

    let introRafId = 0;
    let loadSafetyTimer = 0;
    let loadDelayTimer = 0;
    let isIntroActive = false;
    let isIntroPaused = false;
    let introElapsed = 0;
    let introLastNow = 0;
    let currentPhase = root.getAttribute('data-intro') || 'ready';

    // FPS tracking state (active during intro when measuring or ?fps=1)
    let fpsLastTs = 0;
    let fpsFrames = 0;
    let fpsWindowMs = 0;
    let fpsLowest = Infinity;
    let fpsLastReadout = 0;
    let slowFrameStreak = 0;
    let lowPerfTriggered = false;

    function getActiveShapeCount() {
        const phone = window.innerWidth <= 980;
        if (lowPerfTriggered) return 3;
        return phone ? 4 : 6;
    }

    function updateFpsHud(nowVal, minVal) {
        if (!fpsEnabled || !fpsHud) return;
        if (typeof nowVal === 'number' && fpsNowEl) {
            fpsNowEl.textContent = String(Math.round(nowVal));
        }
        if (fpsMinEl) {
            fpsMinEl.textContent = Number.isFinite(minVal) ? String(Math.round(minVal)) : '--';
        }
        if (fpsShapesEl) {
            const count = getActiveShapeCount();
            fpsShapesEl.textContent = lowPerfTriggered ? `${count} shapes (auto)` : `${count} shapes`;
        }
    }

    function resetFpsStats() {
        fpsLastTs = 0;
        fpsFrames = 0;
        fpsWindowMs = 0;
        fpsLowest = Infinity;
        fpsLastReadout = 0;
        slowFrameStreak = 0;
        updateFpsHud(null, Infinity);
        if (fpsNowEl) fpsNowEl.textContent = '--';
    }

    function triggerLowPerfMode() {
        if (lowPerfTriggered) return;
        lowPerfTriggered = true;
        root.setAttribute('data-perf', 'low');
        updateFpsHud(fpsLastReadout || undefined, fpsLowest);
    }

    // Proactive check for constrained hardware
    if (
        (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
        (navigator.deviceMemory && navigator.deviceMemory <= 2)
    ) {
        triggerLowPerfMode();
    }

    if (fpsEnabled && fpsHud) {
        fpsHud.hidden = false;
        root.setAttribute('data-fps', '1');
        updateFpsHud(null, Infinity);
        if (prefersReducedMotion && fpsShapesEl) {
            fpsShapesEl.textContent = 'reduced motion';
        }
    }

    function measureIntroOffsets() {
        if (!bookMover) return;
        const prevTransition = bookMover.style.transition;
        bookMover.style.transition = 'none';
        root.style.setProperty('--intro-dx', '0px');
        root.style.setProperty('--intro-dy', '0px');
        root.style.setProperty('--intro-scale', '1');
        root.style.setProperty('--intro-open-scale', '1');
        root.style.setProperty('--intro-open-shift', '0px');

        const rect = bookMover.getBoundingClientRect();
        const isPhone = window.innerWidth <= 980;
        const targetX = window.innerWidth * 0.5;
        const targetY = window.innerHeight * (isPhone ? 0.44 : 0.46);
        const currentCenterX = rect.left + rect.width * 0.5;
        const currentCenterY = rect.top + rect.height * 0.5;

        const dx = Math.round(targetX - currentCenterX);
        const dy = Math.round(targetY - currentCenterY);

        // Laptop: generous center presence. Phone: smaller single-cover fitted cleanly inside viewport
        const closedScale = isPhone
            ? Math.min(0.92, (window.innerWidth - 52) / Math.max(120, rect.width))
            : Math.min(1.08, Math.max(0.96, window.innerWidth / 1280));
        // When opened into a two-page spread, fit cleanly inside phone viewport with zero sideways scroll
        const openScale = isPhone
            ? Math.min(0.86, (window.innerWidth - 36) / Math.max(240, rect.width * 2))
            : closedScale;

        root.style.setProperty('--intro-dx', `${dx}px`);
        root.style.setProperty('--intro-dy', `${dy}px`);
        root.style.setProperty('--intro-scale', closedScale.toFixed(3));
        root.style.setProperty('--intro-open-scale', openScale.toFixed(3));
        root.style.setProperty('--intro-open-shift', '0px');

        void bookMover.offsetHeight;
        bookMover.style.transition = prevTransition;
    }

    function clearIntroTimers() {
        if (introRafId) {
            window.cancelAnimationFrame(introRafId);
            introRafId = 0;
        }
        if (loadSafetyTimer) {
            window.clearTimeout(loadSafetyTimer);
            loadSafetyTimer = 0;
        }
        if (loadDelayTimer) {
            window.clearTimeout(loadDelayTimer);
            loadDelayTimer = 0;
        }
    }

    function setProgress(ratio) {
        const clamped = Math.max(0, Math.min(1, ratio));
        if (bookmarkFill) bookmarkFill.style.transform = `scaleY(${clamped.toFixed(3)})`;
        if (bookmarkPct) bookmarkPct.textContent = `${Math.round(clamped * 100)}%`;
    }

    function markSeen() {
        try {
            localStorage.setItem(STORAGE_KEY, '1');
        } catch (e) {
            // Ignore private browsing errors
        }
    }

    function setIntroPhase(phase) {
        if (currentPhase === phase) return;
        currentPhase = phase;
        root.setAttribute('data-intro', phase);
    }

    function finishIntro() {
        clearIntroTimers();
        isIntroActive = false;
        isIntroPaused = false;
        root.removeAttribute('data-intro-paused');
        setProgress(1);
        setIntroPhase('ready');
        updateFpsHud(fpsLastReadout || undefined, fpsLowest);
        markSeen();
    }

    function sampleFps(now) {
        if (!fpsLastTs) {
            fpsLastTs = now;
            return;
        }
        const dt = now - fpsLastTs;
        fpsLastTs = now;
        if (dt <= 0 || dt > 120) return; // Ignore warmup / tab resume spikes

        fpsFrames += 1;
        fpsWindowMs += dt;

        // Detect slow frames adaptively to reduce pop-up shapes
        if (dt > 28) {
            slowFrameStreak += 1;
            if (slowFrameStreak >= 4) triggerLowPerfMode();
        } else {
            slowFrameStreak = Math.max(0, slowFrameStreak - 1);
        }

        if (fpsWindowMs >= 160) {
            const fps = (fpsFrames * 1000) / fpsWindowMs;
            fpsLastReadout = fps;
            if (fps < fpsLowest) fpsLowest = fps;
            if (fps < 42) triggerLowPerfMode();
            updateFpsHud(fps, fpsLowest);
            fpsFrames = 0;
            fpsWindowMs = 0;
        }
    }

    function tickIntro(now) {
        if (!isIntroActive || isIntroPaused) return;

        sampleFps(now);

        if (!introLastNow) {
            introLastNow = now;
        }
        const delta = Math.min(50, Math.max(0, now - introLastNow));
        introLastNow = now;
        introElapsed += delta;

        if (introElapsed >= INTRO_DURATION_MS) {
            finishIntro();
            return;
        }
        if (introElapsed >= PHASE_SETTLE_MS) {
            setIntroPhase('settling');
        } else if (introElapsed >= PHASE_UNFOLD_MS) {
            setIntroPhase('unfolding');
        } else {
            setIntroPhase('opening');
        }

        introRafId = window.requestAnimationFrame(tickIntro);
    }

    function trackRealLoadingProgress(onDone) {
        const criticalAssets = ['./om-profile.jpg', './jec-resolve-app.png', './robo-close-up.png'];
        const totalTasks = criticalAssets.length + 2;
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

        setProgress(0.1);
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
        criticalAssets.forEach((src) => {
            const img = new Image();
            img.onload = bump;
            img.onerror = bump;
            img.src = src;
        });

        loadSafetyTimer = window.setTimeout(() => {
            if (!finished) {
                finished = true;
                setProgress(1);
                onDone();
            }
        }, 1200);
    }

    function runOpeningTimeline() {
        clearIntroTimers();
        isIntroActive = true;
        isIntroPaused = Boolean(document.hidden);
        introElapsed = 0;
        introLastNow = 0;
        resetFpsStats();
        setIntroPhase('opening');

        if (isIntroPaused) {
            root.setAttribute('data-intro-paused', 'true');
            return;
        }
        root.removeAttribute('data-intro-paused');
        introRafId = window.requestAnimationFrame(tickIntro);
    }

    function startIntroFlow() {
        if (prefersReducedMotion) {
            finishIntro();
            return;
        }
        isIntroActive = true;
        setIntroPhase('loading');
        measureIntroOffsets();
        trackRealLoadingProgress(() => {
            loadDelayTimer = window.setTimeout(() => {
                if (isIntroActive && !document.hidden) runOpeningTimeline();
                else if (isIntroActive && document.hidden) {
                    isIntroPaused = true;
                    root.setAttribute('data-intro-paused', 'true');
                    introElapsed = 0;
                    currentPhase = 'opening';
                }
            }, 140);
        });
    }

    // Pause opening animation & FPS sampling when the tab is hidden
    document.addEventListener('visibilitychange', () => {
        if (!isIntroActive) return;
        if (document.hidden) {
            isIntroPaused = true;
            root.setAttribute('data-intro-paused', 'true');
            if (introRafId) {
                window.cancelAnimationFrame(introRafId);
                introRafId = 0;
            }
        } else {
            isIntroPaused = false;
            root.removeAttribute('data-intro-paused');
            introLastNow = 0;
            fpsLastTs = 0;
            if (currentPhase === 'loading') {
                runOpeningTimeline();
            } else {
                introRafId = window.requestAnimationFrame(tickIntro);
            }
        }
    });

    /* ----------------------------------------------------------------------
       Orange Bookmark Ribbon + Mobile Scroll Progress + Active Nav Highlight
       ---------------------------------------------------------------------- */
    const trackedSections = Array.from(document.querySelectorAll('section[data-section-name]'));
    const navLinks = Array.from(document.querySelectorAll('.site-nav .nav-tab'));
    let scrollTicking = false;

    function updateScrollUI() {
        scrollTicking = false;
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));

        if (ribbonFill) ribbonFill.style.transform = `scaleY(${progress.toFixed(3)})`;
        if (mobileFill) mobileFill.style.transform = `scaleX(${progress.toFixed(3)})`;

        const probeY = window.scrollY + window.innerHeight * 0.32;
        let current = trackedSections[0];
        for (const sec of trackedSections) {
            if (sec.offsetTop <= probeY) current = sec;
        }

        if (current) {
            const name = current.getAttribute('data-section-name') || 'Home';
            if (ribbonLabel) ribbonLabel.textContent = name;
            const currentId = current.id ? `#${current.id}` : '';
            navLinks.forEach((link) => {
                link.classList.toggle('is-active', link.getAttribute('href') === currentId);
            });
        }
    }

    window.addEventListener(
        'scroll',
        () => {
            if (!scrollTicking) {
                scrollTicking = true;
                window.requestAnimationFrame(updateScrollUI);
            }
        },
        { passive: true }
    );

    /* ----------------------------------------------------------------------
       Mouse Tilt, Draggable Stickers, Page Turn, Strip Jump, Nav & Contact
       ---------------------------------------------------------------------- */
    if (finePointer && !prefersReducedMotion && bookTilt) {
        const baseX = 11;
        const baseY = -9;
        let targetX = baseX;
        let targetY = baseY;
        let currentX = baseX;
        let currentY = baseY;
        let rafId = 0;

        const animateTilt = () => {
            currentX += (targetX - currentX) * 0.1;
            currentY += (targetY - currentY) * 0.1;
            root.style.setProperty('--tilt-x', `${currentX.toFixed(2)}deg`);
            root.style.setProperty('--tilt-y', `${currentY.toFixed(2)}deg`);
            if (Math.abs(targetX - currentX) > 0.03 || Math.abs(targetY - currentY) > 0.03) {
                rafId = window.requestAnimationFrame(animateTilt);
            } else {
                rafId = 0;
            }
        };

        const hero = document.getElementById('home');
        hero?.addEventListener('pointermove', (e) => {
            if (root.getAttribute('data-intro') !== 'ready') return;
            targetX = baseX - (e.clientY / window.innerHeight - 0.5) * 11;
            targetY = baseY + (e.clientX / window.innerWidth - 0.5) * 13;
            if (!rafId) rafId = window.requestAnimationFrame(animateTilt);
        });
        hero?.addEventListener('pointerleave', () => {
            targetX = baseX;
            targetY = baseY;
            if (!rafId) rafId = window.requestAnimationFrame(animateTilt);
        });
    }

    document.querySelectorAll('.drag-sticker').forEach((sticker) => {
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

    openWorkBtn?.addEventListener('click', () => {
        const projects = document.getElementById('projects');
        if (!projects) return;
        if (prefersReducedMotion || !turnLeaf) {
            projects.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
            return;
        }
        turnLeaf.classList.add('is-turning');
        window.setTimeout(() => {
            projects.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 400);
    });

    replayTurnBtn?.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        window.setTimeout(() => turnLeaf?.classList.remove('is-turning'), 260);
    });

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

    menuToggle?.addEventListener('click', () => {
        const isOpen = siteNav?.classList.toggle('is-open');
        menuToggle.setAttribute('aria-expanded', String(Boolean(isOpen)));
    });

    navLinks.forEach((link) => {
        link.addEventListener('click', () => {
            siteNav?.classList.remove('is-open');
            menuToggle?.setAttribute('aria-expanded', 'false');
        });
    });

    let replayStepTimer = 0;
    function triggerReplay() {
        if (prefersReducedMotion) return;
        clearIntroTimers();
        if (replayStepTimer) {
            window.clearInterval(replayStepTimer);
            replayStepTimer = 0;
        }
        window.scrollTo({ top: 0, behavior: 'auto' });
        turnLeaf?.classList.remove('is-turning');
        setProgress(0);
        resetFpsStats();
        isIntroActive = true;
        isIntroPaused = false;
        root.removeAttribute('data-intro-paused');
        setIntroPhase('loading');
        window.requestAnimationFrame(() => {
            measureIntroOffsets();
            let p = 0.3;
            setProgress(p);
            replayStepTimer = window.setInterval(() => {
                p += 0.35;
                setProgress(p);
                if (p >= 1) {
                    window.clearInterval(replayStepTimer);
                    replayStepTimer = 0;
                }
            }, 70);
            loadDelayTimer = window.setTimeout(() => {
                if (replayStepTimer) {
                    window.clearInterval(replayStepTimer);
                    replayStepTimer = 0;
                }
                setProgress(1);
                if (isIntroActive) runOpeningTimeline();
            }, 290);
        });
    }

    skipBtn?.addEventListener('click', () => {
        if (replayStepTimer) {
            window.clearInterval(replayStepTimer);
            replayStepTimer = 0;
        }
        finishIntro();
    });
    replayBtn?.addEventListener('click', triggerReplay);
    fpsReplayBtn?.addEventListener('click', triggerReplay);

    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (isIntroActive) finishIntro();
            closeAllModals();
            if (siteNav?.classList.contains('is-open')) {
                siteNav.classList.remove('is-open');
                menuToggle?.setAttribute('aria-expanded', 'false');
            }
        }
    });

    window.addEventListener('resize', () => {
        if (isIntroActive) measureIntroOffsets();
        updateScrollUI();
    });

    function copyText(text, onSuccess) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(onSuccess).catch(() => fallbackCopy(text, onSuccess));
        } else {
            fallbackCopy(text, onSuccess);
        }
    }

    function fallbackCopy(text, onSuccess) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
            document.execCommand('copy');
            onSuccess();
        } catch (err) {
            // Ignore
        }
        document.body.removeChild(ta);
    }

    const copyEmailBtn = document.getElementById('copy-email-btn');
    copyEmailBtn?.addEventListener('click', () => {
        copyText(CONTACT_EMAIL, () => {
            copyEmailBtn.textContent = 'Copied!';
            copyEmailBtn.classList.add('is-copied');
            window.setTimeout(() => {
                copyEmailBtn.textContent = 'Copy email';
                copyEmailBtn.classList.remove('is-copied');
            }, 1800);
        });
    });

    contactForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!contactForm.checkValidity()) {
            contactForm.reportValidity();
            return;
        }
        const name = document.getElementById('contact-name')?.value?.trim() || 'Visitor';
        const email = document.getElementById('contact-email')?.value?.trim() || '';
        const message = document.getElementById('contact-message')?.value?.trim() || '';
        const subject = `Portfolio message from ${name}`;
        const body = `Hi Om,\n\n${message}\n\n— ${name}\nReply to: ${email}`;
        window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

        if (formStatus) {
            formStatus.replaceChildren();
            const text = document.createElement('span');
            text.textContent = `Opening your email app to send to ${CONTACT_EMAIL}. No app? `;
            const copyMsgBtn = document.createElement('button');
            copyMsgBtn.type = 'button';
            copyMsgBtn.className = 'copy-chip';
            copyMsgBtn.textContent = 'Copy message';
            copyMsgBtn.addEventListener('click', () => {
                copyText(`${subject}\n\n${body}`, () => {
                    copyMsgBtn.textContent = 'Copied!';
                    copyMsgBtn.classList.add('is-copied');
                });
            });
            formStatus.appendChild(text);
            formStatus.appendChild(copyMsgBtn);
        }
    });

    /* ----------------------------------------------------------------------
       Initialize
       ---------------------------------------------------------------------- */
    renderProjects();
    renderJourney();
    updateScrollUI();

    if (root.getAttribute('data-intro') === 'loading') {
        startIntroFlow();
    } else {
        setProgress(1);
    }
})();