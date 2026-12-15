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

// ===== Abertura: céu estrelado, planetas e cidade neon, com o logo acendendo como letreiro =====
function playIntro() {
  // quem prefere menos animação vê a página direto
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    root.classList.remove("intro-loading");
    return;
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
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
    c.style.width = `${width}px`; // tamanho fixo: os planetas nunca ficam ovais
    c.style.height = `${height}px`;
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

  // números "aleatórios" fixos: a cidade sai sempre igual
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  // ---- céu com estrelas e planetas (desenhado uma vez só) ----
  const [skyLayer, sky] = makeCanvas();
  const skyGrad = sky.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, "#07021a");
  skyGrad.addColorStop(0.5, "#1e0840");
  skyGrad.addColorStop(0.85, "#4a1060");
  skyGrad.addColorStop(1, "#8a2470");
  sky.fillStyle = skyGrad;
  sky.fillRect(0, 0, width, height);

  sky.fillStyle = "#ffffff";
  for (let i = 0; i < Math.round((width * height) / 5000); i++) {
    sky.globalAlpha = 0.25 + rand() * 0.6;
    sky.beginPath();
    sky.arc(rand() * width, rand() * height * 0.8, 0.4 + rand() * 1.1, 0, Math.PI * 2);
    sky.fill();
  }
  sky.globalAlpha = 1;

  function drawPlanet(x, y, r, from, to, glow) {
    sky.save();
    sky.shadowColor = glow;
    sky.shadowBlur = r * 0.6;
    const g = sky.createLinearGradient(x - r, y + r, x + r, y - r);
    g.addColorStop(0, from);
    g.addColorStop(1, to);
    sky.fillStyle = g;
    sky.beginPath();
    sky.arc(x, y, r, 0, Math.PI * 2);
    sky.fill();
    sky.restore();
  }
  drawPlanet(width * 0.22, height * 0.3, unit * 0.2, "#ff4fa3", "#3a1b8f", "rgba(255, 79, 163, 0.5)");
  drawPlanet(width * 0.82, height * 0.55, unit * 0.07, "#ff7ac8", "#8a2a9a", "rgba(255, 122, 200, 0.6)");

  // ---- cidade (desenhada uma vez só; na animação ela sobe da borda de baixo) ----
  const [cityLayer, city] = makeCanvas();
  let x = -10;
  while (x < width + 10) {
    const w = unit * (0.035 + rand() * 0.05);
    const edge = Math.abs(x + w / 2 - width / 2) / (width / 2); // 0 no centro, 1 nas bordas
    const h = height * (0.08 + rand() * 0.1 + edge * edge * 0.25);
    const top = height - h;

    city.fillStyle = "#12062a";
    city.fillRect(x, top, w, h);
    city.fillStyle = "rgba(177, 140, 255, 0.4)";
    city.fillRect(x, top, w, 1);

    for (let wy = top + 5; wy < height - 4; wy += 6) {
      for (let wx = x + 3; wx < x + w - 3; wx += 5) {
        if (rand() < 0.22) {
          city.fillStyle = rand() < 0.6 ? "rgba(94, 224, 255, 0.75)" : "rgba(255, 79, 163, 0.75)";
          city.fillRect(wx, wy, 2, 2);
        }
      }
    }
    x += w + (rand() < 0.3 ? unit * 0.01 : 0);
  }

  // estrelas grandes que piscam
  const sparkles = Array.from({ length: 8 }, () => ({
    x: rand() * width,
    y: rand() * height * 0.45,
    size: 3 + rand() * 4,
    phase: rand() * 6,
  }));

  const easeOut = (p) => 1 - Math.pow(1 - p, 3);
  const clamp01 = (v) => Math.min(Math.max(v, 0), 1);

  const END = 1.5; // duração total (s)
  const FADE = 0.4; // últimos segundos: tudo some e revela o site

  function draw(t) {
    ctx.drawImage(skyLayer, 0, 0, width, height);

    ctx.fillStyle = "#ffffff";
    for (const s of sparkles) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 4 + s.phase));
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

    // cidade sobe nos primeiros 0,6s
    const rise = (1 - easeOut(clamp01(t / 0.6))) * height * 0.35;
    ctx.drawImage(cityLayer, 0, rise, width, height);

    const p = clamp01((t - (END - FADE)) / FADE);
    intro.style.opacity = String(1 - p * p);
    return t < END;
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

// ===== Efeitos 3D =====
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

if (!reduceMotion && finePointer) {
  // cards inclinam seguindo o mouse, com um reflexo de luz
  document.querySelectorAll(".card, .skill-group, .edu-card, .about__stats li").forEach((el) => {
    el.classList.add("tilt");
    const max = el.matches(".about__stats li") ? 14 : 9;

    el.addEventListener("pointermove", (e) => {
      if (el.classList.contains("reveal") && !el.classList.contains("visible")) return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.transition = "transform 0.12s ease-out, border-color 0.25s, box-shadow 0.25s";
      el.style.transform = `perspective(900px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg) translateY(-6px)`;
      el.style.setProperty("--mx", `${px * 100}%`);
      el.style.setProperty("--my", `${py * 100}%`);
    });

    el.addEventListener("pointerleave", () => {
      el.style.transition = "transform 0.5s ease, border-color 0.25s, box-shadow 0.25s";
      el.style.transform = "";
    });
  });

  // janela de código gira seguindo o mouse no topo da página
  const hero = document.querySelector(".hero");
  const heroCode = document.querySelector(".hero__code");
  if (hero && heroCode) {
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      heroCode.style.transform = `perspective(1000px) rotateY(${-14 + px * 18}deg) rotateX(${6 - py * 12}deg)`;
    });
    hero.addEventListener("pointerleave", () => {
      heroCode.style.transform = "";
    });
  }
}
