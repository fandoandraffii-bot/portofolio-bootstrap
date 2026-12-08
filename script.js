window.__fandoScriptReady = true;
if (window.__fandoBootTimer) {
  clearInterval(window.__fandoBootTimer);
}

// 0. Preloader Prioritas Utama (0% -> 100% Anti-Macet)
const preloader = document.getElementById("preloader");
const loaderPercent = document.getElementById("loaderPercent");
const loaderBarFill = document.getElementById("loaderBarFill");
let currentProgress = Number(loaderPercent?.textContent || 0) || 0;
let preloaderFinished = false;

function finishPreloader() {
  if (preloaderFinished) return;
  preloaderFinished = true;
  if (loaderPercent) loaderPercent.textContent = "100";
  if (loaderBarFill) loaderBarFill.style.width = "100%";

  setTimeout(() => {
    if (preloader) preloader.classList.add("is-done");
    document.body.classList.remove("is-loading");
    try {
      mountSpotifyPlayer(false);
    } catch (_) {}
    try {
      initMotionCards();
    } catch (_) {}
    try {
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    } catch (_) {}
  }, 220);
}

const progressTimer = setInterval(() => {
  const step = currentProgress < 75 ? Math.floor(Math.random() * 10) + 5 : Math.floor(Math.random() * 6) + 3;
  currentProgress = Math.min(96, currentProgress + step);
  if (loaderPercent) loaderPercent.textContent = String(currentProgress);
  if (loaderBarFill) loaderBarFill.style.width = `${currentProgress}%`;
}, 55);

if (document.readyState === "complete") {
  clearInterval(progressTimer);
  setTimeout(finishPreloader, 260);
} else {
  window.addEventListener("load", () => {
    clearInterval(progressTimer);
    setTimeout(finishPreloader, 260);
  });
}

setTimeout(() => {
  clearInterval(progressTimer);
  finishPreloader();
}, 1600);

// 1. Efek Suara Sentuhan (SFX) Tactile Pop + Otomatis Senyap Saat Musik Aktif
let sfxEnabled = true;
let isMusicPlaying = false;
let sfxCtx = null;

const sfxToggleBtn = document.getElementById("sfxToggleBtn");
const sfxIcon = document.getElementById("sfxIcon");

function syncVolumeButtonUI() {
  const effectiveSoundOn = sfxEnabled && !isMusicPlaying;
  if (sfxToggleBtn) {
    sfxToggleBtn.classList.toggle("is-active", effectiveSoundOn);
    sfxToggleBtn.classList.toggle("is-muted", !effectiveSoundOn);
    if (isMusicPlaying) {
      sfxToggleBtn.title = "Musik sedang diputar (suara sentuhan nonaktif)";
    } else {
      sfxToggleBtn.title = sfxEnabled ? "Matikan Suara Sentuhan" : "Aktifkan Suara Sentuhan";
    }
  }
  if (sfxIcon) {
    sfxIcon.className = effectiveSoundOn ? "bi bi-volume-up-fill" : "bi bi-volume-mute-fill";
  }
}

function playClickSfx(baseFreq = 1150, duration = 0.055) {
  if (!sfxEnabled || isMusicPlaying) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!sfxCtx) sfxCtx = new AudioContextClass();
    if (sfxCtx.state === "suspended") sfxCtx.resume();

    const now = sfxCtx.currentTime;
    const osc = sfxCtx.createOscillator();
    const oscGain = sfxCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(baseFreq * 1.35, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(260, baseFreq * 0.34), now + duration);

    oscGain.gain.setValueAtTime(0.24, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(oscGain);
    oscGain.connect(sfxCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch (_) {}
}

if (sfxToggleBtn) {
  sfxToggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    sfxEnabled = !sfxEnabled;
    syncVolumeButtonUI();
    if (sfxEnabled && !isMusicPlaying) {
      playClickSfx(1320, 0.06);
    }
  });
}

document.addEventListener("click", (e) => {
  if (e.target.closest("a, button, .alfari-project-card, .cert-preview-card, .hobby-glass-card, .tech-tile-card")) {
    playClickSfx(1150, 0.055);
  }
});

// Mobile Liquid Glass Drawer Toggle
const mobileMenuBtn = document.getElementById("mobileMenuBtn");
const mobileMenuIcon = document.getElementById("mobileMenuIcon");
const mobileGlassDrawer = document.getElementById("mobileGlassDrawer");
const navMobileBrand = document.getElementById("navMobileBrand");

function setMobileDrawer(open) {
  if (!mobileGlassDrawer || !mobileMenuBtn || !mobileMenuIcon) return;
  mobileGlassDrawer.classList.toggle("is-open", open);
  mobileMenuBtn.setAttribute("aria-expanded", String(open));
  mobileMenuIcon.className = open ? "bi bi-x-lg" : "bi bi-list";
  if (navMobileBrand) {
    navMobileBrand.textContent = "fando.dev";
  }
}

if (mobileMenuBtn) {
  mobileMenuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = !mobileGlassDrawer.classList.contains("is-open");
    setMobileDrawer(isOpen);
  });
}

document.addEventListener("click", (e) => {
  if (mobileGlassDrawer && mobileGlassDrawer.classList.contains("is-open")) {
    if (!e.target.closest("#mobileGlassDrawer, #mobileMenuBtn")) {
      setMobileDrawer(false);
    }
  }
});

// 2. Multi-Playlist Spotify Player
const spotifyEmbedHost = document.getElementById("spotifyEmbedHost");
const retriggerMusicBtn = document.getElementById("retriggerMusicBtn");
const musicStatusLabel = document.getElementById("musicStatusLabel");
const spotifyExternalLink = document.getElementById("spotifyExternalLink");
const playlistButtons = document.querySelectorAll(".playlist-btn");

let currentMedia = {
  type: "album",
  id: "2bw00gRKNKbTFOqCkohbSh",
  label: "Album Pilihan #1",
  url: "https://open.spotify.com/album/2bw00gRKNKbTFOqCkohbSh?si=JjX7lcClQHaYu9GVZIedug"
};

function setMusicPlayingState(playing) {
  isMusicPlaying = Boolean(playing);
  syncVolumeButtonUI();
}

function mountSpotifyPlayer(autoplayMode = false) {
  if (!spotifyEmbedHost) return;
  const src = `https://open.spotify.com/embed/${currentMedia.type}/${currentMedia.id}?utm_source=generator&theme=0`;
  spotifyEmbedHost.innerHTML = `
    <iframe
      id="spotifyFrame"
      style="border-radius:12px;display:block;"
      src="${src}"
      width="100%"
      height="352"
      frameborder="0"
      allowfullscreen=""
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      loading="eager">
    </iframe>
  `;
  if (spotifyExternalLink && currentMedia.url) {
    spotifyExternalLink.href = currentMedia.url;
  }
  if (musicStatusLabel) {
    musicStatusLabel.textContent = `Player aktif: ${currentMedia.label}`;
  }
  setMusicPlayingState(autoplayMode);
}

window.addEventListener("message", (event) => {
  if (typeof event.origin === "string" && event.origin.includes("spotify.com")) {
    const data = event.data;
    if (data && typeof data === "object") {
      if (data.type === "playback_update" && data.payload && typeof data.payload.isPaused === "boolean") {
        setMusicPlayingState(!data.payload.isPaused);
      } else if (data.event === "play" || data.action === "play") {
        setMusicPlayingState(true);
      } else if (data.event === "pause" || data.action === "pause") {
        setMusicPlayingState(false);
      }
    }
  }
});

if (spotifyEmbedHost) {
  spotifyEmbedHost.addEventListener("pointerdown", () => {
    setMusicPlayingState(true);
  });
}

playlistButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    playlistButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    currentMedia = {
      type: btn.getAttribute("data-type") || "album",
      id: btn.getAttribute("data-id") || "2bw00gRKNKbTFOqCkohbSh",
      label: btn.getAttribute("data-label") || "Album Pilihan #1",
      url: btn.getAttribute("data-url") || "https://open.spotify.com/album/2bw00gRKNKbTFOqCkohbSh?si=JjX7lcClQHaYu9GVZIedug"
    };

    mountSpotifyPlayer(true);
  });
});

if (retriggerMusicBtn) {
  retriggerMusicBtn.addEventListener("click", () => {
    mountSpotifyPlayer(true);
  });
}

syncVolumeButtonUI();

// 3. Smart Image Loader (Mendukung file sejajar index.html)
function expandCandidatePaths(candidates) {
  const rawList = Array.isArray(candidates)
    ? candidates
    : String(candidates || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  const expanded = [];
  rawList.forEach((item) => {
    if (/^(https?:\/\/|data:|\/)/i.test(item)) {
      expanded.push(item);
      return;
    }
    const clean = item.replace(/^img\//i, "");
    expanded.push(clean);
  });
  return [...new Set(expanded)];
}

function findAvailableImage(candidates, callback) {
  const list = expandCandidatePaths(candidates);
  if (!list.length) {
    callback(null);
    return;
  }

  let idx = 0;
  function next() {
    if (idx >= list.length) {
      callback(null);
      return;
    }
    const encodedUrl = encodeURI(list[idx++]);
    const img = new Image();
    img.onload = () => callback(encodedUrl);
    img.onerror = next;
    img.src = encodedUrl;
  }
  next();
}

// Foto Profil Tunggal: pp.jpeg (dipakai di Lanyard & About)
findAvailableImage("pp.jpeg,pp.jpg,pp.png,PP.jpeg,PP.jpg", (foundUrl) => {
  document.querySelectorAll(".js-single-pp").forEach((imgEl) => {
    if (foundUrl) {
      imgEl.src = foundUrl;
    } else {
      imgEl.onerror = () => {
        imgEl.src =
          "data:image/svg+xml;utf8," +
          encodeURIComponent(
            `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="520" viewBox="0 0 400 520">
              <defs>
                <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="#1d4ed8"/>
                  <stop offset="100%" stop-color="#0f172a"/>
                </linearGradient>
              </defs>
              <rect width="400" height="520" fill="url(#g)"/>
              <circle cx="200" cy="185" r="68" fill="rgba(255,255,255,0.22)"/>
              <path d="M85 455c15-82 72-122 115-122s100 40 115 122" fill="rgba(255,255,255,0.22)"/>
              <text x="200" y="492" fill="#e2e8f0" font-family="sans-serif" font-size="16" font-weight="bold" text-anchor="middle">Taruh foto pp.jpeg sejajar index.html</text>
            </svg>`
          );
      };
    }
  });
});

// Thumbnail Projek (kasir.jpeg & mikrotik.jpeg)
document.querySelectorAll(".project-thumb-box[data-ss-files]").forEach((box) => {
  const files = box.getAttribute("data-ss-files");
  findAvailableImage(files, (foundUrl) => {
    if (!foundUrl) return;
    box.innerHTML = `<img src="${foundUrl}" alt="Preview Project" class="project-thumb-img" />`;
  });
});

// Gambar Sertifikat (sertif.jpeg, bola1.jpeg, bola2.jpeg, bola3.jpeg)
document.querySelectorAll(".js-cert-img[data-cert-files]").forEach((imgEl) => {
  const files = imgEl.getAttribute("data-cert-files");
  findAvailableImage(files, (foundUrl) => {
    if (foundUrl) {
      imgEl.src = foundUrl;
    } else {
      const label = imgEl.alt || "Sertifikat";
      imgEl.src =
        "data:image/svg+xml;utf8," +
        encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="380" viewBox="0 0 600 380">
            <rect width="600" height="380" rx="16" fill="#0f172a"/>
            <rect x="16" y="16" width="568" height="348" rx="12" fill="none" stroke="#3b82f6" stroke-width="2" stroke-dasharray="8 6"/>
            <text x="300" y="175" fill="#93c5fd" font-family="sans-serif" font-size="20" font-weight="bold" text-anchor="middle">${label}</text>
            <text x="300" y="210" fill="#94a3b8" font-family="monospace" font-size="14" text-anchor="middle">Taruh file sejajar index.html</text>
          </svg>`
        );
    }
  });
});

// 4. LENIS SMOOTH SCROLL + GSAP SCROLLTRIGGER (Dengan Guard Aman)
const hasGsap = typeof window.gsap !== "undefined";
const hasScrollTrigger = typeof window.ScrollTrigger !== "undefined";
const hasLenis = typeof window.Lenis !== "undefined";

if (hasGsap && hasScrollTrigger) {
  window.gsap.registerPlugin(window.ScrollTrigger);
}

let lenis = null;
if (hasLenis) {
  try {
    lenis = new window.Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5
    });

    if (hasScrollTrigger) {
      lenis.on("scroll", window.ScrollTrigger.update);
    }

    if (hasGsap) {
      window.gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      window.gsap.ticker.lagSmoothing(0);
    } else {
      function rafFallback(time) {
        lenis.raf(time);
        requestAnimationFrame(rafFallback);
      }
      requestAnimationFrame(rafFallback);
    }
  } catch (_) {
    lenis = null;
  }
}

function smoothScrollToTarget(targetId) {
  const targetEl = document.querySelector(targetId);
  if (!targetEl) return;
  if (lenis) {
    lenis.scrollTo(targetId, { offset: -20 });
  } else {
    targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

document.querySelectorAll('#mainNav a[href^="#"], .mobile-glass-drawer a[href^="#"], .btn-primary-glow[href^="#"], .btn-dark-outline[href^="#"], .id-back-pill[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", function (e) {
    const targetId = this.getAttribute("href");
    if (targetId && targetId.startsWith("#")) {
      e.preventDefault();
      setMobileDrawer(false);
      smoothScrollToTarget(targetId);
    }
  });
});

function splitElementWordsPreservingTags(el) {
  const nodes = Array.from(el.childNodes);
  el.innerHTML = "";

  nodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const parts = node.textContent.split(/(\s+)/);
      parts.forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          el.appendChild(document.createTextNode(" "));
        } else {
          const wrap = document.createElement("span");
          wrap.className = "word-wrap";
          wrap.style.marginRight = "0.24em";
          const item = document.createElement("span");
          item.className = "word-item";
          item.textContent = part;
          wrap.appendChild(item);
          el.appendChild(wrap);
        }
      });
    } else if (node.nodeName === "BR") {
      el.appendChild(document.createElement("br"));
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const cloneContainer = node.cloneNode(false);
      const words = node.textContent.trim().split(/\s+/);
      words.forEach((w, i) => {
        const wrap = document.createElement("span");
        wrap.className = "word-wrap";
        if (i < words.length - 1) wrap.style.marginRight = "0.24em";
        const item = document.createElement("span");
        item.className = "word-item";
        item.textContent = w;
        wrap.appendChild(item);
        cloneContainer.appendChild(wrap);
      });
      el.appendChild(cloneContainer);
    }
  });
}

function initWordReveal() {
  if (!hasGsap) return;
  document.querySelectorAll(".reveal-words").forEach((heading) => {
    if (heading.dataset.wordAnimated === "1") return;
    heading.dataset.wordAnimated = "1";

    splitElementWordsPreservingTags(heading);

    const wordItems = heading.querySelectorAll(".word-item");
    if (!wordItems.length) return;
    const isHeroTitle = heading.classList.contains("hero-title");

    window.gsap.fromTo(
      wordItems,
      { y: "108%", opacity: 0 },
      {
        y: "0%",
        opacity: 1,
        duration: 0.72,
        ease: "power3.out",
        stagger: 0.065,
        scrollTrigger: !isHeroTitle && hasScrollTrigger
          ? {
              trigger: heading,
              start: "top 88%",
              toggleActions: "play none none reset"
            }
          : undefined
      }
    );
  });
}

initWordReveal();

// 5. MOTION: Animasi Masuk Card (Dynamic Import + Fallback Aman)
let motionLibPromise = null;
function getMotionLib() {
  if (!motionLibPromise) {
    motionLibPromise = import("https://cdn.jsdelivr.net/npm/motion@11.11.13/+esm").catch(() => null);
  }
  return motionLibPromise;
}

function applyNativeCardReveal(cards) {
  const observer = "IntersectionObserver" in window
    ? new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const el = entry.target;
              el.style.transition = "opacity 0.55s cubic-bezier(0.22, 1, 0.36, 1), transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)";
              el.style.opacity = "1";
              el.style.transform = "translateY(0) scale(1)";
              observer.unobserve(el);
            }
          });
        },
        { threshold: 0.1 }
      )
    : null;

  cards.forEach((card, index) => {
    if (card.dataset.motionBound === "1") return;
    card.dataset.motionBound = "1";

    if (observer) {
      card.style.opacity = "0";
      card.style.transform = "translateY(24px) scale(0.98)";
      card.style.transitionDelay = `${(index % 3) * 60}ms`;
      observer.observe(card);
    } else {
      card.style.opacity = "1";
      card.style.transform = "none";
    }
  });
}

function initMotionCards() {
  const cards = document.querySelectorAll(".motion-card");
  if (!cards.length) return;

  getMotionLib().then((mod) => {
    if (!mod || !mod.animate || !mod.inView) {
      applyNativeCardReveal(cards);
      return;
    }

    const { animate, inView, hover, press } = mod;
    cards.forEach((card, index) => {
      if (card.dataset.motionBound === "1") return;
      card.dataset.motionBound = "1";

      card.style.opacity = "0";
      card.style.transform = "translateY(28px) scale(0.975)";

      inView(
        card,
        () => {
          animate(
            card,
            {
              opacity: [0, 1],
              y: [28, 0],
              scale: [0.975, 1]
            },
            {
              duration: 0.62,
              delay: (index % 3) * 0.08,
              easing: [0.22, 1, 0.36, 1]
            }
          );
        },
        { amount: 0.12 }
      );

      if (hover) {
        hover(card, (element) => {
          animate(
            element,
            { y: -7, scale: 1.015 },
            { duration: 0.28, easing: [0.22, 1, 0.36, 1] }
          );
          return () => {
            animate(
              element,
              { y: 0, scale: 1 },
              { duration: 0.28, easing: [0.22, 1, 0.36, 1] }
            );
          };
        });
      }

      if (press) {
        press(card, (element) => {
          animate(
            element,
            { scale: 0.985 },
            { duration: 0.14, easing: [0.22, 1, 0.36, 1] }
          );
          return () => {
            animate(
              element,
              { scale: 1.015 },
              { duration: 0.2, easing: [0.22, 1, 0.36, 1] }
            );
          };
        });
      }
    });
  });
}

// 7. Tab Filter Portfolio
const tabButtons = document.querySelectorAll(".portfolio-tab-btn");
const tabPanels = document.querySelectorAll(".tab-panel");
const portfolioMainView = document.getElementById("portfolioMainView");
const projectDetailPage = document.getElementById("projectDetailPage");

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    playClickSfx(1240, 0.055);
    if (projectDetailPage) projectDetailPage.classList.add("d-none");
    if (portfolioMainView) portfolioMainView.classList.remove("d-none");

    const targetTab = btn.getAttribute("data-tab");
    tabButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    tabPanels.forEach((panel) => {
      panel.classList.toggle("active", panel.id === `tab-${targetTab}`);
    });

    const activeCards = document.querySelectorAll(`#tab-${targetTab} .motion-card`);
    getMotionLib().then((mod) => {
      activeCards.forEach((c, idx) => {
        if (mod && mod.animate) {
          mod.animate(
            c,
            { opacity: [0, 1], y: [22, 0], scale: [0.975, 1] },
            { duration: 0.45, delay: idx * 0.06, easing: [0.22, 1, 0.36, 1] }
          );
        } else {
          c.style.opacity = "1";
          c.style.transform = "translateY(0) scale(1)";
        }
      });
    });

    initWordReveal();
    if (hasScrollTrigger) window.ScrollTrigger.refresh();
  });
});

// 8. Halaman Detail Projek (Back Button) & Lightbox Sertifikat
const detailBreadcrumb = document.getElementById("detailBreadcrumb");
const detailPageTitle = document.getElementById("detailPageTitle");
const detailPageDesc = document.getElementById("detailPageDesc");
const detailPageBadges = document.getElementById("detailPageBadges");
const detailShowcaseFrame = document.getElementById("detailShowcaseFrame");
const projectBackBtn = document.getElementById("projectBackBtn");

document.querySelectorAll(".project-detail-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const title = btn.getAttribute("data-title") || "Project";
    const breadcrumb = btn.getAttribute("data-breadcrumb") || `Projects  >  ${title}`;
    const desc = btn.getAttribute("data-desc") || "";
    const ssFiles = btn.getAttribute("data-ss-files") || "";
    const stackList = (btn.getAttribute("data-stack") || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (detailBreadcrumb) detailBreadcrumb.textContent = breadcrumb;
    if (detailPageTitle) {
      detailPageTitle.textContent = title;
      detailPageTitle.dataset.wordAnimated = "";
    }
    if (detailPageDesc) detailPageDesc.textContent = desc;

    if (detailShowcaseFrame) {
      detailShowcaseFrame.innerHTML = `
        <div class="project-placeholder-banner">
          <span class="project-mini-badge">${title}</span>
          <div class="project-mini-title">Screenshot Preview</div>
          <small class="text-secondary">Taruh file (${ssFiles}) sejajar index.html</small>
        </div>
      `;

      findAvailableImage(ssFiles, (foundUrl) => {
        if (foundUrl) {
          detailShowcaseFrame.innerHTML = `<img src="${foundUrl}" alt="${title}" />`;
        }
      });
    }

    if (detailPageBadges) {
      detailPageBadges.innerHTML = stackList
        .map((tech) => `<span class="project-tech-pill">${tech}</span>`)
        .join("");
    }

    if (portfolioMainView) portfolioMainView.classList.add("d-none");
    if (projectDetailPage) projectDetailPage.classList.remove("d-none");
    initWordReveal();
    if (hasScrollTrigger) window.ScrollTrigger.refresh();
    smoothScrollToTarget("#portfolio");
  });
});

if (projectBackBtn) {
  projectBackBtn.addEventListener("click", () => {
    if (projectDetailPage) projectDetailPage.classList.add("d-none");
    if (portfolioMainView) portfolioMainView.classList.remove("d-none");
    if (hasScrollTrigger) window.ScrollTrigger.refresh();
  });
}

// Lightbox Sertifikat
const certLightbox = document.getElementById("certLightbox");
const certLightboxImg = document.getElementById("certLightboxImg");
const certLightboxCaption = document.getElementById("certLightboxCaption");
const certLightboxClose = document.getElementById("certLightboxClose");

document.querySelectorAll(".cert-preview-card").forEach((card) => {
  card.addEventListener("click", () => {
    const files = card.getAttribute("data-cert-files") || "sertif.jpeg";
    const title = card.getAttribute("data-cert-title") || "Sertifikat";
    if (certLightboxCaption) certLightboxCaption.textContent = title;

    findAvailableImage(files, (foundUrl) => {
      if (certLightboxImg) certLightboxImg.src = foundUrl || files.split(",")[0].trim();
      if (certLightbox) {
        certLightbox.classList.add("is-open");
        certLightbox.setAttribute("aria-hidden", "false");
      }
    });
  });
});

function closeCertLightbox() {
  if (!certLightbox) return;
  certLightbox.classList.remove("is-open");
  certLightbox.setAttribute("aria-hidden", "true");
}

if (certLightboxClose) {
  certLightboxClose.addEventListener("click", (e) => {
    e.stopPropagation();
    closeCertLightbox();
  });
}

if (certLightbox) {
  certLightbox.addEventListener("click", (e) => {
    if (e.target === certLightbox) {
      closeCertLightbox();
    }
  });
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && certLightbox && certLightbox.classList.contains("is-open")) {
    closeCertLightbox();
  }
});

// 9. Latar Belakang Hidup (Bintang & Shooting Stars)
const canvas = document.getElementById("spaceCanvas");
if (canvas) {
  const ctx = canvas.getContext("2d");
  let stars = [];
  let shootingStars = [];
  let pointerOffset = { x: 0, y: 0, targetX: 0, targetY: 0 };

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const count = Math.min(165, Math.floor((canvas.width * canvas.height) / 9500));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.7 + 0.45,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      baseAlpha: Math.random() * 0.65 + 0.2,
      twinkleSpeed: Math.random() * 0.025 + 0.008,
      phase: Math.random() * Math.PI * 2,
      depth: Math.random() * 0.8 + 0.2
    }));
  }

  function spawnShootingStar() {
    if (shootingStars.length >= 2) return;
    shootingStars.push({
      x: Math.random() * canvas.width * 0.8 + canvas.width * 0.1,
      y: Math.random() * canvas.height * 0.35,
      vx: -(Math.random() * 5 + 6),
      vy: Math.random() * 3.2 + 2.8,
      life: 1,
      decay: Math.random() * 0.018 + 0.015
    });
  }

  setInterval(() => {
    if (Math.random() > 0.35) spawnShootingStar();
  }, 3200);

  window.addEventListener("pointermove", (e) => {
    pointerOffset.targetX = (e.clientX / window.innerWidth - 0.5) * 28;
    pointerOffset.targetY = (e.clientY / window.innerHeight - 0.5) * 28;
  });

  function drawStars() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pointerOffset.x += (pointerOffset.targetX - pointerOffset.x) * 0.05;
    pointerOffset.y += (pointerOffset.targetY - pointerOffset.y) * 0.05;

    stars.forEach((s) => {
      s.x += s.vx;
      s.y += s.vy;
      s.phase += s.twinkleSpeed;

      if (s.x < -10) s.x = canvas.width + 10;
      if (s.x > canvas.width + 10) s.x = -10;
      if (s.y < -10) s.y = canvas.height + 10;
      if (s.y > canvas.height + 10) s.y = -10;

      const px = s.x + pointerOffset.x * s.depth;
      const py = s.y + pointerOffset.y * s.depth;
      const twinkle = 0.55 + 0.45 * Math.sin(s.phase);
      const alpha = Math.max(0.08, Math.min(0.95, s.baseAlpha * twinkle));

      ctx.beginPath();
      ctx.arc(px, py, s.r, 0, Math.PI * 2);
      ctx.fillStyle = s.r > 1.55
        ? `rgba(147, 197, 253, ${alpha})`
        : `rgba(226, 232, 240, ${alpha})`;
      ctx.fill();
    });

    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const st = shootingStars[i];
      const tailX = st.x - st.vx * 6.5;
      const tailY = st.y - st.vy * 6.5;

      const grad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
      grad.addColorStop(0, `rgba(186, 230, 253, ${st.life * 0.9})`);
      grad.addColorStop(1, "rgba(59, 130, 246, 0)");

      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(tailX, tailY);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      st.x += st.vx;
      st.y += st.vy;
      st.life -= st.decay;

      if (st.life <= 0) shootingStars.splice(i, 1);
    }

    requestAnimationFrame(drawStars);
  }

  resizeCanvas();
  drawStars();
  window.addEventListener("resize", resizeCanvas);
}

// 10. Typing Effect di Hero
const roles = [
  "Fando Andrafi Naufal Athaa",
  "Web & Cashier App Builder",
  "MikroTik Network Enthusiast",
  "Football • Gaming • Automotive"
];
let roleIndex = 0;
let charIndex = 0;
let isDeleting = false;
const typingEl = document.getElementById("typingText");

function typeLoop() {
  if (!typingEl) return;
  const current = roles[roleIndex];
  if (!isDeleting) {
    typingEl.textContent = current.substring(0, charIndex + 1);
    charIndex++;
    if (charIndex === current.length) {
      isDeleting = true;
      setTimeout(typeLoop, 1600);
      return;
    }
  } else {
    typingEl.textContent = current.substring(0, charIndex - 1);
    charIndex--;
    if (charIndex === 0) {
      isDeleting = false;
      roleIndex = (roleIndex + 1) % roles.length;
    }
  }
  setTimeout(typeLoop, isDeleting ? 55 : 95);
}
typeLoop();

// 11. Interactive iOS Liquid Glass Bento Hub (RouterOS, FUT Card, RPM Gauge, Vinyl)
(function initHeroBentoHub() {
  const hubRoot = document.getElementById("heroInteractiveHub");
  if (!hubRoot) return;

  const modeButtons = hubRoot.querySelectorAll(".hub-mode-btn");
  const hubPanels = hubRoot.querySelectorAll(".hub-panel");
  const jumpButtons = hubRoot.querySelectorAll("[data-hub-jump]");
  const tiltStage = document.getElementById("bentoTiltStage");
  const glareEl = document.getElementById("bentoGlare");

  function switchHubMode(modeName) {
    modeButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-hub-mode") === modeName);
    });
    hubPanels.forEach((panel) => {
      panel.classList.toggle("active", panel.id === `hub-panel-${modeName}`);
    });
  }

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetMode = btn.getAttribute("data-hub-mode");
      if (targetMode) switchHubMode(targetMode);
    });
  });

  jumpButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetMode = btn.getAttribute("data-hub-jump");
      if (targetMode) switchHubMode(targetMode);
    });
  });

  // Subtle 3D Hover Tilt & Glare on Main Bento Stage
  if (tiltStage) {
    tiltStage.addEventListener("pointermove", (e) => {
      const rect = tiltStage.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      const relY = (e.clientY - rect.top) / rect.height;
      const rotY = (relX - 0.5) * 10;
      const rotX = (0.5 - relY) * 10;
      tiltStage.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      if (glareEl) {
        glareEl.style.background = `radial-gradient(circle at ${(relX * 100).toFixed(1)}% ${(relY * 100).toFixed(1)}%, rgba(147, 197, 253, 0.24), transparent 62%)`;
      }
    });

    tiltStage.addEventListener("pointerleave", () => {
      tiltStage.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
    });
  }

  // A. MikroTik RouterOS Terminal Commands
  const terminalOutput = document.getElementById("routerTerminalOutput");
  const cmdButtons = hubRoot.querySelectorAll(".router-cmd-btn");
  const pingValEl = document.getElementById("routerPingVal");
  const cpuValEl = document.getElementById("routerCpuVal");

  const routerResponses = {
    whoami: [
      'name: "Fando Andrafi Naufal Athaa"',
      'role: "Network & Web Developer | MikroTik Enthusiast"'
    ],
    network: [
      'ether1-WAN: 1Gbps UP | DHCP-Server: active | NAT: masquerade',
      'queue-simple: bandwidth-management OK | hotspot: ready'
    ],
    projects: [
      '[0] Aplikasi Kasir Web (HTML, CSS, JS) -> READY',
      '[1] Konfigurasi Jaringan MikroTik RouterOS -> ONLINE'
    ],
    hobbies: [
      'favorites: ["Sepak Bola (Turnamen)", "Gaming", "Otomotif"]'
    ]
  };

  cmdButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      cmdButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const cmd = btn.getAttribute("data-cmd") || "whoami";
      const lines = routerResponses[cmd] || routerResponses.whoami;

      if (terminalOutput) {
        terminalOutput.innerHTML = `
          <div class="term-line"><span class="term-prompt">[admin@MikroTik] &gt;</span> /system ${cmd}</div>
          ${lines.map((l) => `<div class="term-out text-info">${l}</div>`).join("")}
          <div class="term-line"><span class="term-prompt">[admin@MikroTik] &gt;</span> <span class="cursor-blink"></span></div>
        `;
      }
    });
  });

  setInterval(() => {
    if (pingValEl) pingValEl.textContent = `${Math.floor(Math.random() * 4) + 3} ms`;
    if (cpuValEl) cpuValEl.textContent = `${Math.floor(Math.random() * 9) + 8}%`;
  }, 2600);

  // B. Speedometer Otomotif (Interactive RPM & Boost)
  const rpmNeedle = document.getElementById("rpmNeedle");
  const rpmArcProgress = document.getElementById("rpmArcProgress");
  const speedDigitalVal = document.getElementById("speedDigitalVal");
  const rpmDigitalVal = document.getElementById("rpmDigitalVal");
  const gearIndicator = document.getElementById("gearIndicator");
  const rpmBoostBtn = document.getElementById("rpmBoostBtn");

  let currentRpmRatio = 0.14; // 0..1
  let isBoosting = false;

  function updateSpeedometer() {
    const targetRatio = isBoosting ? 0.92 : 0.14 + Math.sin(performance.now() * 0.003) * 0.02;
    currentRpmRatio += (targetRatio - currentRpmRatio) * (isBoosting ? 0.085 : 0.05);

    const clamped = Math.max(0.08, Math.min(0.98, currentRpmRatio));
    const angleDeg = -180 + clamped * 180; // -180 (left) to 0 (right)
    const rad = (angleDeg * Math.PI) / 180;
    const x2 = 120 + Math.cos(rad) * 72;
    const y2 = 122 + Math.sin(rad) * 72;

    if (rpmNeedle) {
      rpmNeedle.setAttribute("x2", x2.toFixed(1));
      rpmNeedle.setAttribute("y2", y2.toFixed(1));
    }
    if (rpmArcProgress) {
      const offset = 289 - clamped * 289;
      rpmArcProgress.setAttribute("stroke-dashoffset", offset.toFixed(1));
    }

    const rpmNum = Math.round(900 + clamped * 7600);
    const speedNum = Math.round(clamped * 185);
    let gear = "N";
    if (speedNum > 145) gear = "6";
    else if (speedNum > 110) gear = "5";
    else if (speedNum > 80) gear = "4";
    else if (speedNum > 52) gear = "3";
    else if (speedNum > 28) gear = "2";
    else if (speedNum > 12) gear = "1";

    if (speedDigitalVal) speedDigitalVal.textContent = String(speedNum);
    if (rpmDigitalVal) rpmDigitalVal.textContent = rpmNum.toLocaleString("id-ID");
    if (gearIndicator) gearIndicator.textContent = gear;

    requestAnimationFrame(updateSpeedometer);
  }

  if (rpmBoostBtn) {
    rpmBoostBtn.addEventListener("pointerdown", () => {
      isBoosting = true;
    });
    rpmBoostBtn.addEventListener("pointerup", () => {
      isBoosting = false;
    });
    rpmBoostBtn.addEventListener("pointerleave", () => {
      isBoosting = false;
    });
    rpmBoostBtn.addEventListener("click", () => {
      isBoosting = true;
      setTimeout(() => {
        isBoosting = false;
      }, 950);
    });
  }

  updateSpeedometer();

  // C. Piringan Vinyl / CD Kaca Interaktif
  const vinylDisc = document.getElementById("glassVinylDisc");
  const vinylToggleBtn = document.getElementById("vinylSpinToggleBtn");
  const vinylModeLabel = document.getElementById("vinylModeLabel");
  let vinylState = 0; // 0: normal, 1: turbo, 2: pause

  function cycleVinylMode() {
    vinylState = (vinylState + 1) % 3;
    if (!vinylDisc) return;
    vinylDisc.classList.remove("is-spinning", "is-turbo");
    if (vinylState === 0) {
      vinylDisc.classList.add("is-spinning");
      if (vinylModeLabel) vinylModeLabel.textContent = "Speed: Normal";
    } else if (vinylState === 1) {
      vinylDisc.classList.add("is-turbo");
      if (vinylModeLabel) vinylModeLabel.textContent = "Speed: Turbo";
    } else {
      if (vinylModeLabel) vinylModeLabel.textContent = "Speed: Pause";
    }
  }

  if (vinylDisc) vinylDisc.addEventListener("click", cycleVinylMode);
  if (vinylToggleBtn) vinylToggleBtn.addEventListener("click", cycleVinylMode);
})();

// 12. Active Link Navbar saat Scroll
const navLinks = document.querySelectorAll(".nav-desktop-links a");
const mobileNavLinks = document.querySelectorAll(".mobile-nav-link");
const sections = ["home", "about", "hobbies", "portfolio", "contact"].map((id) => document.getElementById(id));

window.addEventListener("scroll", () => {
  const scrollPos = window.scrollY + 180;
  sections.forEach((sec, idx) => {
    if (sec && scrollPos >= sec.offsetTop && scrollPos < sec.offsetTop + sec.offsetHeight) {
      navLinks.forEach((a) => a.classList.remove("active"));
      if (navLinks[idx]) navLinks[idx].classList.add("active");

      mobileNavLinks.forEach((a) => a.classList.remove("active"));
      if (mobileNavLinks[idx]) mobileNavLinks[idx].classList.add("active");
    }
  });
});

// 13. Form Hubungi & Komentar Pengunjung (Liquid Glass)
(function initContactAndComments() {
  const STORAGE_KEY = "fando_portfolio_comments_v2";
  const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

  const defaultComments = [
    {
      name: "Dani Dwi Alfio",
      text: "Gokil bro Fando! Widget MikroTik sama FUT Card di halaman depannya beda banget dan keren pol.",
      time: "baru saja",
      avatar: ""
    },
    {
      name: "Galang",
      text: "Tampilan iOS liquid glass sama speedometer otomotifnya halus banget animasinya.",
      time: "12m lalu",
      avatar: ""
    },
    {
      name: "Kholidi Alam",
      text: "Konfigurasi MikroTik Winbox sama sistem kasir web-nya rapi dan gampang dipahami.",
      time: "35m lalu",
      avatar: ""
    },
    {
      name: "Ananda Rivaldo",
      text: "Keren bro, lengkap banget dari projek jaringan, web, sampai prestasi turnamen sepak bolanya!",
      time: "1j lalu",
      avatar: ""
    }
  ];

  const contactForm = document.getElementById("contactForm");
  const contactFeedback = document.getElementById("contactFeedback");

  if (contactForm && contactFeedback) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const nameVal = document.getElementById("contactName")?.value.trim();
      const emailVal = document.getElementById("contactEmail")?.value.trim();
      const msgVal = document.getElementById("contactMessage")?.value.trim();

      if (!nameVal || !emailVal || !msgVal) return;

      contactFeedback.textContent = `Terima kasih ${nameVal}! Pesan untuk Fando Andrafi Naufal Athaa sudah tercatat.`;
      contactFeedback.classList.remove("d-none", "is-error");
      contactForm.reset();
    });
  }

  const commentForm = document.getElementById("commentForm");
  const commentsList = document.getElementById("commentsList");
  const commentCount = document.getElementById("commentCount");
  const commentAvatarFile = document.getElementById("commentAvatarFile");
  const commentAvatarPreview = document.getElementById("commentAvatarPreview");
  const commentFileLabel = document.getElementById("commentFileLabel");
  const commentFeedback = document.getElementById("commentFeedback");

  let pendingAvatarDataUrl = "";

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function loadComments() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (_) {}
    return [...defaultComments];
  }

  function saveComments(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  let commentsData = loadComments();

  function renderComments() {
    if (!commentsList) return;
    if (commentCount) {
      commentCount.textContent = String(commentsData.length);
    }
    commentsList.innerHTML = commentsData
      .map((item) => {
        const avatarHtml = item.avatar
          ? `<img src="${item.avatar}" alt="${escapeHtml(item.name)}" />`
          : `<i class="bi bi-person-fill"></i>`;
        return `
          <div class="comment-item-glass">
            <div class="d-flex align-items-start gap-2">
              <div class="comment-avatar-circle">${avatarHtml}</div>
              <div>
                <div class="comment-author-name">${escapeHtml(item.name)}</div>
                <div class="comment-body-text">${escapeHtml(item.text)}</div>
              </div>
            </div>
            <span class="comment-time-label">${escapeHtml(item.time || "baru saja")}</span>
          </div>
        `;
      })
      .join("");
  }

  if (commentAvatarFile) {
    commentAvatarFile.addEventListener("change", () => {
      const file = commentAvatarFile.files && commentAvatarFile.files[0];
      if (!file) {
        pendingAvatarDataUrl = "";
        if (commentFileLabel) commentFileLabel.textContent = "Pilih Foto Profil";
        if (commentAvatarPreview) commentAvatarPreview.classList.add("d-none");
        return;
      }

      if (file.size > MAX_AVATAR_BYTES) {
        commentAvatarFile.value = "";
        pendingAvatarDataUrl = "";
        if (commentFileLabel) commentFileLabel.textContent = "Pilih Foto Profil";
        if (commentAvatarPreview) commentAvatarPreview.classList.add("d-none");
        if (commentFeedback) {
          commentFeedback.textContent = "Ukuran file melebihi batas maksimal 5 MB.";
          commentFeedback.classList.remove("d-none");
          commentFeedback.classList.add("is-error");
        }
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        pendingAvatarDataUrl = typeof reader.result === "string" ? reader.result : "";
        if (commentFileLabel) commentFileLabel.textContent = file.name;
        if (commentAvatarPreview && pendingAvatarDataUrl) {
          commentAvatarPreview.src = pendingAvatarDataUrl;
          commentAvatarPreview.classList.remove("d-none");
        }
      };
      reader.readAsDataURL(file);
    });
  }

  if (commentForm) {
    commentForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const authorInput = document.getElementById("commentAuthor");
      const textInput = document.getElementById("commentText");
      const authorName = authorInput?.value.trim();
      const bodyText = textInput?.value.trim();

      if (!authorName || !bodyText) return;

      commentsData.unshift({
        name: authorName,
        text: bodyText,
        time: "baru saja",
        avatar: pendingAvatarDataUrl
      });
      saveComments(commentsData);
      renderComments();

      commentForm.reset();
      pendingAvatarDataUrl = "";
      if (commentFileLabel) commentFileLabel.textContent = "Pilih Foto Profil";
      if (commentAvatarPreview) commentAvatarPreview.classList.add("d-none");
      if (commentFeedback) {
        commentFeedback.textContent = "Komentar berhasil ditambahkan!";
        commentFeedback.classList.remove("d-none", "is-error");
      }
    });
  }

  renderComments();
})();
