// ===== Tema claro/escuro (lembra a escolha do visitante) =====
const root = document.documentElement;
const themeToggle = document.getElementById("themeToggle");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function getSaved(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // sem armazenamento disponível: só não lembra a escolha
  }
}

const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
root.dataset.theme = getSaved("theme") || (prefersLight ? "light" : "dark");

themeToggle.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  save("theme", next);
});

// ===== Abertura: céu estrelado e cidade em preto e branco, com o logo aparecendo =====
function playIntro() {
  // quem prefere menos animação vê a página direto
  if (reduceMotion) {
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
    c.style.width = `${width}px`;
    c.style.height = `${height}px`;
    const context = c.getContext("2d");
    context.scale(dpr, dpr);
    return [c, context];
  };
  const [canvas, ctx] = makeCanvas();
  intro.appendChild(canvas);

  const logo = document.createElement("div");
  logo.className = "intro__logo";
  logo.innerHTML = "tfabri<span>*</span>";
  intro.appendChild(logo);

  // números "aleatórios" fixos: a cidade sai sempre igual
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  // céu com estrelas (desenhado uma vez só)
  const [skyLayer, sky] = makeCanvas();
  sky.fillStyle = "#050505";
  sky.fillRect(0, 0, width, height);
  sky.fillStyle = "#ffffff";
  for (let i = 0; i < Math.round((width * height) / 5000); i++) {
    sky.globalAlpha = 0.15 + rand() * 0.6;
    sky.beginPath();
    sky.arc(rand() * width, rand() * height * 0.8, 0.4 + rand() * 1, 0, Math.PI * 2);
    sky.fill();
  }
  sky.globalAlpha = 1;

  // cidade (desenhada uma vez só; na animação ela sobe da borda de baixo)
  const [cityLayer, city] = makeCanvas();
  let x = -10;
  while (x < width + 10) {
    const w = unit * (0.035 + rand() * 0.05);
    const edge = Math.abs(x + w / 2 - width / 2) / (width / 2); // 0 no centro, 1 nas bordas
    const h = height * (0.08 + rand() * 0.1 + edge * edge * 0.25);
    const top = height - h;

    city.fillStyle = "#0d0d0d";
    city.fillRect(x, top, w, h);
    city.fillStyle = "rgba(255, 255, 255, 0.35)";
    city.fillRect(x, top, w, 1);
    city.fillRect(x, top, 1, h);

    for (let wy = top + 6; wy < height - 4; wy += 7) {
      for (let wx = x + 4; wx < x + w - 3; wx += 6) {
        if (rand() < 0.18) {
          city.fillStyle = rand() < 0.8 ? "rgba(255, 255, 255, 0.55)" : "rgba(255, 106, 43, 0.85)";
          city.fillRect(wx, wy, 2, 2);
        }
      }
    }
    x += w + (rand() < 0.3 ? unit * 0.012 : 0);
  }

  const easeOut = (p) => 1 - Math.pow(1 - p, 3);
  const clamp01 = (v) => Math.min(Math.max(v, 0), 1);

  const END = 1.5; // duração total (s)
  const FADE = 0.4; // últimos segundos: tudo some e revela o site

  function draw(t) {
    ctx.drawImage(skyLayer, 0, 0, width, height);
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
        goToHash();
      }
    }
    requestAnimationFrame(frame);
  });
}

// link com #seção: garante que a página abre na seção certa depois da abertura
function goToHash() {
  const target = location.hash && document.getElementById(location.hash.slice(1));
  if (target) target.scrollIntoView({ behavior: "instant" });
}

playIntro();
if (reduceMotion) goToHash();

// ===== Figuras 3D em arame (desenhadas em canvas) =====
const TAU = Math.PI * 2;

// círculo como lista de pontos 3D; fn recebe o ângulo e devolve [x, y, z]
function ring(fn, steps = 72) {
  const pts = [];
  for (let i = 0; i <= steps; i++) pts.push(fn((i / steps) * TAU));
  return pts;
}

const rotX = ([x, y, z], a) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];

function edges(verts, pairs) {
  return pairs.map(([a, b]) => [verts[a], verts[b]]);
}

// cada figura é uma lista de linhas (cada linha é uma lista de pontos), dentro de uma esfera de raio 1
const SHAPES = {
  globe() {
    const lines = [];
    for (const lat of [-60, -30, 0, 30, 60]) {
      const r = Math.cos((lat * Math.PI) / 180);
      const y = Math.sin((lat * Math.PI) / 180);
      lines.push(ring((a) => [r * Math.cos(a), y, r * Math.sin(a)]));
    }
    for (let k = 0; k < 6; k++) {
      const p = (k * Math.PI) / 6;
      lines.push(ring((a) => [Math.cos(a) * Math.cos(p), Math.sin(a), Math.cos(a) * Math.sin(p)]));
    }
    return lines;
  },
  rings() {
    return [0.9, -0.9].map((tilt) => ring((a) => rotX([Math.cos(a), 0, Math.sin(a)], tilt)));
  },
  cube() {
    const s = 0.6;
    const v = [];
    for (const x of [-s, s]) for (const y of [-s, s]) for (const z of [-s, s]) v.push([x, y, z]);
    return edges(v, [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]);
  },
  target() {
    return [1, 0.8, 0.6, 0.4, 0.2].map((r) => ring((a) => [r * Math.cos(a), r * Math.sin(a), 0]));
  },
  octa() {
    const v = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    const pairs = [];
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (Math.floor(i / 2) !== Math.floor(j / 2)) pairs.push([i, j]);
    return edges(v, pairs);
  },
  torus() {
    const R = 0.68;
    const r = 0.3;
    const lines = [];
    for (let k = 0; k < 14; k++) {
      const u = (k / 14) * TAU;
      lines.push(ring((v) => [(R + r * Math.cos(v)) * Math.cos(u), r * Math.sin(v), (R + r * Math.cos(v)) * Math.sin(u)], 36));
    }
    for (const v of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      lines.push(ring((u) => [(R + r * Math.cos(v)) * Math.cos(u), r * Math.sin(v), (R + r * Math.cos(v)) * Math.sin(u)]));
    }
    return lines;
  },
  pyramid() {
    const v = [[-0.75, -0.55, -0.75], [0.75, -0.55, -0.75], [0.75, -0.55, 0.75], [-0.75, -0.55, 0.75], [0, 0.95, 0]];
    return edges(v, [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [1, 4], [2, 4], [3, 4]]);
  },
};

const wires = [...document.querySelectorAll("canvas.wire")].map((canvas) => ({
  canvas,
  ctx: canvas.getContext("2d"),
  lines: (SHAPES[canvas.dataset.shape] || SHAPES.globe)(),
  speed: parseFloat(canvas.dataset.speed || "0.6"),
  offset: Math.random() * TAU,
  visible: false,
  w: 0,
  h: 0,
}));

function sizeWire(wire) {
  const dpr = window.devicePixelRatio || 1;
  const rect = wire.canvas.getBoundingClientRect();
  wire.w = rect.width;
  wire.h = rect.height;
  wire.canvas.width = Math.max(1, Math.round(rect.width * dpr));
  wire.canvas.height = Math.max(1, Math.round(rect.height * dpr));
  wire.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawWire(wire, t, color) {
  const { ctx, w, h } = wire;
  if (!w || !h) return;
  ctx.clearRect(0, 0, w, h);

  const ay = wire.offset + t * wire.speed;
  const ax = 0.45 + Math.sin(t * 0.4 + wire.offset) * 0.15;
  const cy = Math.cos(ay), sy = Math.sin(ay);
  const cx = Math.cos(ax), sx = Math.sin(ax);
  const radius = Math.min(w, h) * 0.4;
  const cam = 3.2;

  // linhas da frente mais fortes, as de trás mais fracas (4 níveis de opacidade)
  const buckets = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];

  for (const line of wire.lines) {
    let prev = null;
    for (const [x0, y0, z0] of line) {
      const x1 = x0 * cy + z0 * sy;
      const z1 = -x0 * sy + z0 * cy;
      const y2 = y0 * cx - z1 * sx;
      const z2 = y0 * sx + z1 * cx;
      const k = cam / (cam - z2);
      const point = [w / 2 + x1 * k * radius, h / 2 - y2 * k * radius, z2];
      if (prev) {
        const depth = (prev[2] + point[2]) / 2; // -1 (fundo) a 1 (frente)
        const b = Math.min(3, Math.max(0, Math.floor((depth + 1) * 2)));
        buckets[b].moveTo(prev[0], prev[1]);
        buckets[b].lineTo(point[0], point[1]);
      }
      prev = point;
    }
  }

  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, Math.min(w, h) / 110);
  ctx.lineCap = "round";
  [0.18, 0.4, 0.7, 1].forEach((alpha, i) => {
    ctx.globalAlpha = alpha;
    ctx.stroke(buckets[i]);
  });
  ctx.globalAlpha = 1;
}

function wireColor() {
  return getComputedStyle(root).getPropertyValue("--text").trim() || "#fff";
}

wires.forEach(sizeWire);
window.addEventListener("resize", () => wires.forEach(sizeWire));

if (reduceMotion) {
  // figuras paradas
  const color = wireColor();
  wires.forEach((wire) => drawWire(wire, 0, color));
  themeToggle.addEventListener("click", () => wires.forEach((wire) => drawWire(wire, 0, wireColor())));
} else {
  const wireObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const wire = wires.find((wi) => wi.canvas === entry.target);
      if (wire) wire.visible = entry.isIntersecting;
    });
  });
  wires.forEach((wire) => wireObserver.observe(wire.canvas));

  const start = performance.now();
  (function loop(now) {
    const t = (now - start) / 1000;
    const color = wireColor();
    for (const wire of wires) if (wire.visible) drawWire(wire, t, color);
    requestAnimationFrame(loop);
  })(start);
}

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
    topbar: "Open to internship opportunities · data, automation and back-end",
    "nav.about": "About",
    "nav.experience": "Experience",
    "nav.projects": "Projects",
    "nav.skills": "Skills",
    "nav.education": "Education",
    "nav.cta": "Get in touch",

    "hero.l1": "From raw data",
    "hero.note": "(yes, it spins)",
    "hero.l2a": "to",
    "hero.l2b": "decisions",
    "hero.btnProjects": "See projects",
    "hero.btnCv": "Download résumé",
    "hero.side":
      "I'm <strong>Thiago Fabri</strong>, a Systems Development student in Juiz de Fora, Brazil. I organize, clean and automate data with Python, SQL and APIs to turn it into reports, dashboards and decisions.",
    "hero.know": "See my work",
    "hero.scroll": "Scroll down ↓",

    "about.title": "About me",
    "about.c1.title": "Systems Development student",
    "about.c1.text":
      "4th semester of Systems Analysis and Development at Universidade Estácio de Sá, evening classes. <span>(expected graduation: December 2027.)</span>",
    "about.c1.tag": "Estácio · 4th semester · 2027",
    "about.c2.title": "Data that becomes decisions",
    "about.c2.text":
      "I organize and clean data, build reports and dashboards and automate processes with Python, SQL, APIs and webhooks. <span>(a messy spreadsheet is just the starting point.)</span>",
    "about.c2.tag": "Python, SQL, dashboards, automation",
    "about.c3.title": "Back-end foundation",
    "about.c3.text":
      "REST APIs, databases and Java with Spring Boot. That's what I used to build a credit risk analysis system from Brazil's Federal Revenue public data. <span>(from data processing all the way to the web interface.)</span>",
    "about.c3.tag": "Java, Spring Boot, PostgreSQL",
    "about.c4.title": "Business sense",
    "about.c4.text":
      "I worked in the credit industry and saw first-hand how well-organized data and clear communication lead to better decisions. <span>(and how the lack of them gets in the way.)</span>",
    "about.c4.tag": "Credit, customer service, communication",

    "exp.title": "Experience",
    "exp.c1.title": "Freelance web developer",
    "exp.c1.text":
      "Responsive websites for local businesses: I understand each client's needs and deliver a published, ready-to-use solution. <span>(from briefing to deploy.)</span>",
    "exp.c1.tag": "Local businesses · project-based",
    "exp.c2.title": "Telemarketing agent · Cercred",
    "exp.c2.text":
      "Customer service at a credit company, answering questions and logging requests in a structured way in the system, focusing on clear communication and problem solving.",
    "exp.c2.tag": "Jun 2026 – Nov 2026",
    "exp.c3.title": "Baker assistant · Padaria Santo Antônio",
    "exp.c3.text":
      "Supported production, kept the workspace organized and controlled ingredients. <span>(that's where discipline, punctuality and teamwork come from.)</span>",
    "exp.c3.tag": "Oct 2025 – Jun 2026",

    "projects.title": "Projects",
    "projects.all": "All",
    "projects.data": "Data",
    "projects.github": "View on GitHub ↗",
    "projects.more": "All repositories",
    "status.done": "Published",
    "status.wip": "In progress",
    "status.live": "Live",
    "p1.title": "Credit risk analysis",
    "p1.text":
      "Company lookup by CNPJ (Brazilian company ID), partners and managers board and corporate links, built from Federal Revenue public data processed with Python and stored in PostgreSQL.",
    "p2.text":
      "Forum REST API with users, posts and comments, organized in layers (controller, service, repository) and DTOs, with sign-up via Spring Security.",
    "p3.title": "This portfolio",
    "p3.text": "Responsive personal website with 3D shapes drawn on canvas, light/dark theme, PT/EN language and deployment on Vercel.",
    "p4.text": "Responsive business website for an artisan coffee shop, with brand presentation, full menu and location.",

    "skills.title": "Skills",
    "skills.data": "Data & automation",
    "skills.learning": "Learning now",
    "skills.lang": "Languages & frameworks",
    "skills.backend": "Back-end & data",
    "skills.tools": "Tools & fundamentals",
    "skills.oop": "OOP",
    "skills.ds": "Data structures",
    "skills.languages": "Spoken languages",
    "skills.pt": "Portuguese · native",
    "skills.en": "English · basic (technical documentation)",

    "edu.title": "Education",
    "edu.course": "Systems Analysis and Development",
    "edu.desc": "Estácio · 4th semester · graduating Dec 2027",
    "edu.allCerts": "All certificates",

    marquee: "Data ✦ Automation ✦ Back-end ✦&nbsp;",
    "footer.quote": "Good data,<br>better decisions.",
    "footer.quoteSub": "(and one less spreadsheet to check by hand.)",
    "footer.contact": "Want to talk about data, dashboards or automation? Just send me a message.",
    "footer.find": "Find me",
    "footer.cta": "Download<br>résumé",
    "footer.top": "↑ top",
  },
};

const uiTexts = {
  pt: {
    title: "Thiago Fabri | Dados e Automação",
    copied: "E-mail copiado ✔",
    langLabel: "Switch to English",
    themeLabel: "Alternar tema claro/escuro",
    menuLabel: "Abrir menu",
    topLabel: "Voltar ao topo",
  },
  en: {
    title: "Thiago Fabri | Data & Automation",
    copied: "Email copied ✔",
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
const langToggle = document.getElementById("langToggle");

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
}

langToggle.addEventListener("click", () => {
  const next = currentLang === "pt" ? "en" : "pt";
  setLanguage(next);
  save("lang", next);
});

setLanguage(getSaved("lang") === "en" ? "en" : "pt");

// ===== Cabeçalho vira "pílula" ao rolar + barra de progresso =====
const header = document.getElementById("header");
const progress = document.getElementById("progress");

function onScroll() {
  header.classList.toggle("scrolled", window.scrollY > 120);
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
}

window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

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
  { threshold: 0.12 }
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
      card.classList.toggle("hidden", category !== "todos" && card.dataset.category !== category);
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

// ===== Cards de projeto inclinam em 3D seguindo o mouse =====
if (!reduceMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  cards.forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      if (!card.classList.contains("visible")) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      card.style.transition = "transform 0.12s ease-out, border-color 0.25s, background 0.25s";
      card.style.transform = `perspective(900px) rotateX(${-py * 6}deg) rotateY(${px * 6}deg)`;
    });
    card.addEventListener("pointerleave", () => {
      card.style.transition = "transform 0.5s ease, border-color 0.25s, background 0.25s";
      card.style.transform = "";
    });
  });
}
