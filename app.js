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
            './om-profile.jpg',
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
            closeAllModals();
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
       Clipboard helper (navigator.clipboard with textarea fallback)
       ---------------------------------------------------------------------- */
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
            // Ignore copy failure silently
        }
        document.body.removeChild(ta);
    }

    /* ----------------------------------------------------------------------
       Modal System (Project Case-Study Modal + Certificate/Photo Lightbox)
       ---------------------------------------------------------------------- */
    const caseModal = document.getElementById('case-modal');
    const lightboxModal = document.getElementById('lightbox-modal');
    let lastFocused = null;

    function openModal(modal) {
        if (!modal) return;
        lastFocused = document.activeElement;
        modal.hidden = false;
        document.body.style.overflow = 'hidden';
        const closeBtn = modal.querySelector('.modal-close');
        closeBtn?.focus?.();
    }

    function closeAllModals() {
        let closedAny = false;
        [caseModal, lightboxModal].forEach((m) => {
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

    /* Real project case-study data sourced strictly from repo README, GitHub & CV */
    const CASE_STUDIES = {
        'jec-resolve': {
            eyebrow: '01 · 1st Prize · Code Kumbh 2.0',
            title: 'JEC-Resolve',
            goal: 'Replace opaque, slow college complaint processes with a transparent grievance workflow where every issue can be submitted, assigned, and tracked end to end.',
            build: 'Built from scratch during a 24-hour hackathon at Jabalpur Engineering College with Team The Code Matrix. Uses React.js with role-based access control (RBAC) across separate Student, Faculty, and Admin views backed by centralized persistent storage.',
            highlights: [
                'Automated unique tracking ID generated for every submitted grievance',
                'Real-time status progression from submission to resolution',
                'Dedicated RBAC dashboards for Students, Faculty, and Administrators',
                'Won 1st Prize in Best in Open Innovation at Code Kumbh 2.0',
            ],
            stack: ['React.js', 'RBAC', 'Database design', 'Vercel'],
            images: [{ src: './jec-resolve-app.png', alt: 'JEC-Resolve grievance management web platform UI' }],
            links: [
                { label: 'Live Demo ↗', href: 'https://omcodes-forcodekumb-hh.vercel.app/', style: 'paper-btn btn-orange btn-small' },
                { label: 'GitHub Repo ↗', href: 'https://github.com/omcodes16/omcodesFORCODEKUMBHh', style: 'paper-btn btn-yellow btn-small' },
                {
                    label: 'Win Proof →',
                    href: 'https://www.linkedin.com/posts/om-giri-goswami-7b03a8374_openinnovation-firsthackathon-webdevelopment-activity-7438593608766615552-pN-e?utm_source=share&utm_medium=member_desktop&rcm=ACoAAFybSHQBva5Jjva8Ivu5Jlzv5AxXG4ve4-4',
                    style: 'text-link',
                },
            ],
        },
        'robo-race': {
            eyebrow: '02 · Robotics · INERTIA 2.0',
            title: 'Kinetic Showdown Robo Race',
            goal: 'Engineer a fast, agile wireless racing car capable of tight turns and responsive control on a competitive tech-fest track.',
            build: 'Powered by an ESP32 microcontroller paired with an L298N dual H-bridge motor driver and HC-05 Bluetooth module. Custom C++ firmware applies PWM speed modulation and differential steering to tune acceleration and cornering.',
            highlights: [
                'Real-time Bluetooth command execution with tuned motor response',
                'PWM speed regulation for smooth acceleration and braking',
                'Differential steering for sharp competitive turns',
                'Custom reinforced chassis field-tested for rough track obstacles',
            ],
            stack: ['ESP32', 'L298N Driver', 'HC-05 Bluetooth', 'C++', 'PWM'],
            images: [
                { src: './robo-close-up.png', alt: 'Close-up of ESP32 robotic race car hardware' },
                { src: './robo-team.png', alt: 'Om Giri Goswami holding the custom RC robo car' },
                { src: './robo-build.png', alt: 'Exposed ESP32 and L298N wiring inside chassis during outdoor testing' },
            ],
            requestTopic: 'Kinetic Showdown Robo Race schematics & C++ code',
        },
        'door-lock': {
            eyebrow: '03 · Embedded Security · Arduino',
            title: 'Smart Door Lock System',
            goal: 'Build a reliable, standalone PIN-authenticated door lock controller that keeps working and remembers passwords even after power cuts.',
            build: 'Arduino (ATmega328P) reads debounced entries from a 4×4 matrix keypad, guides users via a 16×2 I2C LCD display, verifies passwords stored in non-volatile EEPROM memory, and actuates a solenoid/servo lock mechanism.',
            highlights: [
                'Multi-digit PIN authentication with debounced matrix keypad logic',
                'EEPROM persistence keeps stored credentials safe across power loss',
                'Clear real-time feedback on a 16×2 I2C LCD module',
                'Complete end-to-end hardware + C++ firmware integration',
            ],
            stack: ['Arduino ATmega328P', '4×4 Keypad', 'I2C LCD', 'EEPROM', 'C++'],
            images: [{ src: './door-lock.png', alt: 'Arduino Smart Door Lock System prototype' }],
            requestTopic: 'Smart Door Lock System wiring & Arduino code',
        },
        hygiene: {
            eyebrow: '04 · IoT Automation · Arduino',
            title: 'Non-Contact Hygiene System',
            goal: 'Eliminate physical contact at shared dispensers in schools, hospitals, and public spaces using affordable sensing hardware.',
            build: 'An Arduino ATmega328P continuously reads an ultrasonic proximity detector calibrated for a 5–10 cm trigger window. Noise-filtering logic ignores stray spikes before actuating a servo motor / solenoid valve for instant dispensing.',
            highlights: [
                'Hands-free 5–10 cm detection window for reliable activation',
                'Software noise filtering cuts down accidental false triggers',
                'Immediate servo/solenoid response on hand detection',
                'Designed for real-world deployment in shared public spaces',
            ],
            stack: ['Arduino ATmega328P', 'Ultrasonic Sensor', 'Servo / Solenoid', 'C'],
            images: [{ src: './hygiene.png', alt: 'Non-Contact Hygiene System ultrasonic sensor prototype' }],
            requestTopic: 'Non-Contact Hygiene System circuit & C code',
        },
    };

    function prefillContact(topic) {
        closeAllModals();
        const contactSection = document.getElementById('contact');
        const msgInput = document.getElementById('contact-message');
        if (msgInput) {
            msgInput.value = `Hey Om, I saw your portfolio and would love to see the ${topic}.`;
        }
        contactSection?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
        window.setTimeout(() => msgInput?.focus?.(), 450);
    }

    function openCaseStudy(id) {
        const data = CASE_STUDIES[id];
        if (!data || !caseModal) return;

        const imgEl = document.getElementById('case-image');
        const thumbsEl = document.getElementById('case-thumbs');
        const eyebrowEl = document.getElementById('case-eyebrow');
        const titleEl = document.getElementById('case-title');
        const goalEl = document.getElementById('case-goal');
        const buildEl = document.getElementById('case-build');
        const highlightsEl = document.getElementById('case-highlights');
        const stackEl = document.getElementById('case-stack');
        const actionsEl = document.getElementById('case-actions');

        if (eyebrowEl) eyebrowEl.textContent = data.eyebrow;
        if (titleEl) titleEl.textContent = data.title;
        if (goalEl) goalEl.textContent = data.goal;
        if (buildEl) buildEl.textContent = data.build;

        if (imgEl && data.images.length) {
            imgEl.src = data.images[0].src;
            imgEl.alt = data.images[0].alt;
        }

        if (thumbsEl) {
            thumbsEl.replaceChildren();
            if (data.images.length > 1) {
                thumbsEl.hidden = false;
                data.images.forEach((photo, idx) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = `case-thumb-btn${idx === 0 ? ' is-active' : ''}`;
                    btn.setAttribute('aria-label', `View photo ${idx + 1}: ${photo.alt}`);
                    const thumbImg = document.createElement('img');
                    thumbImg.src = photo.src;
                    thumbImg.alt = '';
                    btn.appendChild(thumbImg);
                    btn.addEventListener('click', () => {
                        if (imgEl) {
                            imgEl.src = photo.src;
                            imgEl.alt = photo.alt;
                        }
                        thumbsEl.querySelectorAll('.case-thumb-btn').forEach((b) => b.classList.remove('is-active'));
                        btn.classList.add('is-active');
                    });
                    thumbsEl.appendChild(btn);
                });
            } else {
                thumbsEl.hidden = true;
            }
        }

        if (highlightsEl) {
            highlightsEl.replaceChildren();
            data.highlights.forEach((line) => {
                const li = document.createElement('li');
                li.textContent = line;
                highlightsEl.appendChild(li);
            });
        }

        if (stackEl) {
            stackEl.replaceChildren();
            data.stack.forEach((item) => {
                const li = document.createElement('li');
                li.textContent = item;
                stackEl.appendChild(li);
            });
        }

        if (actionsEl) {
            actionsEl.replaceChildren();
            if (data.links) {
                data.links.forEach((link) => {
                    const a = document.createElement('a');
                    a.href = link.href;
                    a.target = '_blank';
                    a.rel = 'noopener noreferrer';
                    a.className = link.style;
                    a.textContent = link.label;
                    actionsEl.appendChild(a);
                });
            }
            if (data.requestTopic) {
                const reqBtn = document.createElement('button');
                reqBtn.type = 'button';
                reqBtn.className = 'paper-btn btn-orange btn-small';
                reqBtn.textContent = 'Request schematics / code →';
                reqBtn.addEventListener('click', () => prefillContact(data.requestTopic));
                actionsEl.appendChild(reqBtn);

                const ghLink = document.createElement('a');
                ghLink.href = 'https://github.com/omcodes16';
                ghLink.target = '_blank';
                ghLink.rel = 'noopener noreferrer';
                ghLink.className = 'text-link';
                ghLink.textContent = 'GitHub profile ↗';
                actionsEl.appendChild(ghLink);
            }
        }

        openModal(caseModal);
    }

    document.querySelectorAll('[data-case]').forEach((trigger) => {
        trigger.addEventListener('click', () => {
            const id = trigger.getAttribute('data-case');
            if (id) openCaseStudy(id);
        });
    });

    /* Lightbox triggers for Win photos & Anthropic Certificates */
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
       Real Email Copy + mailto Contact Form (with Copy Message fallback)
       ---------------------------------------------------------------------- */
    const CONTACT_EMAIL = 'omgiri68649@gmail.com';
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
        const mailtoUrl = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

        window.location.href = mailtoUrl;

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
})();