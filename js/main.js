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

const constructionNotice = document.querySelector("#constructionNotice");
const constructionClose = document.querySelector("#constructionClose");
if (constructionNotice instanceof HTMLDialogElement) {
    constructionNotice.showModal();
    constructionClose?.addEventListener("click", () => constructionNotice.close());
}

const pageLoader = document.querySelector("#pageLoader");
if (pageLoader) {
    const loaderStartedAt = performance.now();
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

    pageLoader.hidden = false;
    document.documentElement.classList.add("is-loading");
    loaderTimeout = window.setTimeout(dismissPageLoader, 4000);
    window.addEventListener("load", () => {
        const minimumDisplayTime = 600;
        const elapsed = performance.now() - loaderStartedAt;
        window.setTimeout(dismissPageLoader, Math.max(0, minimumDisplayTime - elapsed));
    }, { once: true });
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

if (canAnimate && "IntersectionObserver" in window) {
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
}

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
