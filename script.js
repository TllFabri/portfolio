// ===== Tema claro/escuro (lembra a escolha do visitante) =====
const root = document.documentElement;
const themeToggle = document.getElementById("themeToggle");

function getSavedTheme() {
  try {
    return localStorage.getItem("theme");
  } catch {
    return null;
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // sem armazenamento disponível: só não lembra a escolha
  }
}

const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
root.dataset.theme = getSavedTheme() || (prefersLight ? "light" : "dark");

themeToggle.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  saveTheme(next);
});

// ===== Abertura synthwave (cena no estilo do perfil do Discord) =====
function playIntro() {
  // quem prefere menos animação vê a página direto
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    root.classList.remove("intro-loading");
    return;
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const horizon = Math.round(height * 0.62);
  const unit = Math.min(width, height);

  const intro = document.createElement("div");
  intro.className = "intro";
  intro.setAttribute("aria-hidden", "true");

  // canvas na resolução real da tela (fica nítido em celular e em zoom de 125%/150%)
  const dpr = window.devicePixelRatio || 1;
  const makeCanvas = () => {
    const c = document.createElement("canvas");
    c.width = Math.ceil(width * dpr);
    c.height = Math.ceil(height * dpr);
    const context = c.getContext("2d");
    context.scale(dpr, dpr);
    return [c, context];
  };
  const [canvas, ctx] = makeCanvas();
  intro.appendChild(canvas);

  const logo = document.createElement("div");
  logo.className = "intro__logo";
  logo.innerHTML = "&lt;tfabri<span>.dev</span>/&gt;";
  intro.appendChild(logo);

  // números "aleatórios" fixos: a cena sai sempre igual
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  // planetas
  const bigPlanet = { x: width * 0.3, y: horizon * 0.42, r: unit * 0.26 };
  const smallPlanet = { x: width * 0.78, y: horizon * 0.78, r: unit * 0.09 };
  const behindPlanet = (x, y) =>
    Math.hypot(x - bigPlanet.x, y - bigPlanet.y) < bigPlanet.r + 6 ||
    Math.hypot(x - smallPlanet.x, y - smallPlanet.y) < smallPlanet.r + 6;

  // ---- camada fixa: céu, estrelas, planetas e cidade (desenhada uma vez só) ----
  const [scene, sctx] = makeCanvas();

  const sky = sctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, "#07021a");
  sky.addColorStop(0.45, "#1e0840");
  sky.addColorStop(0.8, "#4a1060");
  sky.addColorStop(1, "#a12a78");
  sctx.fillStyle = sky;
  sctx.fillRect(0, 0, width, horizon);

  sctx.fillStyle = "#ffffff";
  for (let i = 0; i < Math.round((width * horizon) / 5000); i++) {
    sctx.globalAlpha = 0.25 + rand() * 0.6;
    const r = 0.4 + rand() * 1.1;
    sctx.beginPath();
    sctx.arc(rand() * width, rand() * horizon * 0.92, r, 0, Math.PI * 2);
    sctx.fill();
  }
  sctx.globalAlpha = 1;

  function drawPlanet(c, p, from, to, glow) {
    c.save();
    c.shadowColor = glow;
    c.shadowBlur = p.r * 0.6;
    const g = c.createLinearGradient(p.x - p.r, p.y + p.r, p.x + p.r, p.y - p.r);
    g.addColorStop(0, from);
    g.addColorStop(1, to);
    c.fillStyle = g;
    c.beginPath();
    c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  drawPlanet(sctx, bigPlanet, "#ff4fa3", "#3a1b8f", "rgba(255, 79, 163, 0.55)");
  drawPlanet(sctx, smallPlanet, "#ff7ac8", "#8a2a9a", "rgba(255, 122, 200, 0.6)");

  // prédios: mais altos nas laterais, como no print
  let x = -10;
  while (x < width + 10) {
    const w = unit * (0.035 + rand() * 0.05);
    const edge = Math.abs(x + w / 2 - width / 2) / (width / 2); // 0 no centro, 1 nas bordas
    const h = height * (0.04 + rand() * 0.08 + edge * edge * 0.22);
    const top = horizon - h;

    sctx.fillStyle = "#12062a";
    sctx.fillRect(x, top, w, h);
    sctx.fillStyle = "rgba(177, 140, 255, 0.35)";
    sctx.fillRect(x, top, w, 1);

    // janelas acesas
    for (let wy = top + 5; wy < horizon - 4; wy += 6) {
      for (let wx = x + 3; wx < x + w - 3; wx += 5) {
        if (rand() < 0.22) {
          sctx.fillStyle = rand() < 0.6 ? "rgba(94, 224, 255, 0.75)" : "rgba(255, 79, 163, 0.75)";
          sctx.fillRect(wx, wy, 2, 2);
        }
      }
    }
    x += w + (rand() < 0.3 ? unit * 0.01 : 0);
  }

  // estrelas grandes que piscam
  const sparkles = [];
  while (sparkles.length < 9) {
    const sx = rand() * width;
    const sy = rand() * horizon * 0.6;
    if (!behindPlanet(sx, sy)) sparkles.push({ x: sx, y: sy, size: 3 + rand() * 4, phase: rand() * 6 });
  }

  const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const clamp01 = (v) => Math.min(Math.max(v, 0), 1);

  const EXIT_START = 1.55; // carro acelera para o horizonte
  const FADE_START = 1.95; // cena some e revela o site
  const END = 2.45;

  // ---- desenha a cena no instante t (segundos); devolve false quando acabou ----
  function draw(t) {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(scene, 0, 0, width, height);

    // brilho das estrelas
    ctx.fillStyle = "#ffffff";
    for (const s of sparkles) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 3 + s.phase));
      const r = s.size * a;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - r);
      ctx.quadraticCurveTo(s.x, s.y, s.x + r, s.y);
      ctx.quadraticCurveTo(s.x, s.y, s.x, s.y + r);
      ctx.quadraticCurveTo(s.x, s.y, s.x - r, s.y);
      ctx.quadraticCurveTo(s.x, s.y, s.x, s.y - r);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // chão
    const floor = ctx.createLinearGradient(0, horizon, 0, height);
    floor.addColorStop(0, "#1a0533");
    floor.addColorStop(1, "#05010c");
    ctx.fillStyle = floor;
    ctx.fillRect(0, horizon, width, height - horizon);

    // grade neon em perspectiva, andando em direção à tela (acelera na saída)
    const exit = clamp01((t - EXIT_START) / (END - EXIT_START));
    const travel = t * 1.6 + exit * exit * 6;
    const depth = height - horizon;

    ctx.save();
    ctx.strokeStyle = "#ff4fa3";
    ctx.shadowColor = "#ff4fa3";
    ctx.shadowBlur = 8;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = -14; i <= 14; i++) {
      ctx.moveTo(width / 2, horizon);
      ctx.lineTo(width / 2 + i * width * 0.16, height + depth);
    }
    const offset = travel % 1;
    for (let z = 1; z < 16; z++) {
      const y = horizon + depth / (z - offset + 0.0001);
      if (y > height + 2) continue;
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // névoa no horizonte: a grade some ao longe em vez de virar uma faixa rosa
    const haze = ctx.createLinearGradient(0, horizon, 0, horizon + depth * 0.45);
    haze.addColorStop(0, "rgba(26, 5, 51, 1)");
    haze.addColorStop(0.35, "rgba(26, 5, 51, 0.75)");
    haze.addColorStop(1, "rgba(26, 5, 51, 0)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, horizon, width, depth * 0.45);

    // linha do horizonte
    ctx.shadowBlur = 18;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    ctx.lineTo(width, horizon);
    ctx.stroke();
    ctx.restore();

    // carro (visto de trás): sobe da borda, depois some no horizonte
    const enter = easeInOut(clamp01(t / 0.6));
    const away = exit * exit;
    const carScale = 1 - away * 0.9;
    const carW = Math.min(width * 0.42, unit * 0.55) * carScale;
    const baseY = height - unit * 0.06 + (1 - enter) * unit * 0.4;
    const carY = baseY + (horizon + 4 - baseY) * away + Math.sin(t * 40) * 0.6 * (1 - away);
    drawCar(width / 2, carY, carW);

    // na saída a cena some e dá um leve zoom
    const fade = easeInOut(clamp01((t - FADE_START) / (END - FADE_START)));
    intro.style.opacity = String(1 - fade);
    canvas.style.transform = fade ? `scale(${1 + fade * 0.12})` : "";

    return t < END;
  }

  function drawCar(cx, bottom, w) {
    const h = w * 0.34;
    const top = bottom - h;
    ctx.save();

    // reflexo no chão
    const glow = ctx.createRadialGradient(cx, bottom, 0, cx, bottom, w * 0.7);
    glow.addColorStop(0, "rgba(255, 46, 136, 0.35)");
    glow.addColorStop(1, "rgba(255, 46, 136, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(cx - w * 0.7, bottom - w * 0.2, w * 1.4, w * 0.4);

    // pneus
    ctx.fillStyle = "#05010a";
    ctx.fillRect(cx - w * 0.46, bottom - h * 0.25, w * 0.16, h * 0.25);
    ctx.fillRect(cx + w * 0.3, bottom - h * 0.25, w * 0.16, h * 0.25);

    // teto e vidro traseiro
    ctx.fillStyle = "#170a2e";
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.3, top + h * 0.38);
    ctx.lineTo(cx - w * 0.2, top);
    ctx.lineTo(cx + w * 0.2, top);
    ctx.lineTo(cx + w * 0.3, top + h * 0.38);
    ctx.fill();
    ctx.fillStyle = "rgba(94, 224, 255, 0.25)";
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.25, top + h * 0.33);
    ctx.lineTo(cx - w * 0.17, top + h * 0.06);
    ctx.lineTo(cx + w * 0.17, top + h * 0.06);
    ctx.lineTo(cx + w * 0.25, top + h * 0.33);
    ctx.fill();

    // carroceria
    ctx.fillStyle = "#1d0c38";
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.5, top + h * 0.48);
    ctx.lineTo(cx - w * 0.42, top + h * 0.36);
    ctx.lineTo(cx + w * 0.42, top + h * 0.36);
    ctx.lineTo(cx + w * 0.5, top + h * 0.48);
    ctx.lineTo(cx + w * 0.48, bottom - h * 0.12);
    ctx.lineTo(cx - w * 0.48, bottom - h * 0.12);
    ctx.fill();

    // lanternas neon
    ctx.shadowColor = "#ff2e88";
    ctx.shadowBlur = w * 0.08;
    ctx.fillStyle = "#ff4fa3";
    ctx.fillRect(cx - w * 0.46, top + h * 0.52, w * 0.92, Math.max(2, h * 0.07));
    ctx.fillStyle = "#ffd1e8";
    ctx.fillRect(cx - w * 0.46, top + h * 0.52, w * 0.14, Math.max(2, h * 0.07));
    ctx.fillRect(cx + w * 0.32, top + h * 0.52, w * 0.14, Math.max(2, h * 0.07));
    ctx.restore();
  }

  draw(0); // tela coberta antes de mostrar a página
  document.body.prepend(intro);
  root.classList.remove("intro-loading");

  // espera a fonte do logo carregar (no máximo 0,5s) para o texto não "pular" no meio da animação
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  const timeout = new Promise((resolve) => setTimeout(resolve, 500));

  Promise.race([fontsReady, timeout]).then(() => {
    intro.classList.add("play");
    const start = performance.now();

    function frame(now) {
      if (draw((now - start) / 1000)) {
        requestAnimationFrame(frame);
      } else {
        intro.remove();
      }
    }
    requestAnimationFrame(frame);
  });
}

playIntro();

// ===== Menu mobile =====
const navToggle = document.getElementById("navToggle");
const navMenu = document.getElementById("navMenu");

function setMenu(open) {
  navMenu.classList.toggle("open", open);
  navToggle.classList.toggle("open", open);
  navToggle.setAttribute("aria-expanded", open);
}

navToggle.addEventListener("click", () => setMenu(!navMenu.classList.contains("open")));
navMenu.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));

// ===== Idioma (PT/EN) =====
// O texto em português fica no próprio HTML; aqui só ficam as traduções para inglês.
const translations = {
  en: {
    "nav.about": "About",
    "nav.projects": "Projects",
    "nav.experience": "Experience",
    "nav.skills": "Skills",
    "nav.education": "Education",
    "nav.contact": "Contact",

    "hero.tag": "Hello, world! I'm",
    "hero.desc":
      "Systems Analysis and Development student focused on <strong>data, dashboards and automation</strong>. I turn raw data into useful information for decision-making, using Python, SQL and APIs.",
    "hero.btnProjects": "See projects",
    "hero.btnContact": "Get in touch",
    "hero.btnCv": "📄 Download résumé",
    "hero.location": "📍 Juiz de Fora, Brazil",

    "about.title": "About me",
    "about.p1":
      "I'm a <strong>4th-semester Systems Analysis and Development student at Universidade Estácio de Sá</strong>, focusing my studies and projects on data organization and cleaning, reports, dashboards and process automation.",
    "about.p2":
      "My foundation is backend: APIs, databases and Python. That's what I used to build a credit risk analysis system from Brazil's Federal Revenue public data, from data processing all the way to lookups in a web interface.",
    "about.p3":
      "I've also worked in the credit industry, which gave me business sense and showed me how well-organized data and clear communication lead to better decisions.",
    "about.stat1": "semester of college",
    "about.stat2": "published projects",
    "about.stat3": "courses completed",
    "about.stat4": "expected graduation",

    "projects.title": "Projects",
    "projects.all": "All",
    "projects.data": "Data",
    "projects.more": "See all my repositories at",
    "p1.title": "Credit Risk Analysis",
    "p1.sub": "CNPJ Lookup · public data processing",
    "p1.li1":
      "Company lookup by CNPJ (Brazilian company ID), view of the partners and managers board (QSA) and identification of corporate links.",
    "p1.li2":
      "Processing of Federal Revenue public data with Python and persistence in PostgreSQL, consumed by a web interface.",
    "p1.li3": "Documented with scope, functional requirements and task tracking on Trello.",
    "p2.sub": "Forum REST API · in progress",
    "p2.li1": "API with users, posts and comments, organized in layers (controller, service, repository) and DTOs.",
    "p2.li2": "User registration with Spring Security and persistence with Spring Data JPA.",
    "p3.title": "Personal Portfolio",
    "p3.sub": "Personal Website",
    "p3.li1": "Responsive personal website with about, projects, experience and contact sections.",
    "p3.li2": "Light/dark theme and PT/EN language that remember the visitor's choice, scroll animations and deployment on Vercel.",
    "p4.sub": "Business Website",
    "p4.li1": "Responsive website for an artisan coffee shop with brand presentation, full menu and location.",

    "exp.title": "Experience",
    "exp0.date": "project-based",
    "exp0.role": "Freelance Web Developer",
    "exp0.org": "Local businesses",
    "exp0.desc":
      "Freelance projects for local businesses: building responsive websites, understanding each client's needs and delivering a published, ready-to-use solution.",
    "exp1.date": "Jun 2026 – Nov 2026",
    "exp1.role": "Telemarketing Agent",
    "exp1.desc":
      "Customer service at a credit company, answering questions and logging requests in a structured way in the system, focusing on clear communication and problem solving.",
    "exp2.date": "Oct 2025 – Jun 2026",
    "exp2.role": "Baker Assistant",
    "exp2.desc":
      "Supported production, kept the workspace organized and controlled ingredients, developing discipline, punctuality and teamwork.",

    "skills.title": "Skills",
    "skills.data": "Data & automation",
    "skills.learning": "Learning now 🌱",
    "skills.lang": "Languages",
    "skills.frameworks": "Frameworks & libraries",
    "skills.backend": "Backend & data",
    "skills.fundamentals": "Fundamentals",
    "skills.oop": "OOP",
    "skills.ds": "Data Structures",
    "skills.logic": "Programming Logic",
    "skills.tools": "Tools",
    "skills.languages": "Spoken languages",
    "skills.pt": "Portuguese · native",
    "skills.en": "English · basic (technical documentation)",

    "edu.title": "Education & courses",
    "edu.course": "Systems Analysis and Development",
    "edu.desc": "Undergraduate, in progress (4th semester) · Evening classes · Expected graduation: December 2027",
    "edu.allCerts": "See all certificates ↗",

    "contact.title": "Contact",
    "contact.btnCv": "📄 Résumé (PDF)",
    "contact.text": "Want to talk about data, dashboards or automation? Feel free to send me a message!",

    "footer.rights": "All rights reserved.",
    "footer.top": "↑ top",
  },
};

const typedPhrases = {
  pt: ["Dados & Automação", "Python · SQL · APIs", "Estudante de ADS 🚀"],
  en: ["Data & Automation", "Python · SQL · APIs", "Systems Development Student 🚀"],
};

const uiTexts = {
  pt: {
    title: "Thiago Fabri | Dados e Automação",
    copied: "E-mail copiado! ✔",
    langLabel: "Switch to English",
    themeLabel: "Alternar tema claro/escuro",
    menuLabel: "Abrir menu",
    topLabel: "Voltar ao topo",
  },
  en: {
    title: "Thiago Fabri | Data & Automation",
    copied: "Email copied! ✔",
    langLabel: "Mudar para português",
    themeLabel: "Toggle light/dark theme",
    menuLabel: "Open menu",
    topLabel: "Back to top",
  },
};

// guarda o português original de cada elemento para poder voltar
const i18nElements = document.querySelectorAll("[data-i18n]");
i18nElements.forEach((el) => (el.dataset.pt = el.innerHTML));

let currentLang = "pt";

function setLanguage(lang) {
  currentLang = lang;
  root.lang = lang === "pt" ? "pt-BR" : "en";

  i18nElements.forEach((el) => {
    el.innerHTML = lang === "pt" ? el.dataset.pt : translations.en[el.dataset.i18n] ?? el.dataset.pt;
  });

  const ui = uiTexts[lang];
  document.title = ui.title;
  langToggle.setAttribute("aria-label", ui.langLabel);
  themeToggle.setAttribute("aria-label", ui.themeLabel);
  navToggle.setAttribute("aria-label", ui.menuLabel);
  document.querySelector(".footer__top").setAttribute("aria-label", ui.topLabel);

  restartTyping();
}

function getSavedLang() {
  try {
    return localStorage.getItem("lang");
  } catch {
    return null;
  }
}

function saveLang(lang) {
  try {
    localStorage.setItem("lang", lang);
  } catch {
    // sem armazenamento disponível: só não lembra a escolha
  }
}

const langToggle = document.getElementById("langToggle");
langToggle.addEventListener("click", () => {
  const next = currentLang === "pt" ? "en" : "pt";
  setLanguage(next);
  saveLang(next);
});

// ===== Efeito de digitação no subtítulo =====
const typedEl = document.getElementById("typed");
let typingTimer = null;
let phraseIndex = 0;
let charIndex = 0;
let deleting = false;

function type() {
  const phrases = typedPhrases[currentLang];
  const current = phrases[phraseIndex];
  charIndex += deleting ? -1 : 1;
  typedEl.textContent = current.slice(0, charIndex);

  let delay = deleting ? 40 : 90;

  if (!deleting && charIndex === current.length) {
    deleting = true;
    delay = 1800; // pausa com a frase completa
  } else if (deleting && charIndex === 0) {
    deleting = false;
    phraseIndex = (phraseIndex + 1) % phrases.length;
    delay = 400;
  }

  typingTimer = setTimeout(type, delay);
}

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function restartTyping() {
  clearTimeout(typingTimer);
  phraseIndex = 0;
  charIndex = 0;
  deleting = false;

  if (reduceMotion) {
    typedEl.textContent = typedPhrases[currentLang][0];
  } else {
    type();
  }
}

setLanguage(getSavedLang() === "en" ? "en" : "pt");

// ===== Cabeçalho com borda ao rolar =====
const header = document.getElementById("header");
window.addEventListener("scroll", () => {
  header.classList.toggle("scrolled", window.scrollY > 20);
});

// ===== Animação de entrada dos elementos =====
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15 }
);

document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

// ===== Link ativo no menu conforme a seção visível =====
const navLinks = document.querySelectorAll(".nav__link");
const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
      });
    });
  },
  { rootMargin: "-45% 0px -50% 0px" }
);

document.querySelectorAll("main section[id]").forEach((section) => sectionObserver.observe(section));

// ===== Filtro de projetos =====
const filters = document.querySelectorAll(".filter");
const cards = document.querySelectorAll(".card");

filters.forEach((button) => {
  button.addEventListener("click", () => {
    filters.forEach((b) => b.classList.remove("active"));
    button.classList.add("active");

    const category = button.dataset.filter;
    cards.forEach((card) => {
      const show = category === "todos" || card.dataset.category === category;
      card.classList.toggle("hidden", !show);
    });
  });
});

// ===== Copiar e-mail =====
const copyBtn = document.getElementById("copyEmail");
const toast = document.getElementById("toast");

copyBtn.addEventListener("click", async () => {
  const email = copyBtn.dataset.email;
  try {
    await navigator.clipboard.writeText(email);
    toast.textContent = uiTexts[currentLang].copied;
  } catch {
    window.location.href = `mailto:${email}`;
    return;
  }
  setTimeout(() => (toast.textContent = ""), 2500);
});

// ===== Ano no rodapé =====
document.getElementById("year").textContent = new Date().getFullYear();
