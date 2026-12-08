
const commandGrid = document.getElementById("commandGrid");
const searchInput = document.getElementById("commandSearch");
const filters = document.getElementById("commandFilters");

let commands = [];
let activeFilter = "all";
let revealObserver = null;

// SCROLL ANIMATIONS

function setupScrollAnimations() {
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (reducedMotion || !("IntersectionObserver" in window)) return;

  document.body.classList.add("scroll-animations");

  revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;

      entry.target.classList.add("visible");
      revealObserver.unobserve(entry.target);
    });
  }, {
    threshold: 0.12,
    rootMargin: "0px 0px -40px 0px"
  });

  applyScrollReveals();
}

function applyScrollReveals() {
  if (!revealObserver) return;

  const selectors = [
    ".trust-strip",
    ".section-intro",
    ".feature-card",
    ".security-copy",
    ".security-preview",
    ".command-toolbar",
    ".command-card",
    ".directory-note",
    ".faq-item",
    ".final-cta",
    ".footer"
  ];

  document.querySelectorAll(selectors.join(",")).forEach(element => {
    if (element.classList.contains("reveal")) return;

    element.classList.add("reveal");

    if (
      element.classList.contains("feature-card") ||
      element.classList.contains("command-card") ||
      element.classList.contains("faq-item")
    ) {
      const siblings = Array.from(element.parentElement.children);
      const position = siblings.indexOf(element);

      element.style.setProperty(
        "--reveal-delay",
        `${(position % 4) * 100}ms`
      );
    } else {
      element.style.setProperty("--reveal-delay", "0ms");
    }

    revealObserver.observe(element);
  });
}

// MOBILE NAVIGATION

function setupMobileNavigation() {
  const menuToggle = document.getElementById("menuToggle");
  const primaryNav = document.getElementById("primaryNav");

  if (!menuToggle || !primaryNav) return;

  function closeMenu() {
    primaryNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
  }

  menuToggle.addEventListener("click", () => {
    const isOpen = primaryNav.classList.toggle("open");

    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute(
      "aria-label",
      isOpen ? "Close navigation" : "Open navigation"
    );
  });

  primaryNav.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("click", event => {
    if (
      !primaryNav.contains(event.target) &&
      !menuToggle.contains(event.target)
    ) {
      closeMenu();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 700) closeMenu();
  });
}

// COMMAND DIRECTORY

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function renderCommands() {
  if (!commandGrid) return;

  const search = searchInput
    ? searchInput.value.trim().toLowerCase()
    : "";

  const results = commands.filter(command => {
    const searchable = [
      command.name,
      command.aliases,
      command.usage,
      command.category,
      command.description
    ].flat().join(" ").toLowerCase();

    const matchesSearch = searchable.includes(search);

    const matchesCategory =
      activeFilter === "all" ||
      String(command.category || "other").toLowerCase() ===
        activeFilter.toLowerCase();

    return matchesSearch && matchesCategory;
  });

  if (!results.length) {
    commandGrid.innerHTML =
      '<div class="empty-state">No commands found. Try another search.</div>';
    return;
  }

  commandGrid.innerHTML = results.map(command => {
    const aliases = Array.isArray(command.aliases)
      ? command.aliases.join(", ")
      : command.aliases;

    return `
      <article class="command-card">
        <code>${escapeHTML(command.usage || "," + command.name)}</code>
        <p>${escapeHTML(command.description || "No description available.")}</p>
        ${aliases ? `<p class="command-aliases">Aliases: ${escapeHTML(aliases)}</p>` : ""}
        <span class="command-category">
          ${escapeHTML(command.category || "Other")}
        </span>
      </article>
    `;
  }).join("");

  applyScrollReveals();
}

async function loadCommands() {
  if (!commandGrid) return;

  try {
    const response = await fetch("./commands.json", {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("Could not load commands.");
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("Invalid command list.");
    }

    commands = data;
    renderCommands();
  } catch (error) {
    commandGrid.innerHTML =
      '<div class="empty-state">Unable to load commands right now.</div>';

    console.error("Jurukai command directory:", error);
  }
}

if (searchInput) {
  searchInput.addEventListener("input", renderCommands);
}

if (filters) {
  filters.addEventListener("click", event => {
    const button = event.target.closest("button[data-filter]");
    if (!button) return;

    activeFilter = button.dataset.filter || "all";

    filters.querySelectorAll("button[data-filter]").forEach(filter => {
      filter.classList.toggle("active", filter === button);
    });

    renderCommands();
  });
}

// GLOWING PARTICLE BACKGROUND

function startParticles() {
  const canvas = document.getElementById("particles");
  if (!canvas) return;

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (reducedMotion) return;

  const isMobile = window.innerWidth <= 700;

  const colors = [
    { r: 9, g: 28, b: 75, glow: 12 },
    { r: 38, g: 112, b: 230, glow: 17 },
    { r: 235, g: 246, b: 255, glow: 19 }
  ];

  let width = 0;
  let height = 0;
  let particles = [];
  let animationFrame = null;
  let lastFrame = 0;

  const frameInterval = isMobile ? 1000 / 24 : 1000 / 30;
  const connectionDistance = isMobile ? 105 : 115;
  const connectionDistanceSquared =
    connectionDistance * connectionDistance;

  function createParticle() {
    const color = colors[
      Math.floor(Math.random() * colors.length)
    ];

    return {
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 1.5 + 0.7,
      vx: (Math.random() - 0.5) * (isMobile ? 0.28 : 0.4),
      vy: (Math.random() - 0.5) * (isMobile ? 0.28 : 0.4),
      opacity: Math.random() * 0.4 + 0.3,
      color
    };
  }

  function drawParticles() {
    ctx.clearRect(0, 0, width, height);

    // Move particles slowly across the screen.
    for (const particle of particles) {
      particle.x += particle.vx;
      particle.y += particle.vy;

      if (particle.x < -5) particle.x = width + 5;
      if (particle.x > width + 5) particle.x = -5;
      if (particle.y < -5) particle.y = height + 5;
      if (particle.y > height + 5) particle.y = -5;
    }

    // Draw subtle connections between nearby particles.
    ctx.lineWidth = 0.7;
    ctx.shadowBlur = 0;

    for (let i = 0; i < particles.length; i++) {
      const a = particles[i];

      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const distanceSquared = dx * dx + dy * dy;

        if (distanceSquared < connectionDistanceSquared) {
          const opacity =
            (1 - distanceSquared / connectionDistanceSquared) * 0.13;

          ctx.strokeStyle =
            `rgba(85, 155, 235, ${opacity})`;

          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // Draw glowing particles.
    for (const particle of particles) {
      const { r, g, b, glow } = particle.color;

      ctx.beginPath();
      ctx.arc(
        particle.x,
        particle.y,
        particle.size,
        0,
        Math.PI * 2
      );

      ctx.fillStyle =
        `rgba(${r}, ${g}, ${b}, ${particle.opacity})`;

      ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 0.9)`;
      ctx.shadowBlur = glow;

      ctx.fill();
    }

    ctx.shadowBlur = 0;
  }

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;

    const pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      isMobile ? 1.25 : 1.5
    );

    canvas.width = Math.floor(width * pixelRatio);
    canvas.height = Math.floor(height * pixelRatio);

    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const count = isMobile
      ? 32
      : Math.min(48, Math.max(24, Math.floor(
          (width * height) / 22000
        )));

    particles = Array.from(
      { length: count },
      createParticle
    );

    drawParticles();
  }

  function animate(timestamp) {
    if (timestamp - lastFrame >= frameInterval) {
      drawParticles();
      lastFrame = timestamp;
    }

    animationFrame = requestAnimationFrame(animate);
  }

  function stopAnimation() {
    if (animationFrame !== null) {
      cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
  }

  function startAnimationLoop() {
    if (document.hidden || animationFrame !== null) return;

    lastFrame = 0;
    animationFrame = requestAnimationFrame(animate);
  }

  resizeCanvas();
  startAnimationLoop();

  window.addEventListener("resize", resizeCanvas);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopAnimation();
    } else {
      startAnimationLoop();
    }
  });
}

// START

setupMobileNavigation();
setupScrollAnimations();
loadCommands();
startParticles();
