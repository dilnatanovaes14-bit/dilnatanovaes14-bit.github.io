(() => {
  const config = window.SITE || {};
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cine = document.querySelector(".cine");
  const canvas = cine?.querySelector(".cine-canvas");
  const context = canvas?.getContext("2d", { alpha: false });
  const scenes = (config.cenas || []).map((src) => {
    const image = new Image();
    image.decoding = "async";
    image.src = src;
    return image;
  });
  let cineProgress = 0;
  let previousScrollY = 0;
  let cineVisible = true;
  let framePending = false;
  let scrollPending = false;

  function resizeCanvas() {
    if (!canvas || !context) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      drawScene();
    }
  }

  function drawOne(image, index, opacity) {
    if (!image.complete || !image.naturalWidth || !canvas.width || !canvas.height) return;
    const w = canvas.width, h = canvas.height;
    const segment = Math.max(1, scenes.length - 1);
    const phase = Math.max(0, Math.min(1, cineProgress * segment - index));
    const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight) * (1.035 + phase * .045);
    const dw = image.naturalWidth * scale, dh = image.naturalHeight * scale;
    const drift = (index % 2 ? 1 : -1) * phase * w * .025;
    context.globalAlpha = opacity;
    context.drawImage(image, (w - dw) / 2 + drift, (h - dh) / 2, dw, dh);
  }

  function drawScene() {
    framePending = false;
    if (!context || !scenes.length || !cineVisible) return;
    const position = cineProgress * Math.max(0, scenes.length - 1);
    const current = Math.min(scenes.length - 1, Math.floor(position));
    const next = Math.min(scenes.length - 1, current + 1);
    const blend = next === current ? 0 : position - current;
    context.globalAlpha = 1;
    context.fillStyle = "#06131d";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.filter = "brightness(.78) saturate(.82) contrast(1.04)";
    drawOne(scenes[current], current, next === current ? 1 : 1 - blend);
    if (next !== current) drawOne(scenes[next], next, blend);
    context.globalAlpha = 1;
    context.filter = "none";
  }

  function requestDraw() {
    if (!framePending) {
      framePending = true;
      requestAnimationFrame(drawScene);
    }
  }

  if (cine && "IntersectionObserver" in window) {
    const heroObserver = new IntersectionObserver(([entry]) => {
      cineVisible = entry.isIntersecting;
      if (cineVisible) requestDraw();
    }, { rootMargin: "120px 0px" });
    heroObserver.observe(cine);
  }
  scenes.forEach((image) => image.addEventListener("load", requestDraw, { once: true }));

  function onScroll() {
    const currentScrollY = window.scrollY;
    const header = document.querySelector(".topo");
    header?.classList.toggle("rolou", currentScrollY > 20);
    if (currentScrollY <= 20) header?.classList.remove("oculto");
    else if (currentScrollY > previousScrollY + 2) header?.classList.add("oculto");
    previousScrollY = currentScrollY;
    const footer = document.querySelector(".site-footer");
    const atPageEnd = currentScrollY + window.innerHeight >= document.documentElement.scrollHeight - 8;
    footer?.classList.toggle("at-bottom", atPageEnd);
    if (scrollPending) return;
    scrollPending = true;
    requestAnimationFrame(() => {
      scrollPending = false;
      if (cine) {
        const rect = cine.getBoundingClientRect();
        const distance = Math.max(1, rect.height - window.innerHeight);
        cineProgress = Math.max(0, Math.min(1, -rect.top / distance));
        cine.classList.toggle("andou", cineProgress > .025);
        document.querySelectorAll(".momento").forEach((moment) => {
          const start = Number(moment.dataset.de || 0);
          const end = Number(moment.dataset.ate || 1);
          moment.classList.toggle("ativo", cineProgress >= start && cineProgress <= end);
        });
        requestDraw();
      }
      document.querySelector(".topo")?.classList.toggle("rolou", window.scrollY > 20);
      document.querySelector(".whats")?.classList.toggle("visivel", window.scrollY > 220 || !cine);
      const hero = document.querySelector(".page-hero");
      if (hero && !reduceMotion) {
        const rect = hero.getBoundingClientRect();
        const shift = Math.max(-22, Math.min(22, -rect.top * .035));
        hero.style.setProperty("--hero-shift", `${shift}px`);
      }
    });
  }
  function setFooterSpace() {
    const footer = document.querySelector(".site-footer");
    if (footer) document.body.style.paddingBottom = footer.offsetHeight + "px";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => { setFooterSpace(); resizeCanvas(); onScroll(); }, { passive: true });
  setFooterSpace();
  resizeCanvas();
  onScroll();

  const reveals = document.querySelectorAll(".revelar");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach((element) => element.classList.add("visto"));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visto");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .12, rootMargin: "0px 0px -3% 0px" });
    reveals.forEach((element) => revealObserver.observe(element));
  }

  document.querySelectorAll("[data-whatsapp]").forEach((link) => {
    const phone = String(config.whatsapp?.numero || "5571985036160").replace(/\D/g, "");
    const message = encodeURIComponent(config.whatsapp?.mensagem || "Olá! Gostaria de conversar com a SDTEC.");
    link.href = `https://wa.me/${phone}?text=${message}`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  });

  const toggle = document.querySelector(".menu-toggle");
  const menu = document.querySelector(".menu");
  function closeMenu(returnFocus = false) {
    menu?.classList.remove("aberto");
    toggle?.setAttribute("aria-expanded", "false");
    toggle?.setAttribute("aria-label", "Abrir menu");
    if (returnFocus) toggle?.focus();
  }
  toggle?.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    menu?.classList.toggle("aberto", open);
    if (open) menu?.querySelector("a")?.focus();
  });
  menu?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => closeMenu()));
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && toggle?.getAttribute("aria-expanded") === "true") closeMenu(true); });
  document.addEventListener("click", (event) => { if (toggle?.getAttribute("aria-expanded") === "true" && !menu?.contains(event.target) && !toggle.contains(event.target)) closeMenu(); });
  const year = document.querySelector("[data-ano]");
  if (year) year.textContent = new Date().getFullYear();
})();

