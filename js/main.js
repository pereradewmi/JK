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
    motionQueries.add("(min-width: 1024px) and (min-height: 600px)", () => {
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
            const sceneOne = story.querySelector(".story-copy-scene:first-child");
            const sceneTwo = story.querySelector(".story-copy-scene:last-child");
            const imageOne = story.querySelector(".story-image-primary");
            const imageTwo = story.querySelector(".story-image-secondary");
            const captionOne = story.querySelector(".story-image-caption-primary");
            const captionTwo = story.querySelector(".story-image-caption-secondary");

            if (sceneOne && sceneTwo && imageOne && imageTwo) {
                gsap.set(sceneTwo, { position: "absolute", inset: 0, autoAlpha: 0, y: 36 });
            }

            const storyTimeline = gsap.timeline({
                scrollTrigger: {
                    trigger: story,
                    start: "top top",
                    end: "+=115%",
                    pin: story.querySelector(".section-shell"),
                    pinSpacing: true,
                    scrub: 0.7,
                    invalidateOnRefresh: true
                }
            });

            if (imageOne && imageTwo && sceneOne && sceneTwo) {
                storyTimeline
                    .fromTo(
                        imageOne,
                        { scale: 1.18, yPercent: 5 },
                        { scale: 1.04, yPercent: -3, duration: 0.48, ease: "none" },
                        0
                    )
                    .to(imageOne, { autoAlpha: 0, scale: 1.08, duration: 0.3, ease: "power1.in" }, 0.54)
                    .fromTo(
                        imageTwo,
                        { autoAlpha: 0, scale: 1.12, clipPath: "inset(0% 0% 100% 0%)" },
                        { autoAlpha: 1, scale: 1, clipPath: "inset(0% 0% 0% 0%)", duration: 0.42, ease: "none" },
                        0.51
                    )
                    .to(sceneOne, { autoAlpha: 0, y: -28, duration: 0.22, ease: "power2.in" }, 0.49)
                    .fromTo(
                        sceneTwo,
                        { autoAlpha: 0, y: 36 },
                        { autoAlpha: 1, y: 0, duration: 0.25, ease: "power2.out" },
                        0.58
                    );

                if (captionOne && captionTwo) {
                    storyTimeline
                        .to(captionOne, { autoAlpha: 0, duration: 0.12 }, 0.49)
                        .fromTo(captionTwo, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.16 }, 0.67);
                }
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

            return () => {
                hero.removeEventListener("pointermove", onPointerMove);
                hero.removeEventListener("pointerleave", resetHeroPointer);
                resetHeroPointer();
            };
        }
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

document.querySelectorAll("[data-slider]").forEach(slider => {
    const track = slider.querySelector(".media-slider-track");
    const slides = [...slider.querySelectorAll(".media-slide")];
    const previous = slider.querySelector("[data-slider-prev]");
    const next = slider.querySelector("[data-slider-next]");
    const counter = slider.querySelector("[data-slider-counter]");
    const autoplayToggle = slider.querySelector("[data-slider-toggle]");

    if (!(track instanceof HTMLElement) || slides.length === 0) return;

    const itemName = slider.dataset.slider || "slide";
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
