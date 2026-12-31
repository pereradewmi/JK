const menuButton = document.querySelector("#menuBtn");
const navigation = document.querySelector("#navMenu");
const header = document.querySelector(".header");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

document.addEventListener("click", event => {
    const target = event.target;
    const link = target instanceof Element
        ? target.closest("[data-ga-event]")
        : null;
    if (!(link instanceof HTMLAnchorElement) || typeof window.gtag !== "function") return;

    window.gtag("event", link.dataset.gaEvent, {
        event_category: "engagement",
        event_label: link.dataset.gaLabel || link.textContent.trim(),
        link_url: link.href
    });
});

const pageLoader = document.querySelector("#pageLoader");
if (pageLoader) {
    const loaderStartedAt = performance.now();
    const loaderCounter = document.querySelector("#loaderCounter");
    const loaderImages = [...document.images].filter(image => image.loading !== "lazy");
    const completedAssets = new Set();
    const pageLoadAsset = {};
    const totalAssets = loaderImages.length + 1;
    const minimumDisplayTime = 350;
    let loaderTimeout;

    const dismissPageLoader = () => {
        if (pageLoader.hidden || pageLoader.classList.contains("is-hiding")) return;

        window.clearTimeout(loaderTimeout);
        pageLoader.setAttribute("aria-hidden", "true");
        pageLoader.classList.add("is-hiding");
        document.documentElement.classList.remove("is-loading");

        window.setTimeout(() => {
            pageLoader.hidden = true;
        }, 450);
    };

    const completeAsset = asset => {
        if (completedAssets.has(asset)) return;

        completedAssets.add(asset);
        const progress = Math.round((completedAssets.size / totalAssets) * 100);
        if (loaderCounter) loaderCounter.textContent = String(progress);
        pageLoader.style.setProperty("--loader-progress", String(progress / 100));

        if (completedAssets.size === totalAssets) {
            const elapsed = performance.now() - loaderStartedAt;
            window.setTimeout(dismissPageLoader, Math.max(0, minimumDisplayTime - elapsed));
        }
    };

    const trackImage = image => {
        if (image.complete) {
            completeAsset(image);
            return;
        }

        image.addEventListener("load", () => completeAsset(image), { once: true });
        image.addEventListener("error", () => completeAsset(image), { once: true });
    };

    pageLoader.hidden = false;
    document.documentElement.classList.add("is-loading");
    pageLoader.style.setProperty("--loader-progress", "0");
    loaderImages.forEach(trackImage);
    if (document.readyState === "complete") {
        completeAsset(pageLoadAsset);
    } else {
        window.addEventListener("load", () => completeAsset(pageLoadAsset), { once: true });
    }
    loaderTimeout = window.setTimeout(dismissPageLoader, 2500);
}

function setMenuOpen(isOpen) {
    if (!menuButton || !navigation) return;

    navigation.classList.toggle("show", isOpen);
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute(
        "aria-label",
        isOpen ? "Close navigation menu" : "Open navigation menu"
    );
    document.body.classList.toggle("menu-open", isOpen);
}

menuButton?.addEventListener("click", () => {
    setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
});

navigation?.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener("click", () => setMenuOpen(false));
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menuButton?.getAttribute("aria-expanded") === "true") {
        setMenuOpen(false);
    }
});

const updateHeader = () => {
    header?.classList.toggle("is-scrolled", window.scrollY > 24);
};

updateHeader();
window.addEventListener("scroll", updateHeader, { passive: true });

const navigationLinks = [...document.querySelectorAll(".nav-link")];
const navigationSections = navigationLinks
    .map(link => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

if ("IntersectionObserver" in window) {
    const navigationObserver = new IntersectionObserver(
        entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;

                navigationLinks.forEach(link => {
                    const isCurrent = link.hash === `#${entry.target.id}`;
                    link.classList.toggle("active", isCurrent);
                    if (isCurrent) {
                        link.setAttribute("aria-current", "location");
                    } else {
                        link.removeAttribute("aria-current");
                    }
                });
            });
        },
        { rootMargin: "-30% 0px -60% 0px" }
    );

    navigationSections.forEach(section => navigationObserver.observe(section));
}

const revealElements = document.querySelectorAll(".reveal");
const canAnimate = !reduceMotion.matches;

const initSmoothScroll = () => {
    if (!canAnimate || typeof window.Lenis !== "function") return;

    const lenis = new window.Lenis({
        duration: 1.05,
        smoothWheel: true,
        syncTouch: false,
        anchors: true
    });
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;

    if (gsap) {
        if (ScrollTrigger) {
            lenis.on("scroll", ScrollTrigger.update);
        }
        gsap.ticker.add(time => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
        return;
    }

    const raf = time => {
        lenis.raf(time);
        window.requestAnimationFrame(raf);
    };
    window.requestAnimationFrame(raf);
};

const initScrollAnimations = () => {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;

    if (!canAnimate || !gsap || !ScrollTrigger) {
        if (!canAnimate || !("IntersectionObserver" in window)) return;

        document.documentElement.classList.add("reveal-ready");
        const revealObserver = new IntersectionObserver(
            entries => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;

                    entry.target.classList.add("is-visible");
                    revealObserver.unobserve(entry.target);
                });
            },
            { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
        );

        revealElements.forEach(element => revealObserver.observe(element));
        return;
    }

    gsap.registerPlugin(ScrollTrigger);
    document.documentElement.classList.add("reveal-ready");

    const titleChars = [];
    document.querySelectorAll("[data-letter-reveal]").forEach(line => {
        const textNode = [...line.childNodes].find(
            node => node.nodeType === Node.TEXT_NODE && node.textContent.trim()
        );
        if (!textNode) return;

        const fragment = document.createDocumentFragment();
        [...textNode.textContent.trim()].forEach(letter => {
            const character = document.createElement("span");
            character.className = "hero-title-char";
            character.setAttribute("aria-hidden", "true");
            character.textContent = letter;
            fragment.append(character);
            titleChars.push(character);
        });
        line.replaceChild(fragment, textNode);
    });
    if (titleChars.length) {
        gsap.fromTo(
            titleChars,
            { yPercent: 115, autoAlpha: 0 },
            {
                yPercent: 0,
                autoAlpha: 1,
                duration: 0.85,
                stagger: 0.055,
                delay: 0.12,
                ease: "power4.out",
                clearProps: "transform,opacity,visibility"
            }
        );
    }

    gsap.utils.toArray(".reveal").forEach(element => {
        const motion = element.dataset.revealMotion
            || (element.matches(".section-head") ? "line" : "editorial");
        const from = motion === "image"
            ? { autoAlpha: 0, scale: 0.92, clipPath: "inset(10% 8% 0% 8%)" }
            : motion === "line"
                ? { autoAlpha: 0, x: -28 }
                : { autoAlpha: 0, y: 28 };
        const to = motion === "image"
            ? { autoAlpha: 1, scale: 1, clipPath: "inset(0% 0% 0% 0%)" }
            : { autoAlpha: 1, x: 0, y: 0 };

        gsap.fromTo(
            element,
            from,
            {
                ...to,
                duration: 0.8,
                ease: "power3.out",
                clearProps: "transform,opacity,visibility,clipPath",
                onComplete: () => element.classList.add("is-visible"),
                scrollTrigger: {
                    trigger: element,
                    start: "top 86%",
                    toggleActions: "play none none reverse"
                }
            }
        );
    });

    const motionQueries = gsap.matchMedia();
    motionQueries.add("(max-width: 1023px), (max-height: 599px)", () => {
        gsap.utils.toArray(".story-state").forEach(state => {
            gsap.fromTo(
                state,
                { y: 24, opacity: 0 },
                {
                    y: 0,
                    opacity: 1,
                    duration: 0.65,
                    ease: "power3.out",
                    scrollTrigger: {
                        trigger: state,
                        start: "top 86%",
                        toggleActions: "play none none reverse"
                    }
                }
            );
        });
    });

    motionQueries.add("(min-width: 1024px) and (min-height: 600px)", () => {
        const cleanupTasks = [];
        const hero = document.querySelector(".hero");
        const heroImage = document.querySelector(".hero-image-wrap");
        const heroContent = document.querySelector(".hero-content");
        const heroPhoto = document.querySelector(".hero-image");
        const heroLighting = document.querySelector(".hero-lighting");

        if (heroImage) {
            gsap.fromTo(
                heroImage,
                { clipPath: "inset(0% 0% 100% 0%)" },
                {
                    clipPath: "inset(0% 0% 0% 0%)",
                    duration: 1.35,
                    delay: 0.1,
                    ease: "power3.inOut",
                    clearProps: "clipPath"
                }
            );
        }

        gsap.to(".hero-image-wrap", {
            yPercent: 7,
            ease: "none",
            scrollTrigger: {
                trigger: "#home",
                start: "top top",
                end: "bottom top",
                scrub: 0.65
            }
        });

        gsap.fromTo(
            ".release-artwork",
            { clipPath: "inset(8% 8% 8% 8%)" },
            {
                clipPath: "inset(0% 0% 0% 0%)",
                ease: "none",
                scrollTrigger: {
                    trigger: ".release",
                    start: "top 85%",
                    end: "center 45%",
                    scrub: 0.7
                }
            }
        );

        gsap.utils.toArray(".event-poster-art").forEach(poster => {
            gsap.fromTo(
                poster.querySelector("img"),
                { objectPosition: "50% 25%" },
                {
                    objectPosition: "50% 40%",
                    ease: "none",
                    scrollTrigger: {
                        trigger: poster,
                        start: "top bottom",
                        end: "bottom top",
                        scrub: 0.8
                    }
                }
            );
        });

        const story = document.querySelector(".story");
        if (story) {
            const voiceState = story.querySelector(".story-state-voice");
            const winnerState = story.querySelector(".story-state-winner");
            const voiceCard = story.querySelector(".story-card-voice");
            const winnerCard = story.querySelector(".story-card-winner");
            const voiceEntrance = voiceCard?.querySelector(".story-card-entrance");
            const winnerEntrance = winnerCard?.querySelector(".story-card-entrance");
            const voiceArt = voiceCard?.querySelector(".story-card-art");
            const winnerArt = winnerCard?.querySelector(".story-card-art");
            const spotlight = story.querySelector(".story-spotlight");
            const ring = story.querySelector(".story-stage-ring");
            const underlayVoice = story.querySelector(".story-underlay-voice");
            const underlayWinner = story.querySelector(".story-underlay-winner");
            const watermarkVoice = story.querySelector(".story-watermark-voice");
            const watermarkWinner = story.querySelector(".story-watermark-winner");
            const voiceLines = voiceState
                ? gsap.utils.toArray(".story-title-line", voiceState)
                : [];
            const winnerLines = winnerState
                ? gsap.utils.toArray(".story-title-line", winnerState)
                : [];
            const voiceAccent = voiceState?.querySelector(".story-title-accent");
            const winnerAccent = winnerState?.querySelector(".story-title-accent");
            const voiceLead = voiceState?.querySelector(".story-lead");
            const winnerLead = winnerState?.querySelector(".story-lead");
            const voiceCta = voiceState?.querySelector(".story-cta");
            const winnerCta = winnerState?.querySelector(".story-cta");
            const progress = story.querySelector(".story-progress");
            const progressFills = story.querySelectorAll(".story-progress-fill");
            const lightSweep = winnerCard?.querySelector(".story-light-sweep");
            const particles = winnerCard
                ? gsap.utils.toArray(".story-particle", winnerCard)
                : [];

            if (
                voiceState && winnerState && voiceCard && winnerCard
                && voiceEntrance && winnerEntrance && voiceArt && winnerArt
                && spotlight && ring && underlayVoice && underlayWinner
                && watermarkVoice && watermarkWinner && voiceLead && winnerLead
                && voiceCta && winnerCta && progress && progressFills.length === 2
                && lightSweep && particles.length
            ) {
                story.classList.add("story-is-animated");

                let activeWinner;
                const setActiveStory = isWinner => {
                    if (activeWinner === isWinner) return;
                    activeWinner = isWinner;
                    voiceState.inert = isWinner;
                    winnerState.inert = !isWinner;
                    voiceState.setAttribute("aria-hidden", String(isWinner));
                    winnerState.setAttribute("aria-hidden", String(!isWinner));
                    voiceState.style.pointerEvents = isWinner ? "none" : "auto";
                    winnerState.style.pointerEvents = isWinner ? "auto" : "none";
                    story.setAttribute("aria-labelledby", isWinner ? "story-title-winner" : "story-title");
                    progress.setAttribute("aria-label", `Story progress: ${isWinner ? 2 : 1} of 2`);
                };
                setActiveStory(false);

                gsap.set(spotlight, { y: -48, opacity: 0 });
                gsap.set(ring, { scale: 0.72, opacity: 0 });
                gsap.set(voiceCard, { opacity: 1 });
                gsap.set(voiceEntrance, { y: 82, rotationY: 60, rotationZ: -3 });
                gsap.set(winnerCard, { x: 54, y: -16, rotationY: -12, rotationZ: 3, scale: 0.88, opacity: 0 });
                gsap.set(winnerEntrance, { rotationY: 0 });
                gsap.set(underlayVoice, { x: -40, opacity: 0 });
                gsap.set(underlayWinner, { x: 34, opacity: 0 });
                gsap.set([watermarkVoice, watermarkWinner], { opacity: 0 });
                gsap.set(voiceLines, { yPercent: 110, opacity: 0 });
                gsap.set(winnerLines, { yPercent: 110, opacity: 0 });
                gsap.set([voiceAccent, winnerAccent], { yPercent: 110, opacity: 0 });
                gsap.set([voiceLead, winnerLead, voiceCta, winnerCta, progress], { y: 18, opacity: 0 });
                gsap.set(progressFills[0], { scaleX: 1, transformOrigin: "left center" });
                gsap.set(progressFills[1], { scaleX: 0, transformOrigin: "left center" });
                gsap.set(lightSweep, { xPercent: -180, opacity: 0 });
                gsap.set(particles, { x: 0, y: 0, scale: 0.3, opacity: 0 });

                const entrance = gsap.timeline({
                    scrollTrigger: {
                        trigger: story,
                        start: "top 78%",
                        once: true
                    }
                });
                entrance
                    .to(spotlight, { y: 0, opacity: 1, duration: 0.48, ease: "power2.out" }, 0)
                    .to(ring, { scale: 1, opacity: 0.82, duration: 0.5, ease: "power2.out" }, 0)
                    .to(watermarkVoice, { xPercent: 0, opacity: 1, duration: 0.45, ease: "power2.out" }, 0.12)
                    .to(voiceEntrance, {
                        y: 0,
                        rotationY: 16,
                        rotationZ: -3,
                        duration: 0.7,
                        ease: "power3.out"
                    }, 0.3)
                    .to(underlayVoice, { x: 0, opacity: 0.76, duration: 0.55, ease: "power3.out" }, 0.6)
                    .to(voiceLines, {
                        yPercent: 0,
                        opacity: 1,
                        duration: 0.45,
                        stagger: 0.12,
                        ease: "power3.out"
                    }, 0.8)
                    .to(voiceAccent, { yPercent: 0, opacity: 1, duration: 0.4, ease: "power3.out" }, 1.08)
                    .to([voiceLead, voiceCta, progress], {
                        y: 0,
                        opacity: 1,
                        duration: 0.4,
                        stagger: 0.08,
                        ease: "power2.out"
                    }, 1.2);

                const stateTransition = gsap.timeline({
                    onReverseComplete: () => {
                        setActiveStory(false);
                        gsap.set(voiceLines, { yPercent: 0, opacity: 1 });
                        gsap.set(voiceAccent, { yPercent: 0, opacity: 1 });
                        gsap.set([voiceLead, voiceCta], { y: 0, opacity: 1 });
                        gsap.set(underlayVoice, { x: 0, opacity: 0.76 });
                        gsap.set(watermarkVoice, { xPercent: 0, opacity: 1 });
                        gsap.set(progressFills[0], { scaleX: 1 });
                        gsap.set(progressFills[1], { scaleX: 0 });
                    },
                    scrollTrigger: {
                        trigger: story,
                        start: "top top",
                        end: "+=115%",
                        pin: story.querySelector(".section-shell"),
                        pinSpacing: true,
                        scrub: 0.7,
                        invalidateOnRefresh: true,
                        onUpdate: self => setActiveStory(self.progress >= 0.52)
                    }
                });
                stateTransition
                    .to(voiceCard, {
                        x: -42,
                        y: 12,
                        rotationY: -34,
                        rotationZ: -8,
                        scale: 0.9,
                        opacity: 0.48,
                        duration: 0.48,
                        ease: "none"
                    }, 0.12)
                    .fromTo(winnerCard, {
                        x: 62,
                        y: -18,
                        rotationY: -14,
                        rotationZ: 3,
                        scale: 0.86,
                        opacity: 0
                    }, {
                        x: 0,
                        y: 0,
                        rotationY: 0,
                        rotationZ: -3,
                        scale: 1,
                        opacity: 1,
                        duration: 0.52,
                        ease: "none"
                    }, 0.16)
                    .fromTo(winnerEntrance, { rotationY: -10 }, { rotationY: 0, duration: 0.52, ease: "none" }, 0.16)
                    .fromTo(underlayVoice, { x: 0, opacity: 0.76 }, {
                        x: -24,
                        opacity: 0,
                        duration: 0.34,
                        ease: "none",
                        immediateRender: false
                    }, 0.18)
                    .fromTo(underlayWinner, { x: 34, opacity: 0 }, { x: 0, opacity: 0.76, duration: 0.34, ease: "none" }, 0.55)
                    .fromTo(voiceLines, { yPercent: 0, opacity: 1 }, {
                        yPercent: -110,
                        opacity: 0,
                        duration: 0.24,
                        stagger: 0.06,
                        ease: "none",
                        immediateRender: false
                    }, 0.18)
                    .fromTo(voiceAccent, { yPercent: 0, opacity: 1 }, {
                        yPercent: -115,
                        opacity: 0,
                        duration: 0.2,
                        ease: "none",
                        immediateRender: false
                    }, 0.16)
                    .fromTo(winnerLines, { yPercent: 110, opacity: 0 }, {
                        yPercent: 0,
                        opacity: 1,
                        duration: 0.3,
                        stagger: 0.1,
                        ease: "none"
                    }, 0.44)
                    .fromTo(winnerAccent, { yPercent: 110, opacity: 0 }, {
                        yPercent: 0,
                        opacity: 1,
                        duration: 0.2,
                        ease: "none"
                    }, 0.68)
                    .fromTo([voiceLead, voiceCta], { y: 0, opacity: 1 }, {
                        y: -12,
                        opacity: 0,
                        duration: 0.18,
                        ease: "none",
                        immediateRender: false
                    }, 0.34)
                    .fromTo([winnerLead, winnerCta], { y: 14, opacity: 0 }, {
                        y: 0,
                        opacity: 1,
                        duration: 0.2,
                        stagger: 0.08,
                        ease: "none"
                    }, 0.54)
                    .fromTo(watermarkVoice, { xPercent: 0, opacity: 1 }, {
                        xPercent: -22,
                        opacity: 0,
                        duration: 0.48,
                        ease: "none",
                        immediateRender: false
                    }, 0.16)
                    .fromTo(watermarkWinner, { xPercent: 28, opacity: 0 }, {
                        xPercent: 0,
                        opacity: 1,
                        duration: 0.48,
                        ease: "none"
                    }, 0.44)
                    .to(progressFills[0], { scaleX: 0, duration: 0.4, ease: "none" }, 0.2)
                    .to(progressFills[1], { scaleX: 1, duration: 0.4, ease: "none" }, 0.56)
                    .fromTo(lightSweep, { xPercent: -180, opacity: 0 }, {
                        xPercent: 180,
                        opacity: 0.85,
                        duration: 0.16,
                        ease: "none"
                    }, 0.72)
                    .to(lightSweep, { opacity: 0, duration: 0.08, ease: "none" }, 0.88)
                    .fromTo(particles, { x: 0, y: 0, scale: 0.3, opacity: 0 }, {
                        x: (index, particle) => Number(particle.dataset.burstX),
                        y: (index, particle) => Number(particle.dataset.burstY),
                        scale: 1,
                        opacity: 1,
                        duration: 0.12,
                        stagger: 0.012,
                        ease: "power2.out"
                    }, 0.73)
                    .to(particles, { opacity: 0, duration: 0.1, ease: "none" }, 0.88);

                const idleMotion = gsap.timeline({
                    paused: true,
                    repeat: -1,
                    yoyo: true,
                    defaults: { ease: "sine.inOut" }
                });
                idleMotion
                    .to([voiceArt, winnerArt], { y: -6, duration: 3.2 }, 0)
                    .to(spotlight, { x: 12, rotation: 1.5, duration: 4 }, 0)
                    .to(ring, { scale: 1.035, opacity: 1, duration: 1.8 }, 0);
                entrance.eventCallback("onComplete", () => idleMotion.play());

                if (window.matchMedia("(pointer: fine)").matches) {
                    story.querySelectorAll(".story-card-art").forEach(cardArt => {
                        const rotateX = gsap.quickTo(cardArt, "rotationX", { duration: 0.35, ease: "power3.out" });
                        const rotateY = gsap.quickTo(cardArt, "rotationY", { duration: 0.35, ease: "power3.out" });
                        const onMove = event => {
                            const bounds = cardArt.getBoundingClientRect();
                            const x = (event.clientX - bounds.left) / bounds.width - 0.5;
                            const y = (event.clientY - bounds.top) / bounds.height - 0.5;
                            rotateX(y * -16);
                            rotateY(x * 16);
                        };
                        const resetTilt = () => {
                            rotateX(0);
                            rotateY(0);
                        };
                        cardArt.addEventListener("pointermove", onMove, { passive: true });
                        cardArt.addEventListener("pointerleave", resetTilt, { passive: true });
                        cleanupTasks.push(() => {
                            cardArt.removeEventListener("pointermove", onMove);
                            cardArt.removeEventListener("pointerleave", resetTilt);
                            resetTilt();
                        });
                    });

                    story.querySelectorAll(".story-cta").forEach(button => {
                        const moveX = gsap.quickTo(button, "x", { duration: 0.25, ease: "power3.out" });
                        const moveY = gsap.quickTo(button, "y", { duration: 0.25, ease: "power3.out" });
                        const onMove = event => {
                            const bounds = button.getBoundingClientRect();
                            moveX(((event.clientX - bounds.left) / bounds.width - 0.5) * 12);
                            moveY(((event.clientY - bounds.top) / bounds.height - 0.5) * 8);
                        };
                        const resetPosition = () => {
                            moveX(0);
                            moveY(0);
                        };
                        button.addEventListener("pointermove", onMove, { passive: true });
                        button.addEventListener("pointerleave", resetPosition, { passive: true });
                        cleanupTasks.push(() => {
                            button.removeEventListener("pointermove", onMove);
                            button.removeEventListener("pointerleave", resetPosition);
                            resetPosition();
                        });
                    });
                }

                cleanupTasks.push(() => {
                    story.classList.remove("story-is-animated");
                    voiceState.inert = false;
                    winnerState.inert = false;
                    voiceState.removeAttribute("aria-hidden");
                    winnerState.removeAttribute("aria-hidden");
                    voiceState.style.pointerEvents = "";
                    winnerState.style.pointerEvents = "";
                    story.setAttribute("aria-labelledby", "story-title");
                    progress.setAttribute("aria-label", "Story progress: 1 of 2");
                });
            }
        }

        let resetHeroPointer;
        if (hero && heroContent && window.matchMedia("(pointer: fine)").matches) {
            const moveX = gsap.quickTo(heroContent, "x", { duration: 0.8, ease: "power3.out" });
            const moveY = gsap.quickTo(heroContent, "y", { duration: 0.8, ease: "power3.out" });
            const movePhotoX = heroPhoto
                ? gsap.quickTo(heroPhoto, "x", { duration: 1, ease: "power3.out" })
                : null;
            const movePhotoY = heroPhoto
                ? gsap.quickTo(heroPhoto, "y", { duration: 1, ease: "power3.out" })
                : null;
            const moveLightingX = heroLighting
                ? gsap.quickTo(heroLighting, "x", { duration: 1.1, ease: "power3.out" })
                : null;
            const onPointerMove = event => {
                const bounds = hero.getBoundingClientRect();
                const x = (event.clientX - bounds.left) / bounds.width - 0.5;
                const y = (event.clientY - bounds.top) / bounds.height - 0.5;
                moveX(x * -12);
                moveY(y * -8);
                movePhotoX?.(x * 14);
                movePhotoY?.(y * 9);
                moveLightingX?.(x * -18);
            };
            resetHeroPointer = () => {
                moveX(0);
                moveY(0);
                movePhotoX?.(0);
                movePhotoY?.(0);
                moveLightingX?.(0);
            };
            hero.addEventListener("pointermove", onPointerMove, { passive: true });
            hero.addEventListener("pointerleave", resetHeroPointer, { passive: true });

            cleanupTasks.push(() => {
                hero.removeEventListener("pointermove", onPointerMove);
                hero.removeEventListener("pointerleave", resetHeroPointer);
                resetHeroPointer();
            });
        }

        return () => cleanupTasks.forEach(cleanup => cleanup());
    });

    window.addEventListener("load", () => ScrollTrigger.refresh(), { once: true });
};

initSmoothScroll();
initScrollAnimations();

const initHeroParticles = () => {
    const hero = document.querySelector(".hero");
    const canvas = document.querySelector(".hero-particles");
    if (!hero || !canvas || !canAnimate || !("IntersectionObserver" in window)) return;

    const loader = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        loader.disconnect();

        import("https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js")
            .then(THREE => {
                const renderer = new THREE.WebGLRenderer({
                    canvas,
                    alpha: true,
                    antialias: false,
                    powerPreference: "low-power"
                });
                const scene = new THREE.Scene();
                const bounds = hero.getBoundingClientRect();
                const aspect = Math.max(1, bounds.width) / Math.max(1, bounds.height);
                const camera = new THREE.OrthographicCamera(-aspect, aspect, 1, -1, 0.1, 10);
                camera.position.z = 5;

                const particleCount = window.matchMedia("(max-width: 760px)").matches ? 18 : 48;
                const positions = new Float32Array(particleCount * 3);
                const speeds = new Float32Array(particleCount);
                for (let index = 0; index < particleCount; index += 1) {
                    positions[index * 3] = (Math.random() * 2 - 1) * aspect;
                    positions[index * 3 + 1] = Math.random() * 2.4 - 1.2;
                    positions[index * 3 + 2] = 0;
                    speeds[index] = 0.25 + Math.random() * 0.55;
                }

                const geometry = new THREE.BufferGeometry();
                geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
                geometry.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));
                const material = new THREE.ShaderMaterial({
                    transparent: true,
                    depthWrite: false,
                    uniforms: { uTime: { value: 0 } },
                    vertexShader: `
                        attribute float aSpeed;
                        uniform float uTime;
                        varying float vOpacity;
                        void main() {
                            vec3 point = position;
                            point.y = mod(point.y + uTime * aSpeed + 1.2, 2.4) - 1.2;
                            vOpacity = 0.3 + 0.45 * abs(sin(uTime * aSpeed + position.x * 5.0));
                            gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
                            gl_PointSize = 2.0 + 1.2 * abs(sin(uTime * aSpeed + position.y * 4.0));
                        }
                    `,
                    fragmentShader: `
                        varying float vOpacity;
                        void main() {
                            float radius = length(gl_PointCoord - vec2(0.5));
                            float alpha = (1.0 - smoothstep(0.08, 0.5, radius)) * vOpacity;
                            gl_FragColor = vec4(0.95, 0.72, 0.62, alpha);
                        }
                    `
                });
                scene.add(new THREE.Points(geometry, material));
                renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));

                const resize = () => {
                    const size = hero.getBoundingClientRect();
                    const nextAspect = Math.max(1, size.width) / Math.max(1, size.height);
                    camera.left = -nextAspect;
                    camera.right = nextAspect;
                    camera.updateProjectionMatrix();
                    renderer.setSize(size.width, size.height, false);
                };
                resize();
                window.addEventListener("resize", resize, { passive: true });

                let frame = 0;
                const render = time => {
                    material.uniforms.uTime.value = time * 0.0002;
                    renderer.render(scene, camera);
                    frame = window.requestAnimationFrame(render);
                };
                const stop = () => {
                    if (!frame) return;
                    window.cancelAnimationFrame(frame);
                    frame = 0;
                };
                const play = () => {
                    if (!frame && !document.hidden) {
                        frame = window.requestAnimationFrame(render);
                    }
                };
                const visibilityObserver = new IntersectionObserver(entries => {
                    if (entries[0].isIntersecting) play();
                    else stop();
                }, { rootMargin: "120px" });
                visibilityObserver.observe(hero);
                document.addEventListener("visibilitychange", () => {
                    if (document.hidden) stop();
                    else play();
                });
            })
            .catch(error => {
                console.error("Hero particles could not be initialized; CSS spotlights remain active.", error);
            });
    }, { rootMargin: "120px" });

    loader.observe(hero);
};

initHeroParticles();

const year = document.querySelector("#currentYear");
if (year) year.textContent = String(new Date().getFullYear());

const initSongCoverflow = slider => {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    const track = slider.querySelector(".media-slider-track");
    const stage = slider.querySelector(".media-slider-stage");
    const slides = [...slider.querySelectorAll(".media-slide")];
    const previous = slider.querySelector("[data-slider-prev]");
    const next = slider.querySelector("[data-slider-next]");
    const counter = slider.querySelector("[data-slider-counter]");
    const autoplayToggle = slider.querySelector("[data-slider-toggle]");
    const headingText = slider.closest(".visuals")?.querySelector(".song-heading-text");

    if (
        !gsap || !ScrollTrigger
        || !(track instanceof HTMLElement)
        || !(stage instanceof HTMLElement)
        || slides.length === 0
    ) return false;

    gsap.registerPlugin(ScrollTrigger);
    slider.classList.add("song-coverflow-ready");

    const buttons = slides.map(slide => slide.querySelector(".visual-item"));
    const titles = slides.map(slide => slide.querySelector(".visual-index"));
    let activeIndex = 0;
    let entrance;
    let dragStart;
    let suppressClickUntil = 0;
    const resetTilts = [];

    const wrapIndex = index => (index + slides.length) % slides.length;
    const getLayout = index => {
        const relative = ((index - activeIndex + slides.length + Math.floor(slides.length / 2)) % slides.length)
            - Math.floor(slides.length / 2);
        const distance = Math.abs(relative);
        const isNarrow = window.matchMedia("(max-width: 760px)").matches;
        const spacing = Math.min(stage.clientWidth * (isNarrow ? 0.34 : 0.235), isNarrow ? 150 : 270);

        return {
            x: relative * spacing,
            xPercent: -50,
            yPercent: -50,
            z: -distance * (isNarrow ? 105 : 165),
            rotationY: -relative * (isNarrow ? 28 : 38),
            scale: distance ? (isNarrow ? 0.78 : 0.82) : 1,
            opacity: distance ? (isNarrow ? 0.36 : 0.48) : 1,
            zIndex: distance ? 10 - distance : 20
        };
    };

    const updateCounter = () => {
        slides.forEach((slide, index) => {
            if (index === activeIndex) {
                slide.setAttribute("aria-current", "true");
            } else {
                slide.removeAttribute("aria-current");
            }
            buttons[index]?.classList.toggle("is-song-active", index === activeIndex);
        });
        if (counter) {
            counter.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
            counter.setAttribute("aria-label", `Song ${activeIndex + 1} of ${slides.length}`);
        }
        if (previous instanceof HTMLButtonElement) previous.disabled = false;
        if (next instanceof HTMLButtonElement) next.disabled = false;
    };

    const applyLayout = (animate, dragOffset = 0) => {
        slides.forEach((slide, index) => {
            const layout = getLayout(index);
            const title = titles[index];
            const duration = animate && canAnimate ? 0.72 : 0;

            slide.style.zIndex = String(layout.zIndex);
            if (duration) {
                gsap.to(slide, {
                    ...layout,
                    x: layout.x + dragOffset,
                    duration,
                    ease: "power3.out",
                    overwrite: "auto"
                });
                gsap.to(title, {
                    y: index === activeIndex ? 0 : 22,
                    opacity: index === activeIndex ? 1 : 0,
                    duration: 0.48,
                    ease: "power3.out",
                    overwrite: "auto"
                });
            } else {
                gsap.set(slide, { ...layout, x: layout.x + dragOffset });
                gsap.set(title, {
                    y: index === activeIndex ? 0 : 22,
                    opacity: index === activeIndex ? 1 : 0
                });
            }
        });
        updateCounter();
    };

    const selectSlide = index => {
        const nextIndex = wrapIndex(index);
        if (nextIndex === activeIndex) {
            applyLayout(true);
            return;
        }

        resetTilts.forEach(resetTilt => resetTilt());
        if (entrance) {
            entrance.scrollTrigger?.kill();
            entrance.kill();
            entrance = undefined;
        }
        activeIndex = nextIndex;
        applyLayout(true);
    };

    slides.forEach((slide, index) => {
        const image = slide.querySelector("img");
        const button = buttons[index];
        if (image) {
            const reflectionUrl = new URL(image.getAttribute("src"), document.baseURI).href;
            slide.style.setProperty("--song-reflection", `url("${reflectionUrl}")`);
            image.draggable = false;
        }
        if (!(button instanceof HTMLElement)) return;

        const tiltX = gsap.quickTo(button, "rotationX", { duration: 0.3, ease: "power3.out" });
        const tiltY = gsap.quickTo(button, "rotationY", { duration: 0.3, ease: "power3.out" });
        const resetTilt = () => {
            tiltX(0);
            tiltY(0);
            button.classList.remove("is-song-hovered");
        };
        resetTilts.push(resetTilt);
        button.addEventListener("click", event => {
            if (performance.now() < suppressClickUntil) {
                event.preventDefault();
                event.stopImmediatePropagation();
                return;
            }
            if (index === activeIndex) return;

            event.preventDefault();
            event.stopImmediatePropagation();
            selectSlide(index);
        });
        button.addEventListener("pointermove", event => {
            if (!canAnimate || index !== activeIndex || event.pointerType !== "mouse") return;

            const bounds = button.getBoundingClientRect();
            const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
            const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
            tiltX((0.5 - y) * 16);
            tiltY((x - 0.5) * 16);
            button.style.setProperty("--song-pointer-x", `${x * 100}%`);
            button.style.setProperty("--song-pointer-y", `${y * 100}%`);
            button.classList.add("is-song-hovered");
        }, { passive: true });
        button.addEventListener("pointerleave", resetTilt, { passive: true });
    });

    previous?.addEventListener("click", () => selectSlide(activeIndex - 1));
    next?.addEventListener("click", () => selectSlide(activeIndex + 1));
    slider.addEventListener("keydown", event => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        selectSlide(activeIndex + (event.key === "ArrowRight" ? 1 : -1));
    });

    const onPointerMove = event => {
        if (!dragStart) return;
        const deltaX = event.clientX - dragStart.x;
        const deltaY = event.clientY - dragStart.y;
        dragStart.deltaX = deltaX;
        if (!dragStart.dragging && Math.abs(deltaX) > 8 && Math.abs(deltaX) > Math.abs(deltaY)) {
            dragStart.dragging = true;
            slider.classList.add("is-song-dragging");
        }
        if (!dragStart.dragging) return;

        event.preventDefault();
        slides.forEach((slide, index) => {
            gsap.set(slide, { x: getLayout(index).x + deltaX });
        });
    };

    const onPointerUp = () => {
        if (!dragStart) return;

        const { deltaX, dragging } = dragStart;
        dragStart = undefined;
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerUp);
        slider.classList.remove("is-song-dragging");

        if (dragging && Math.abs(deltaX) > 36) {
            suppressClickUntil = performance.now() + 350;
            const steps = Math.min(
                slides.length - 1,
                Math.max(1, Math.round(Math.abs(deltaX) / Math.max(150, stage.clientWidth * 0.24)))
            );
            selectSlide(activeIndex + (deltaX < 0 ? steps : -steps));
            window.setTimeout(() => {
                suppressClickUntil = 0;
            }, 360);
        } else {
            applyLayout(true);
        }
    };

    stage.addEventListener("pointerdown", event => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        if (event.target instanceof Element && event.target.closest(".media-slider-control")) return;

        dragStart = { x: event.clientX, y: event.clientY, deltaX: 0, dragging: false };
        window.addEventListener("pointermove", onPointerMove, { passive: false });
        window.addEventListener("pointerup", onPointerUp, { once: true });
        window.addEventListener("pointercancel", onPointerUp, { once: true });
    });

    if (autoplayToggle instanceof HTMLButtonElement) autoplayToggle.hidden = true;

    slides.forEach((slide, index) => {
        gsap.set(slide, {
            x: 0,
            xPercent: -50,
            yPercent: -50,
            z: -index * 5,
            rotationY: 0,
            scale: 0.84,
            opacity: 0.18
        });
        gsap.set(titles[index], { y: 22, opacity: 0 });
    });
    if (headingText && canAnimate) gsap.set(headingText, { yPercent: 110 });

    if (canAnimate && headingText) {
        entrance = gsap.timeline({
            scrollTrigger: {
                trigger: slider,
                start: "top 82%",
                once: true
            }
        });
        entrance.to(headingText, {
            yPercent: 0,
            duration: 0.72,
            ease: "power3.out"
        }, 0);
        slides.forEach((slide, index) => {
            entrance.to(slide, {
                ...getLayout(index),
                duration: 0.82,
                ease: "power3.out"
            }, 0.16 + index * 0.1);
        });
        entrance.to(titles[activeIndex], {
            y: 0,
            opacity: 1,
            duration: 0.5,
            ease: "power3.out"
        }, 0.68);
        updateCounter();
    } else {
        applyLayout(false);
        if (headingText) gsap.set(headingText, { yPercent: 0 });
    }

    window.addEventListener("resize", () => applyLayout(false), { passive: true });
    return true;
};

document.querySelectorAll("[data-slider]").forEach(slider => {
    const track = slider.querySelector(".media-slider-track");
    const slides = [...slider.querySelectorAll(".media-slide")];
    const previous = slider.querySelector("[data-slider-prev]");
    const next = slider.querySelector("[data-slider-next]");
    const counter = slider.querySelector("[data-slider-counter]");
    const autoplayToggle = slider.querySelector("[data-slider-toggle]");

    if (!(track instanceof HTMLElement) || slides.length === 0) return;

    const itemName = slider.dataset.slider || "slide";
    if (itemName === "song" && initSongCoverflow(slider)) return;
    const autoplayDelay = 5000;
    let currentIndex = 0;
    let requestedIndex = 0;
    let isProgrammaticScroll = false;
    let isAutoplayPaused = false;
    let autoSlideTimer;
    let scrollSettleTimer;

    const getVisibleCount = () => {
        const slideWidth = slides[0].getBoundingClientRect().width;
        if (!slideWidth) return 1;

        const gap = slides.length > 1
            ? slides[1].offsetLeft - slides[0].offsetLeft - slideWidth
            : 0;
        return Math.max(
            1,
            Math.min(
                slides.length,
                Math.round((track.clientWidth + gap) / (slideWidth + gap))
            )
        );
    };

    const getMaxIndex = () => Math.max(0, slides.length - getVisibleCount());
    const canAutoSlide = () => canAnimate && getMaxIndex() > 0;

    const updateControls = index => {
        currentIndex = Math.max(0, Math.min(getMaxIndex(), index));
        const visibleEnd = Math.min(slides.length, currentIndex + getVisibleCount());
        if (counter) {
            counter.textContent = `${String(currentIndex + 1).padStart(2, "0")}–${String(visibleEnd).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
            counter.setAttribute(
                "aria-label",
                `${itemName} ${currentIndex + 1} to ${visibleEnd} of ${slides.length}`
            );
        }

        if (previous instanceof HTMLButtonElement) {
            previous.disabled = currentIndex === 0;
        }
        if (next instanceof HTMLButtonElement) {
            next.disabled = currentIndex === getMaxIndex();
        }
    };

    const updateAutoplayControl = () => {
        if (autoplayToggle instanceof HTMLButtonElement) {
            autoplayToggle.hidden = !canAutoSlide();
            autoplayToggle.setAttribute("aria-pressed", String(isAutoplayPaused));
            autoplayToggle.setAttribute(
                "aria-label",
                `${isAutoplayPaused ? "Resume" : "Pause"} automatic ${itemName} sliding`
            );
            const icon = autoplayToggle.querySelector("span");
            if (icon) icon.textContent = isAutoplayPaused ? "▶" : "Ⅱ";
        }
        if (counter) {
            counter.setAttribute(
                "aria-live",
                isAutoplayPaused || slider.contains(document.activeElement) ? "polite" : "off"
            );
        }
    };

    const scheduleAutoSlide = () => {
        window.clearTimeout(autoSlideTimer);
        updateAutoplayControl();
        const toggleHasFocus = autoplayToggle instanceof HTMLElement
            && autoplayToggle.contains(document.activeElement);
        if (
            !canAutoSlide()
            || isAutoplayPaused
            || document.hidden
            || slider.matches(":hover")
            || (slider.contains(document.activeElement) && !toggleHasFocus)
        ) return;

        autoSlideTimer = window.setTimeout(() => {
            const nextIndex = requestedIndex >= getMaxIndex() ? 0 : requestedIndex + 1;
            goToSlide(nextIndex);
            scheduleAutoSlide();
        }, autoplayDelay);
    };

    const getCurrentIndex = () => {
        if (!track.clientWidth) return currentIndex;

        let closestIndex = 0;
        let closestDistance = Infinity;
        slides.forEach((slide, index) => {
            const distance = Math.abs(slide.offsetLeft - track.scrollLeft);
            if (distance < closestDistance) {
                closestIndex = index;
                closestDistance = distance;
            }
        });
        return Math.min(getMaxIndex(), closestIndex);
    };

    const settleScroll = () => {
        window.clearTimeout(scrollSettleTimer);
        isProgrammaticScroll = false;
        requestedIndex = getCurrentIndex();
        updateControls(requestedIndex);
    };

    const goToSlide = (index, behavior = canAnimate ? "smooth" : "auto") => {
        requestedIndex = Math.max(0, Math.min(getMaxIndex(), index));
        const slide = slides[requestedIndex];
        updateControls(requestedIndex);
        isProgrammaticScroll = behavior === "smooth";
        track.scrollTo({
            left: slide.offsetLeft,
            behavior
        });
        if (!isProgrammaticScroll) {
            window.requestAnimationFrame(settleScroll);
        }
    };

    const handleScroll = () => {
        if (!isProgrammaticScroll) {
            requestedIndex = getCurrentIndex();
            updateControls(requestedIndex);
            return;
        }

        window.clearTimeout(scrollSettleTimer);
        scrollSettleTimer = window.setTimeout(settleScroll, 150);
    };

    previous?.addEventListener("click", () => goToSlide(requestedIndex - 1));
    next?.addEventListener("click", () => goToSlide(requestedIndex + 1));
    autoplayToggle?.addEventListener("click", () => {
        isAutoplayPaused = !isAutoplayPaused;
        scheduleAutoSlide();
    });
    track.addEventListener("scroll", handleScroll, { passive: true });
    track.addEventListener("scrollend", settleScroll);
    slider.addEventListener("mouseenter", scheduleAutoSlide);
    slider.addEventListener("mouseleave", scheduleAutoSlide);
    slider.addEventListener("focusin", scheduleAutoSlide);
    slider.addEventListener("focusout", () => {
        window.requestAnimationFrame(scheduleAutoSlide);
    });
    document.addEventListener("visibilitychange", scheduleAutoSlide);
    window.addEventListener("resize", () => {
        goToSlide(requestedIndex, "auto");
        scheduleAutoSlide();
    }, { passive: true });

    updateControls(0);
    scheduleAutoSlide();
});

const lightbox = document.querySelector("#lightbox");
const lightboxImage = document.querySelector("#lightboxImage");
const lightboxCaption = document.querySelector("#lightboxCaption");
let lastFocusedElement;

document.querySelectorAll("[data-lightbox]").forEach(item => {
    item.addEventListener("click", () => {
        const image = item.querySelector("img");
        if (!image || !lightbox || !lightboxImage || !lightboxCaption) return;

        lastFocusedElement = item;
        lightboxImage.src = image.currentSrc || image.src;
        lightboxImage.alt = image.alt;
        lightboxCaption.textContent = item.dataset.caption || image.alt;
        lightbox.showModal();
    });
});

document.querySelector(".lightbox-close")?.addEventListener("click", () => {
    lightbox?.close();
});

lightbox?.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        event.preventDefault();
        lightbox.close();
    }
});

lightbox?.addEventListener("click", event => {
    if (event.target === lightbox) lightbox.close();
});

lightbox?.addEventListener("close", () => {
    if (lightboxImage) lightboxImage.removeAttribute("src");
    lastFocusedElement?.focus();
});

const cursor = document.querySelector(".custom-cursor");
const finePointer = window.matchMedia("(pointer: fine)");

if (cursor && finePointer.matches && canAnimate) {
    document.body.classList.add("cursor-active");
    let pointerX = -100;
    let pointerY = -100;
    let cursorX = pointerX;
    let cursorY = pointerY;
    let frameRequested = false;

    const drawCursor = () => {
        cursorX += (pointerX - cursorX) * 0.18;
        cursorY += (pointerY - cursorY) * 0.18;
        cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0)`;
        frameRequested = false;

        if (Math.abs(pointerX - cursorX) > 0.5 || Math.abs(pointerY - cursorY) > 0.5) {
            frameRequested = true;
            requestAnimationFrame(drawCursor);
        }
    };

    window.addEventListener("pointermove", event => {
        pointerX = event.clientX;
        pointerY = event.clientY;

        if (!frameRequested) {
            frameRequested = true;
            requestAnimationFrame(drawCursor);
        }
    }, { passive: true });

    document.querySelectorAll("a, button").forEach(element => {
        element.addEventListener("pointerenter", () => cursor.classList.add("is-hovering"));
        element.addEventListener("pointerleave", () => cursor.classList.remove("is-hovering"));
    });
}
