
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

  const elements = document.querySelectorAll(selectors.join(","));

  elements.forEach((element, index) => {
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

  // Animate cards after every search or filter update.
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

// PARTICLE BACKGROUND

function startParticles() {
  if (window.innerWidth <= 700) return;

  const canvas = document.getElementById("particles");
  if (!canvas) return;

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (reducedMotion) return;

  let width = 0;
  let height = 0;
  let particles = [];
  let animationFrame = null;
  let lastFrame = 0;

  const frameInterval = 1000 / 30;
  const connectionDistance = 115;
  const connectionDistanceSquared =
    connectionDistance * connectionDistance;

  function createParticle() {
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 1.2 + 0.5,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      opacity: Math.random() * 0.35 + 0.15
    };
  }

  function drawParticles() {
    ctx.clearRect(0, 0, width, height);

    for (const particle of particles) {
      particle.x += particle.vx;
      particle.y += particle.vy;

      if (particle.x < 0) particle.x = width;
      if (particle.x > width) particle.x = 0;
      if (particle.y < 0) particle.y = height;
      if (particle.y > height) particle.y = 0;
    }

    ctx.lineWidth = 0.6;

    for (let i = 0; i < particles.length; i++) {
      const a = particles[i];

      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const distanceSquared = dx * dx + dy * dy;

        if (distanceSquared < connectionDistanceSquared) {
          const opacity =
            (1 - distanceSquared / connectionDistanceSquared) * 0.12;

          ctx.strokeStyle = `rgba(85, 201, 232, ${opacity})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    for (const particle of particles) {
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(145, 223, 242, ${particle.opacity})`;
      ctx.fill();
    }
  }

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);

    canvas.width = Math.floor(width * pixelRatio);
    canvas.height = Math.floor(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const count = Math.min(
      48,
      Math.max(24, Math.floor((width * height) / 22000))
    );

    particles = Array.from({ length: count }, createParticle);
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

  function startAnimation() {
    if (document.hidden || animationFrame !== null) return;

    lastFrame = 0;
    animationFrame = requestAnimationFrame(animate);
  }

  resizeCanvas();
  startAnimation();

  window.addEventListener("resize", resizeCanvas);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopAnimation();
    else startAnimation();
  });
}

// START

setupMobileNavigation();
setupScrollAnimations();
loadCommands();
startParticles();
