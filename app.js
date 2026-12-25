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
       Under-3s Opening Choreography (first visit only, real loading progress)
       ---------------------------------------------------------------------- */
    let introTimers = [];
    let isIntroActive = false;

    function measureIntroOffsets() {
        if (!bookMover) return;
        const prevTransition = bookMover.style.transition;
        bookMover.style.transition = 'none';
        root.style.setProperty('--intro-dx', '0px');
        root.style.setProperty('--intro-dy', '0px');
        root.style.setProperty('--intro-scale', '1');
        root.style.setProperty('--intro-open-shift', '0px');

        const rect = bookMover.getBoundingClientRect();
        const isMobile = window.innerWidth <= 980;
        const targetX = window.innerWidth * 0.5;
        const targetY = window.innerHeight * (isMobile ? 0.44 : 0.46);
        const currentCenterX = rect.left + rect.width * 0.5;
        const currentCenterY = rect.top + rect.height * 0.5;

        const dx = Math.round(targetX - currentCenterX);
        const dy = Math.round(targetY - currentCenterY);
        const scale = isMobile ? 0.94 : Math.min(1.1, Math.max(0.96, window.innerWidth / 1280));

        root.style.setProperty('--intro-dx', `${dx}px`);
        root.style.setProperty('--intro-dy', `${dy}px`);
        root.style.setProperty('--intro-scale', scale.toFixed(3));
        root.style.setProperty('--intro-open-shift', '0px');

        void bookMover.offsetHeight;
        bookMover.style.transition = prevTransition;
    }

    function clearIntroTimers() {
        introTimers.forEach((id) => window.clearTimeout(id));
        introTimers = [];
    }

    function schedule(fn, ms) {
        introTimers.push(window.setTimeout(fn, ms));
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

    function finishIntro() {
        clearIntroTimers();
        isIntroActive = false;
        setProgress(1);
        root.setAttribute('data-intro', 'ready');
        markSeen();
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

        schedule(() => {
            if (!finished) {
                finished = true;
                setProgress(1);
                onDone();
            }
        }, 1200);
    }

    // Total opening animation duration: 2.55 s (cleanly under 3 seconds!)
    function runOpeningTimeline() {
        clearIntroTimers();
        isIntroActive = true;
        root.setAttribute('data-intro', 'opening');

        schedule(() => {
            if (isIntroActive) root.setAttribute('data-intro', 'unfolding');
        }, 820);

        schedule(() => {
            if (isIntroActive) root.setAttribute('data-intro', 'settling');
        }, 1620);

        schedule(() => {
            if (isIntroActive) finishIntro();
        }, 2550);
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
            schedule(() => {
                if (isIntroActive) runOpeningTimeline();
            }, 140);
        });
    }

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

    skipBtn?.addEventListener('click', finishIntro);
    replayBtn?.addEventListener('click', () => {
        if (prefersReducedMotion) return;
        window.scrollTo({ top: 0, behavior: 'auto' });
        turnLeaf?.classList.remove('is-turning');
        setProgress(0);
        root.setAttribute('data-intro', 'loading');
        window.requestAnimationFrame(() => {
            measureIntroOffsets();
            let p = 0.3;
            setProgress(p);
            const step = window.setInterval(() => {
                p += 0.35;
                setProgress(p);
                if (p >= 1) window.clearInterval(step);
            }, 80);
            isIntroActive = true;
            schedule(() => {
                window.clearInterval(step);
                setProgress(1);
                runOpeningTimeline();
            }, 340);
        });
    });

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