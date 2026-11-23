/* =========================================================
   MayDay — interactions & animations (GSAP + ScrollTrigger)
   ========================================================= */

/* ===== À personnaliser (laisse vide ce que tu n'as pas encore) ===== */
const CONFIG = {
  contactEmail: "",      // ex. "mayday.team@epitech.eu" : le bouton « Écrire » ouvrira un mail
  youtubeTeaserId: "",   // ex. "dQw4w9WgXcQ" si le teaser est sur YouTube plutôt que dans assets/teaser.mp4
  innovationUrl: "",     // lien de la page du projet sur innovation.epitech.eu
  repoUrl: ""            // laissé vide, il est déduit de l'adresse GitHub Pages
};

(() => {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const html = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasGSAP = !!(window.gsap && window.ScrollTrigger);
  let menuOpen = false;

  /* ---------- Liens configurables ---------- */
  (function links() {
    let repo = CONFIG.repoUrl;
    const h = location.hostname;
    if (!repo && h.endsWith(".github.io")) {
      const user = h.replace(".github.io", "");
      const name = location.pathname.split("/").filter(Boolean)[0] || h;
      repo = `https://github.com/${user}/${name}`;
    }
    if (repo) {
      const r = $("#repoLink"); r.href = repo; r.hidden = false;
      const j = $("#ctaJobs"); j.href = `${repo}/tree/main/docs/recruitment/job-descriptions`; j.hidden = false;
    }
    if (CONFIG.contactEmail) {
      $("#ctaContact").href = `mailto:${CONFIG.contactEmail}?subject=${encodeURIComponent("Je veux rejoindre MayDay")}`;
      $("#contactLabel").textContent = CONFIG.contactEmail;
    }
    if (CONFIG.innovationUrl) {
      const i = $("#ctaInnovation"); i.href = CONFIG.innovationUrl; i.hidden = false;
    }
  })();

  /* ---------- Teaser : YouTube, sinon assets/teaser.mp4, sinon « bientôt » ---------- */
  (function teaser() {
    const box = $("#teaserFrame"), v = $("#teaserVideo"), fb = $("#videoFallback");
    if (CONFIG.youtubeTeaserId) {
      v.remove();
      const f = document.createElement("iframe");
      f.src = `https://www.youtube-nocookie.com/embed/${CONFIG.youtubeTeaserId}`;
      f.title = "Teaser MayDay";
      f.allow = "accelerometer; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      Object.assign(f.style, { width: "100%", height: "100%", border: "0" });
      box.prepend(f);
      return;
    }
    const fail = () => { v.style.display = "none"; fb.hidden = false; };
    v.querySelector("source").addEventListener("error", fail);
    v.addEventListener("error", fail);
    const check = () => { if (v.networkState === 3 || v.error) fail(); };
    check(); setTimeout(check, 1500);
  })();

  /* ---------- Écrans du téléphone clonés pour la version mobile ---------- */
  $$(".step").forEach((step, i) => {
    const src = $(`.screen[data-screen="${i}"]`);
    const holder = $(".step__phone", step);
    if (!src || !holder) return;
    holder.setAttribute("aria-hidden", "true");
    holder.innerHTML = `<div class="phone"><div class="phone__notch"></div><div class="phone__screen"></div></div>`;
    const clone = src.cloneNode(true);
    clone.classList.add("is-on");
    clone.style.position = "static";
    clone.style.padding = "0";
    $(".phone__screen", holder).appendChild(clone);
  });

  /* ---------- Sans GSAP : tout reste lisible ---------- */
  if (!hasGSAP) {
    $("#intro")?.remove();
    html.classList.replace("js", "no-js");
    $$("[data-count]").forEach(el => el.textContent = fmt(el, +el.dataset.count));
    $$(".step").forEach(s => s.classList.add("is-on"));
    return;
  }

  gsap.registerPlugin(ScrollTrigger, SplitText);
  gsap.defaults({ ease: "expo.out", duration: 1.1 });

  function fmt(el, n) {
    const dec = +(el.dataset.decimals || 0);
    return n.toFixed(dec).replace(".", ",") + (el.dataset.suffix || "");
  }
  function countUp(el, dur = 1.8) {
    const end = +el.dataset.count, o = { v: 0 };
    if (reduce) { el.textContent = fmt(el, end); return; }
    gsap.to(o, { v: end, duration: dur, ease: "power3.out", onUpdate: () => el.textContent = fmt(el, o.v) });
  }

  /* ---------- Défilement doux ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.095, wheelMultiplier: 1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const scrollTo = (target) => {
    const el = typeof target === "string" ? $(target) : target;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) });
    else el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  };
  $$('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
    const id = a.getAttribute("href");
    if (id.length < 2) return;
    const el = $(id);
    if (!el) return;
    e.preventDefault();
    closeMenu();
    scrollTo(el);
  }));

  /* ---------- Navigation : masquage au scroll + indicateur de section ---------- */
  const nav = $("#nav");
  ScrollTrigger.create({
    start: 0, end: "max",
    onUpdate: self => {
      if (menuOpen) return;
      nav.classList.toggle("is-hidden", self.direction === 1 && self.scroll() > 500);
    }
  });

  const pill = $("#segPill");
  const segLinks = $$(".seg a");
  const groups = {
    probleme: ["#probleme"],
    enquete: ["#enquete", "#truth"],
    concept: ["#switch", "#concept", "#experience", "#versus", "#existant"],
    roadmap: ["#roadmap"]
  };
  let activeKey = null;
  function setActive(key) {
    if (key === activeKey) return;
    activeKey = key;
    segLinks.forEach(a => a.classList.toggle("is-active", a.dataset.spy === key));
    const a = segLinks.find(l => l.dataset.spy === key);
    if (a) gsap.to(pill, { x: a.offsetLeft - 4, left: 4, width: a.offsetWidth, opacity: 1, duration: .6 });
    else gsap.to(pill, { opacity: 0, duration: .3 });
  }
  Object.entries(groups).forEach(([key, sels]) => sels.forEach(sel => {
    ScrollTrigger.create({
      trigger: sel, start: "top 55%", end: "bottom 55%",
      onToggle: self => { if (self.isActive) setActive(key); }
    });
  }));
  ScrollTrigger.create({ trigger: "#hero", start: "top top", end: "bottom 55%", onToggle: s => s.isActive && setActive(null) });
  ScrollTrigger.create({ trigger: "#teaser", start: "top 55%", end: "bottom 55%", onToggle: s => s.isActive && setActive(null) });
  ScrollTrigger.create({ trigger: "#rejoindre", start: "top 55%", end: "max", onToggle: s => s.isActive && setActive(null) });

  /* ---------- Menu mobile ---------- */
  const burger = $("#burger"), menu = $("#menu");
  function openMenu() {
    menuOpen = true; burger.setAttribute("aria-expanded", "true"); menu.setAttribute("aria-hidden", "false");
    lenis?.stop();
    gsap.timeline()
      .set(menu, { visibility: "visible" })
      .to(menu, { clipPath: "circle(150% at calc(100% - 46px) 36px)", duration: .9, ease: "expo.inOut" })
      .from($$("a", menu), { yPercent: 60, opacity: 0, stagger: .06, duration: .8 }, "-=.45");
  }
  function closeMenu() {
    if (!menuOpen) return;
    menuOpen = false; burger.setAttribute("aria-expanded", "false"); menu.setAttribute("aria-hidden", "true");
    lenis?.start();
    gsap.to(menu, { clipPath: "circle(0% at calc(100% - 46px) 36px)", duration: .7, ease: "expo.inOut", onComplete: () => gsap.set(menu, { visibility: "hidden" }) });
  }
  burger.addEventListener("click", () => menuOpen ? closeMenu() : openMenu());

  /* ---------- Micro-interactions ---------- */
  if (finePointer && !reduce) {
    // Boutons magnétiques
    $$(".magnetic").forEach(btn => {
      const xTo = gsap.quickTo(btn, "x", { duration: .6, ease: "power3.out" });
      const yTo = gsap.quickTo(btn, "y", { duration: .6, ease: "power3.out" });
      btn.addEventListener("mousemove", e => {
        const r = btn.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * .3);
        yTo((e.clientY - r.top - r.height / 2) * .4);
      });
      btn.addEventListener("mouseleave", () => { xTo(0); yTo(0); });
    });
    // Cartes en relief
    $$(".tilt").forEach(card => {
      gsap.set(card, { transformPerspective: 900 });
      const rx = gsap.quickTo(card, "rotationX", { duration: .5, ease: "power3.out" });
      const ry = gsap.quickTo(card, "rotationY", { duration: .5, ease: "power3.out" });
      card.addEventListener("mousemove", e => {
        const r = card.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - .5) * 10);
        rx(-((e.clientY - r.top) / r.height - .5) * 10);
      });
      card.addEventListener("mouseleave", () => { rx(0); ry(0); });
    });
  }

  /* =========================================================
     Mouvement réduit : pas d'intro, pas d'animation
     ========================================================= */
  if (reduce) {
    $("#intro")?.remove();
    $$("[data-count]").forEach(el => el.textContent = fmt(el, +el.dataset.count));
    setupSteps(true);
    return;
  }

  /* =========================================================
     INTRO + ENTRÉE DE LA HERO
     ========================================================= */
  const intro = $("#intro");
  html.classList.add("is-loading");
  lenis?.stop();

  // Lignes du titre masquées
  $$(".hero__line").forEach(l => {
    l.style.overflow = "hidden";
    l.innerHTML = `<span class="hero__in" style="display:inline-block;will-change:transform">${l.innerHTML}</span>`;
  });
  const heroIn = $$(".hero__in");
  const floats = $$(".float");
  gsap.set(heroIn, { yPercent: 110 });
  gsap.set(".hl__bg", { scaleX: 0 });
  gsap.set([".hero__tag", ".hero__lead", ".hero__ctas", ".hero__scroll"], { y: 30, opacity: 0 });
  gsap.set("#heroPhone", { y: 260, rotationX: 28, opacity: 0, transformPerspective: 1200, transformOrigin: "50% 100%" });
  gsap.set(floats, { scale: .4, opacity: 0 });
  gsap.set(".nav", { yPercent: -100 });

  const fontsReady = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1500))]);

  fontsReady.then(() => {
    const call = SplitText.create("#introCall", { type: "chars", charsClass: "ic", mask: "chars" });
    const rings = $$(".intro__ring", intro);
    const seen = sessionStorage.getItem("mayday-intro");

    const tl = gsap.timeline({
      defaults: { ease: "expo.out" },
      onComplete: () => {
        intro.remove();
        html.classList.remove("is-loading");
        lenis?.start();
        sessionStorage.setItem("mayday-intro", "1");
        ScrollTrigger.refresh();
      }
    });

    tl.fromTo(rings, { width: 16, height: 16, opacity: .9 },
        { width: 320, height: 320, opacity: 0, duration: 1.6, stagger: .3, ease: "power2.out" }, 0)
      .from(".intro__dot", { scale: 0, duration: .6, ease: "back.out(3)" }, 0)
      .from(call.chars, { yPercent: 110, duration: .9, stagger: .035 }, .15)
      .from(".intro__sub", { opacity: 0, y: 10, duration: .6 }, .6)
      .to(call.chars, { yPercent: -110, duration: .6, stagger: .015, ease: "expo.in" }, 1.55)
      .to([".intro__sub", ".intro__signal"], { opacity: 0, duration: .4, ease: "power2.in" }, 1.6)
      .to(intro, { yPercent: -100, duration: 1.15, ease: "expo.inOut" }, 1.9)
      // Entrée de la hero
      .to(".nav", { yPercent: 0, duration: 1 }, 2.5)
      .to(".hero__tag", { y: 0, opacity: 1, duration: 1 }, 2.35)
      .to(heroIn, { yPercent: 0, duration: 1.3, stagger: .09 }, 2.4)
      .to(".hl__bg", { scaleX: 1, duration: 1, ease: "expo.inOut" }, 2.85)
      .to(".hero__lead", { y: 0, opacity: 1, duration: 1 }, 2.9)
      .to(".hero__ctas", { y: 0, opacity: 1, duration: 1 }, 3.0)
      .to("#heroPhone", { y: 0, rotationX: 0, opacity: 1, duration: 1.6, ease: "expo.out" }, 2.7)
      .to(floats, { scale: 1, opacity: 1, duration: 1, stagger: .08, ease: "back.out(1.6)" }, 3.2)
      .to(".hero__scroll", { y: 0, opacity: 1, duration: .8 }, 3.5);

    if (seen) tl.timeScale(1.6);
    intro.addEventListener("click", () => tl.timeScale(4), { once: true });

    initScroll();
  });

  /* =========================================================
     ANIMATIONS AU SCROLL
     ========================================================= */
  function initScroll() {
    const mm = gsap.matchMedia();

    /* ----- Hero : profondeur à la souris + parallaxe ----- */
    if (finePointer) {
      const movers = floats.map(f => ({
        d: +f.dataset.depth || 1,
        x: gsap.quickTo(f, "x", { duration: 1.2, ease: "power3.out" }),
        y: gsap.quickTo(f, "y", { duration: 1.2, ease: "power3.out" })
      }));
      const phone = $("#heroPhone");
      const prx = gsap.quickTo(phone, "rotationY", { duration: 1.2, ease: "power3.out" });
      const pry = gsap.quickTo(phone, "rotationX", { duration: 1.2, ease: "power3.out" });
      $("#hero").addEventListener("mousemove", e => {
        const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
        movers.forEach(m => { m.x(nx * 40 * m.d); m.y(ny * 30 * m.d); });
        if (!html.classList.contains("is-loading")) { prx(nx * 10); pry(-ny * 6); }
      });
    }

    gsap.timeline({ scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: true } })
      .to(".hero__content", { yPercent: -28, opacity: 0, ease: "none" }, 0)
      .to("#heroStage", { yPercent: -22, scale: 1.06, ease: "none" }, 0)
      .to(floats, { yPercent: i => -80 - i * 40, ease: "none" }, 0);

    /* ----- Teaser : la vidéo s'ouvre ----- */
    gsap.fromTo("#teaserFrame", { scale: .82, borderRadius: 48 },
      { scale: 1, borderRadius: 28, ease: "none", scrollTrigger: { trigger: "#teaser", start: "top bottom", end: "top 15%", scrub: true } });

    /* ----- Révélations génériques ----- */
    $$("[data-split]").forEach(el => {
      SplitText.create(el, {
        type: "lines", mask: "lines", linesClass: "split-line", autoSplit: true,
        onSplit: self => gsap.from(self.lines, {
          yPercent: 110, duration: 1.2, stagger: .1,
          scrollTrigger: { trigger: el, start: "top 86%", once: true }
        })
      });
    });
    $$("[data-reveal]").forEach(el => gsap.from(el, {
      y: 48, opacity: 0, duration: 1.2,
      scrollTrigger: { trigger: el, start: "top 88%", once: true }
    }));
    $$("[data-stagger]").forEach(el => gsap.from(el.children, {
      y: 56, opacity: 0, duration: 1.1, stagger: .09,
      scrollTrigger: { trigger: el, start: "top 86%", once: true }
    }));
    $$("[data-parallax]").forEach(el => gsap.fromTo(el, { yPercent: -(+el.dataset.parallax) }, {
      yPercent: +el.dataset.parallax, ease: "none",
      scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true }
    }));

    /* ----- Avant : persona ----- */
    gsap.from(".persona__img img", { y: 80, opacity: 0, duration: 1.4, scrollTrigger: { trigger: ".persona", start: "top 75%", once: true } });

    /* ----- Avant : la journée défile à l'horizontale ----- */
    mm.add("(min-width: 768px)", () => {
      const track = $("#dayTrack");
      const dist = () => Math.max(0, track.scrollWidth - innerWidth);
      const tween = gsap.to(track, {
        x: () => -dist(), ease: "none",
        scrollTrigger: {
          trigger: "#day", start: "top top", end: () => `+=${dist()}`,
          pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: s => gsap.set("#dayProgress", { scaleX: s.progress })
        }
      });
      $$(".moment").forEach(m => {
        gsap.fromTo($(".moment__time", m), { color: "#6E7177" }, {
          color: "#F1F1F2", ease: "none",
          scrollTrigger: { trigger: m, containerAnimation: tween, start: "left 80%", end: "left 30%", scrub: true }
        });
        gsap.from($$(".notif, .postits span", m), {
          y: 50, opacity: 0, rotation: (i) => (i % 2 ? 4 : -4), duration: 1, stagger: .08,
          scrollTrigger: { trigger: m, containerAnimation: tween, start: "left 70%", once: true }
        });
      });
    });
    mm.add("(max-width: 767px)", () => {
      $$(".moment").forEach(m => gsap.from(m, { y: 60, opacity: 0, duration: 1.1, scrollTrigger: { trigger: m, start: "top 88%", once: true } }));
    });

    /* ----- « Ça te parle ? » ----- */
    gsap.fromTo("#questionTitle", { scale: .55, opacity: .1, letterSpacing: "0em" },
      { scale: 1, opacity: 1, letterSpacing: "-0.04em", ease: "none",
        scrollTrigger: { trigger: "#question", start: "top 95%", end: "center 55%", scrub: true } });

    /* ----- Enquête ----- */
    ScrollTrigger.create({ trigger: ".survey__big", start: "top 80%", once: true, onEnter: () => countUp($(".survey__big [data-count]"), 2.2) });
    gsap.from(".survey__big", { scale: .7, opacity: 0, duration: 1.6, scrollTrigger: { trigger: ".survey__big", start: "top 80%", once: true } });
    $$(".stat").forEach(s => ScrollTrigger.create({
      trigger: s, start: "top 85%", once: true,
      onEnter: () => {
        countUp($(".stat__num", s));
        gsap.to($(".stat__bar", s), { scaleX: 1, duration: 1.8, ease: "expo.inOut", delay: .2 });
      }
    }));
    $$(".bars").forEach(p => gsap.to($$(".bar i", p), {
      "--p": 1, duration: 1.6, stagger: .1, ease: "expo.inOut",
      scrollTrigger: { trigger: p, start: "top 80%", once: true }
    }));
    gsap.from(".chips span", { scale: .6, opacity: 0, duration: .8, stagger: .03, ease: "back.out(2)", scrollTrigger: { trigger: ".insights", start: "60% 85%", once: true } });

    /* ----- Le vrai problème : les mots s'allument ----- */
    $$("[data-scrub-words]").forEach(line => {
      const s = SplitText.create(line, { type: "words", wordsClass: "word" });
      gsap.fromTo(s.words, { opacity: .12 }, {
        opacity: 1, stagger: .1, ease: "none",
        scrollTrigger: { trigger: line, start: "top 85%", end: "top 45%", scrub: true }
      });
    });
    gsap.to(".mark", { "--m": 1, duration: 1.2, ease: "expo.inOut", scrollTrigger: { trigger: ".mark", start: "top 55%", once: true } });

    /* ----- La bascule : l'appel reçoit une réponse ----- */
    const sTitle = SplitText.create("#switchTitle", { type: "words", wordsClass: "sw", mask: "words" });
    gsap.set(sTitle.words, { yPercent: 110 });
    gsap.set("#switchBrand", { y: 50, opacity: 0 });
    gsap.timeline({
      scrollTrigger: { trigger: "#switch", start: "top top", end: "+=180%", pin: true, scrub: 1, anticipatePin: 1 }
    })
      .to(".switch__signal", { scale: 2.4, duration: .4, ease: "none" }, 0)
      .to(".switch__call", { opacity: 0, y: -30, duration: .3, ease: "none" }, .15)
      .to("#switchWave", { clipPath: "circle(80% at 50% 50%)", duration: 1, ease: "power2.inOut" }, .25)
      .to(sTitle.words, { yPercent: 0, duration: .6, stagger: .05, ease: "power3.out" }, .85)
      .to("#switchBrand", { y: 0, opacity: 1, duration: .5, ease: "power2.out" }, 1.35)
      .to({}, { duration: .4 });

    /* ----- Concept : le hub relie les blocs ----- */
    const hub = $("#hub"), svg = $("#hubLines"), core = $("#hubCore");
    const blocks = $$("[data-block]");
    function drawLines() {
      if (getComputedStyle(svg).display === "none") return;
      const hr = hub.getBoundingClientRect();
      const cr = core.getBoundingClientRect();
      const cx = cr.left - hr.left + cr.width / 2, cy = cr.top - hr.top + cr.height / 2;
      svg.setAttribute("viewBox", `0 0 ${hr.width} ${hr.height}`);
      svg.innerHTML = blocks.map((b, i) => {
        const r = b.getBoundingClientRect();
        const bx = (i % 2 ? r.left : r.right) - hr.left;
        const by = (i < 2 ? r.bottom : r.top) - hr.top;
        const mx = (cx + bx) / 2;
        const d = `M${cx},${cy} C${mx},${cy} ${mx},${by} ${bx},${by}`;
        return `<path d="${d}" pathLength="1"/><circle r="4" fill="#6C5CE7"><animateMotion dur="${2.4 + i * .3}s" repeatCount="indefinite" path="${d}"/></circle>`;
      }).join("");
      $$("path", svg).forEach(p => { p.style.strokeDasharray = "1"; p.style.strokeDashoffset = linesDrawn ? "0" : "1"; });
      $$("circle", svg).forEach(c => c.style.opacity = linesDrawn ? 1 : 0);
    }
    let linesDrawn = false;
    drawLines();
    ScrollTrigger.addEventListener("refresh", drawLines);
    gsap.from(core, { scale: 0, duration: 1.2, ease: "back.out(1.8)", scrollTrigger: { trigger: hub, start: "top 70%", once: true } });
    gsap.from(blocks, {
      opacity: 0, scale: .9, x: i => (i % 2 ? -60 : 60), y: i => (i < 2 ? 60 : -60), duration: 1.3, stagger: .12,
      scrollTrigger: {
        trigger: hub, start: "top 70%", once: true,
        onEnter: () => {
          linesDrawn = true;
          if (!$$("path", svg).length) return;
          gsap.to($$("path", svg), { strokeDashoffset: 0, duration: 1.4, stagger: .12, ease: "expo.inOut", delay: .5 });
          gsap.to($$("circle", svg), { opacity: 1, duration: .6, delay: 1.6 });
        }
      }
    });

    /* ----- Expérience : téléphone collant ----- */
    setupSteps(false);

    /* ----- Avant / Après : le rideau ----- */
    mm.add("(min-width: 821px)", () => {
      const stage = $(".versus__stage");
      gsap.set(stage, { "--p": 1 });
      gsap.timeline({ scrollTrigger: { trigger: "#versus", start: "top top", end: "+=130%", pin: ".versus__pin", scrub: 1, anticipatePin: 1 } })
        .to(stage, { "--p": 0, ease: "power2.inOut", duration: 1 }, .1)
        .to(".vcard--before", { scale: .97, ease: "none", duration: 1 }, .1)
        .to({}, { duration: .2 });
      return () => gsap.set(stage, { clearProps: "--p" });
    });
    mm.add("(max-width: 820px)", () => {
      $("#versus").classList.add("versus--stack");
      gsap.from(".vcard", { y: 50, opacity: 0, stagger: .15, duration: 1.1, scrollTrigger: { trigger: ".versus__stage", start: "top 85%", once: true } });
      return () => $("#versus").classList.remove("versus--stack");
    });

    /* ----- Tableau ----- */
    gsap.from(".compare tbody tr", { y: 24, opacity: 0, stagger: .07, duration: .9, scrollTrigger: { trigger: ".compare", start: "top 80%", once: true } });

    /* ----- Feuille de route ----- */
    mm.add({ desk: "(min-width: 821px)", mob: "(max-width: 820px)" }, ctx => {
      const prop = ctx.conditions.desk ? "scaleX" : "scaleY";
      const tl = gsap.timeline({ scrollTrigger: { trigger: "#timeline", start: "top 75%", end: "bottom 45%", scrub: 1 } });
      tl.fromTo("#railFill", { [prop]: 0 }, { [prop]: 1, ease: "none", duration: 1 }, 0);
      $$(".phase").forEach((p, i) => {
        tl.from($(".phase__dot", p), { scale: 0, duration: .15, ease: "back.out(3)" }, i * .4)
          .from($$(".phase__when, .h-md, p", p), { y: 30, opacity: 0, stagger: .04, duration: .25 }, i * .4 + .05);
      });
    });
    gsap.from(".milestone__gem", { rotation: -135, scale: 0, duration: 1.4, ease: "back.out(2)", scrollTrigger: { trigger: ".years", start: "top 80%", once: true } });

    /* ----- Recrutement ----- */
    gsap.fromTo("#ctaCard", { scale: .92, y: 60, opacity: 0 },
      { scale: 1, y: 0, opacity: 1, duration: 1.4, scrollTrigger: { trigger: "#ctaCard", start: "top 85%", once: true } });
    gsap.from("#ctaCard li", { x: -30, opacity: 0, stagger: .1, duration: 1, scrollTrigger: { trigger: "#ctaCard", start: "top 70%", once: true } });

    /* ----- Footer : le mot-symbole monte ----- */
    const word = SplitText.create("#footerWord", { type: "chars", charsClass: "char", mask: "chars" });
    gsap.from(word.chars, { yPercent: 100, duration: 1.4, stagger: .06, scrollTrigger: { trigger: "#footerWord", start: "top 92%", once: true } });

    addEventListener("load", () => ScrollTrigger.refresh());
  }

  /* =========================================================
     Étapes de l'expérience (fonctionne aussi en mouvement réduit)
     ========================================================= */
  function setupSteps(instant) {
    const steps = $$(".step"), screens = $$("#screens .screen"), dots = $$("#expDots i");
    const halo = $("#expHalo");
    // une teinte par moment : trajet (ciel), finances (vert), recette (corail), récap (violet)
    const halos = ["rgba(45,184,245,.18)", "rgba(0,200,117,.18)", "rgba(255,90,95,.16)", "rgba(108,92,231,.16)"];
    let current = 0;
    steps[0].classList.add("is-on");

    function show(i) {
      if (i === current) return;
      const prev = screens[current], next = screens[i];
      steps.forEach((s, k) => s.classList.toggle("is-on", k === i));
      dots.forEach((d, k) => d.classList.toggle("is-on", k === i));
      // stoppe les transitions encore en cours si on défile vite
      screens.forEach((sc, k) => {
        gsap.killTweensOf(sc);
        gsap.killTweensOf(sc.querySelectorAll(".ui, .bubbles span, .phone__voice, .saved"));
        if (k !== i && k !== current) { sc.classList.remove("is-on"); gsap.set(sc, { autoAlpha: 0, y: 0 }); }
      });
      if (instant) {
        prev.classList.remove("is-on"); next.classList.add("is-on");
        halo.style.background = halos[i];
      } else {
        gsap.to(prev, { autoAlpha: 0, y: -24, duration: .45, ease: "power2.in", onComplete: () => prev.classList.remove("is-on") });
        next.classList.add("is-on");
        gsap.fromTo(next, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: .8, delay: .25 });
        gsap.from(next.querySelectorAll(".ui, .bubbles span, .phone__voice, .saved"), { y: 24, opacity: 0, scale: .96, stagger: .07, duration: .8, delay: .35 });
        gsap.timeline().to(halo, { scale: .9, duration: .35, ease: "power2.in" }).to(halo, { scale: 1, backgroundColor: halos[i], duration: .9, ease: "expo.out" });
      }
      current = i;
    }
    const mmS = gsap.matchMedia();
    mmS.add("(min-width: 901px)", () => {
      steps.forEach((s, i) => ScrollTrigger.create({
        trigger: s, start: "top 55%", end: "bottom 55%",
        onToggle: self => { if (self.isActive) show(i); }
      }));
      if (!instant) {
        gsap.fromTo(".exp__phone", { rotation: -4 }, { rotation: 4, ease: "none", scrollTrigger: { trigger: ".exp__grid", start: "top bottom", end: "bottom top", scrub: true } });
      }
    });
  }
})();
