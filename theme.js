(() => {
  const storageKey = "eaglerwin-color-theme";
  const themes = [
    { name: "Amber", id: "" },
    { name: "Tidal", id: "tidal" },
    { name: "Orchid", id: "orchid" },
    { name: "Verdant", id: "verdant" }
  ];
  let activeTheme = 0;

  function applyTheme(index) {
    activeTheme = index;
    const theme = themes[activeTheme];
    if (theme.id) document.documentElement.dataset.theme = theme.id;
    else delete document.documentElement.dataset.theme;

    const label = document.querySelector("#theme-name");
    const button = document.querySelector("#theme-switch");
    if (label) label.textContent = theme.name;
    if (button) button.setAttribute("aria-label", `Color scheme: ${theme.name}. Activate to change the color scheme.`);
    window.dispatchEvent(new Event("site-theme-change"));
  }

  try {
    const savedTheme = window.localStorage.getItem(storageKey);
    const savedIndex = themes.findIndex(theme => theme.id === savedTheme);
    if (savedIndex >= 0) activeTheme = savedIndex;
  } catch (error) {
    console.warn("Color scheme preference could not be loaded.", error);
  }
  applyTheme(activeTheme);

  function createSwitch() {
    if (document.querySelector("#theme-switch")) return;

    const button = document.createElement("button");
    button.className = "theme-switch";
    button.id = "theme-switch";
    button.type = "button";
    button.title = "Change color scheme";
    button.setAttribute("aria-label", `Color scheme: ${themes[activeTheme].name}. Activate to change the color scheme.`);
    button.innerHTML = '<span class="theme-swatches" aria-hidden="true"><span class="theme-swatch theme-swatch--primary"></span><span class="theme-swatch theme-swatch--secondary"></span></span><span id="theme-name" aria-live="polite"></span><span class="theme-switch-icon" aria-hidden="true">↻</span>';
    button.querySelector("#theme-name").textContent = themes[activeTheme].name;
    button.addEventListener("click", () => {
      const nextIndex = (activeTheme + 1) % themes.length;
      applyTheme(nextIndex);
      try {
        window.localStorage.setItem(storageKey, themes[nextIndex].id);
      } catch (error) {
        console.warn("Color scheme preference could not be saved.", error);
      }
    });
    document.body.append(button);
  }

  function initializeStickyHeader() {
    const header = document.querySelector(".topbar");
    if (!header) return;

    const updateHeader = () => {
      const expandedHeight = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--topbar-expanded-height")) || header.getBoundingClientRect().height;
      const compactHeight = 58;
      const isCompact = header.classList.contains("is-scrolled");
      const scrollRange = document.documentElement.scrollHeight - window.innerHeight;
      const expandedScrollRange = scrollRange + (isCompact ? expandedHeight - header.getBoundingClientRect().height : 0);
      const hasRoomToCompact = expandedScrollRange > 24 + expandedHeight - compactHeight;
      header.classList.toggle("is-scrolled", hasRoomToCompact && window.scrollY > 24);
    };

    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    window.addEventListener("resize", updateHeader);
    window.addEventListener("load", updateHeader, { once: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      createSwitch();
      initializeStickyHeader();
    }, { once: true });
  } else {
    createSwitch();
    initializeStickyHeader();
  }

  window.addEventListener("storage", event => {
    if (event.key !== storageKey) return;
    const index = themes.findIndex(theme => theme.id === event.newValue);
    if (index >= 0) applyTheme(index);
  });
})();
