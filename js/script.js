(() => {
    'use strict';

    /**
     * Progressive enhancement for scroll reveal ([data-reveal]).
     * Adds `html.js-ready` only when reduced motion is not requested and
     * IntersectionObserver is supported so content is never stuck invisible.
     */
    const initScrollReveal = () => {
        const revealTargets = Array.from(document.querySelectorAll('[data-reveal]'));
        const motionAllowedQuery = window.matchMedia('(prefers-reduced-motion: no-preference)');
        const canAnimate = 'IntersectionObserver' in window && motionAllowedQuery.matches;

        if (!canAnimate) {
            for (const target of revealTargets) {
                target.classList.add('is-visible');
            }
            return;
        }

        const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        const pendingTargets = [];

        // Mark elements already above or within the initial viewport before enabling reveal styles
        for (const target of revealTargets) {
            const rect = target.getBoundingClientRect();
            if (rect.top < viewportHeight) {
                target.classList.add('is-visible');
            } else {
                pendingTargets.push(target);
            }
        }

        document.documentElement.classList.add('js-ready');

        let revealObserver = null;

        if (pendingTargets.length > 0) {
            revealObserver = new IntersectionObserver(
                (entries, observer) => {
                    for (const entry of entries) {
                        if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
                            entry.target.classList.add('is-visible');
                            observer.unobserve(entry.target);
                        }
                    }
                },
                { threshold: 0.01, rootMargin: '0px 0px -24px 0px' }
            );

            for (const target of pendingTargets) {
                revealObserver.observe(target);
            }
        }

        // If user switches to reduced motion while viewing the page, reveal everything immediately
        motionAllowedQuery.addEventListener('change', (event) => {
            if (!event.matches) {
                document.documentElement.classList.remove('js-ready');
                if (revealObserver) {
                    revealObserver.disconnect();
                    revealObserver = null;
                }
                for (const target of revealTargets) {
                    target.classList.add('is-visible');
                }
            }
        });
    };

    /**
     * Accessible mobile navigation drawer (< 840px) synced across all pages.
     */
    const initMobileNav = () => {
        const menuBtn = document.querySelector('.btn-menu');
        const nav = document.querySelector('.main-nav');
        const navScrim = document.querySelector('.nav-scrim');

        if (!menuBtn || !nav) return;

        const mobileQuery = window.matchMedia('(max-width: 839px)');
        let isOpen = false;

        const syncMenuState = () => {
            const isMobile = mobileQuery.matches;
            const expanded = isMobile && isOpen;

            nav.classList.toggle('open-menu', expanded);
            document.body.classList.toggle('is-nav-open', expanded);
            menuBtn.setAttribute('aria-expanded', String(expanded));
            menuBtn.setAttribute('aria-label', expanded ? 'メニューを閉じる' : 'メニューを開く');

            if (navScrim) {
                navScrim.hidden = !expanded;
            }

            nav.inert = isMobile && !expanded;
        };

        const setMenuOpen = (nextOpen, { restoreFocus = false } = {}) => {
            const targetState = mobileQuery.matches ? Boolean(nextOpen) : false;
            if (isOpen === targetState) {
                syncMenuState();
                return;
            }

            isOpen = targetState;
            syncMenuState();

            if (!isOpen && restoreFocus) {
                menuBtn.focus();
            }
        };

        menuBtn.addEventListener('click', () => {
            setMenuOpen(!isOpen);
        });

        if (navScrim) {
            navScrim.addEventListener('click', () => {
                setMenuOpen(false);
            });
        }

        nav.addEventListener('click', (event) => {
            if (isOpen && event.target instanceof Element && event.target.closest('a')) {
                setMenuOpen(false);
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && isOpen) {
                setMenuOpen(false, { restoreFocus: true });
            }
        });

        document.addEventListener('click', (event) => {
            if (!isOpen) return;
            const target = event.target;
            if (target instanceof Node && !menuBtn.contains(target) && !nav.contains(target)) {
                setMenuOpen(false);
            }
        });

        mobileQuery.addEventListener('change', (event) => {
            if (!event.matches) {
                isOpen = false;
            }
            syncMenuState();
        });

        syncMenuState();
    };

    /**
     * Sticky header scrolled state toggled past 24px via rAF-throttled passive scroll listener.
     */
    const initHeaderScrollState = () => {
        const header = document.querySelector('.page-header');
        if (!header) return;

        const scrollThreshold = 24;
        let ticking = false;

        const updateHeaderState = () => {
            header.classList.toggle('is-scrolled', window.scrollY > scrollThreshold);
            ticking = false;
        };

        const onScroll = () => {
            if (ticking) return;
            ticking = true;
            window.requestAnimationFrame(updateHeaderState);
        };

        updateHeaderState();
        window.addEventListener('scroll', onScroll, { passive: true });
    };

    /**
     * Hydrate intro video frames with privacy-enhanced YouTube embeds when a valid ID is set.
     */
    const initYouTubeEmbeds = () => {
        const movieFrames = document.querySelectorAll('.movie-frame[data-youtube-id]');

        for (const movieFrame of movieFrames) {
            const youtubeId = (movieFrame.dataset.youtubeId || '').trim();
            if (!/^[\w-]{11}$/.test(youtubeId)) continue;

            const frame = document.createElement('iframe');
            frame.src = `https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`;
            frame.title = (movieFrame.dataset.youtubeTitle || '').trim() || '朔之玖溟 チャンネル紹介動画';
            frame.loading = 'lazy';
            frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
            frame.referrerPolicy = 'strict-origin-when-cross-origin';
            frame.allowFullscreen = true;
            movieFrame.replaceChildren(frame);
        }
    };

    initScrollReveal();
    initMobileNav();
    initHeaderScrollState();
    initYouTubeEmbeds();
})();
