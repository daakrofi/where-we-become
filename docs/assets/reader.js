(() => {
  const root = document.documentElement;
  const body = document.body;
  const tocPanel = document.getElementById("toc-panel");
  const tocToggle = document.getElementById("toc-toggle");
  const tocClose = document.getElementById("toc-close");
  const tocBackdrop = document.getElementById("toc-backdrop");
  const themeToggle = document.getElementById("theme-toggle");
  const typeSmaller = document.getElementById("type-smaller");
  const typeLarger = document.getElementById("type-larger");
  const progressBar = document.getElementById("reading-progress-bar");
  const cover = document.querySelector(".manuscript > .level1:first-child");
  const sections = [...document.querySelectorAll(".manuscript > .level1")];
  const tocLinks = [...document.querySelectorAll("#TOC a")];

  const storedTheme = localStorage.getItem("wwb-theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const initialTheme = storedTheme || (prefersDark ? "dark" : "light");
  root.dataset.theme = initialTheme;

  const storedType = localStorage.getItem("wwb-type") || "default";
  root.dataset.type = storedType;

  const updateThemeLabel = () => {
    themeToggle.textContent = root.dataset.theme === "dark" ? "Day" : "Night";
  };
  updateThemeLabel();

  themeToggle.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem("wwb-theme", root.dataset.theme);
    updateThemeLabel();
  });

  const typeOrder = ["small", "default", "large"];
  const setType = (direction) => {
    const current = typeOrder.indexOf(root.dataset.type || "default");
    const next = Math.max(0, Math.min(typeOrder.length - 1, current + direction));
    root.dataset.type = typeOrder[next];
    localStorage.setItem("wwb-type", typeOrder[next]);
  };

  typeSmaller.addEventListener("click", () => setType(-1));
  typeLarger.addEventListener("click", () => setType(1));

  const setToc = (open) => {
    tocPanel.classList.toggle("is-open", open);
    tocBackdrop.classList.toggle("is-open", open);
    body.classList.toggle("toc-open", open);
    tocToggle.setAttribute("aria-expanded", String(open));
  };

  tocToggle.addEventListener("click", () => {
    setToc(!tocPanel.classList.contains("is-open"));
  });
  tocClose.addEventListener("click", () => setToc(false));
  tocBackdrop.addEventListener("click", () => setToc(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setToc(false);
  });
  tocLinks.forEach((link) => link.addEventListener("click", () => setToc(false)));

  sections.forEach((section) => {
    const placeholder = [...section.querySelectorAll("blockquote")].find((quote) =>
      quote.textContent.includes("Production placeholder:")
    );
    if (!placeholder) return;
    placeholder.classList.add("is-placeholder");
    section.dataset.status = "pending";
    const tocLink = section.id
      ? document.querySelector(`#TOC a[href="#${CSS.escape(section.id)}"]`)
      : null;
    if (tocLink) tocLink.classList.add("is-pending");
  });

  if (cover) {
    const meta = document.createElement("div");
    meta.className = "cover-meta";
    meta.innerHTML =
      '<span>12 accepted entries</span><span>9 in production</span>' +
      '<a href="#space-is-one-of-our-authors">Begin reading</a>';
    cover.append(meta);
  }

  const updateProgress = () => {
    const available = document.documentElement.scrollHeight - window.innerHeight;
    const progress = available > 0 ? window.scrollY / available : 0;
    progressBar.style.width = `${Math.min(1, Math.max(0, progress)) * 100}%`;
  };
  updateProgress();
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0.02 }
  );
  sections.slice(1).forEach((section) => revealObserver.observe(section));

  const headingToLink = new Map();
  tocLinks.forEach((link) => {
    const id = decodeURIComponent(link.getAttribute("href").slice(1));
    const heading = document.getElementById(id);
    if (heading) headingToLink.set(heading, link);
  });

  const setCurrent = (link) => {
    tocLinks.forEach((item) => item.removeAttribute("aria-current"));
    if (link) {
      link.setAttribute("aria-current", "location");
      const panelTop = tocPanel.scrollTop;
      const panelBottom = panelTop + tocPanel.clientHeight;
      const linkTop = link.offsetTop;
      const linkBottom = linkTop + link.offsetHeight;
      if (linkTop < panelTop || linkBottom > panelBottom) {
        link.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    }
  };

  const spyObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length) setCurrent(headingToLink.get(visible[0].target));
    },
    { rootMargin: "-18% 0px -70% 0px", threshold: 0 }
  );
  headingToLink.forEach((_, heading) => spyObserver.observe(heading));
})();
