(function () {
  const tools = [
    { id: "crafting", title: "Rezept-Rechner", description: "Materialbedarf für Rezepte und Crafting-Ketten ermitteln.", icon: "⚒", ready: false },
    { id: "channels", title: "Kanalplanung", description: "Kanäle und P2P-Tunnel für dein Netzwerk planen.", icon: "⌘", ready: false },
    { id: "storage", title: "Speicher-Rechner", description: "Item- und Flüssigkeitsspeicher dimensionieren.", icon: "▤", ready: false },
    { id: "patterns", title: "Pattern-Planer", description: "Patterns und ihre Ein-/Ausgänge übersichtlich verwalten.", icon: "▦", ready: false },
    { id: "machines", title: "Maschinen-Rechner", description: "Maschinenbedarf für deine Produktionsziele berechnen.", icon: "⚙", ready: false },
    { id: "cpu", title: "Crafting-CPU", description: "CPU-Komponenten für parallele Aufträge abschätzen.", icon: "▣", ready: false },
    { id: "energy", title: "Energie-Rechner", description: "Leistungsbedarf anhand der hinterlegten Geräte planen.", icon: "ϟ", ready: false },
    { id: "layout", title: "Layout-Planer", description: "Ein Netzwerk-Layout schrittweise zusammenstellen.", icon: "▧", ready: false }
  ];
  const nav = document.getElementById("main-nav");
  const content = document.getElementById("app-content");
  const title = document.getElementById("page-title");
  const sidebar = document.querySelector(".sidebar");
  const menuToggle = document.getElementById("menu-toggle");

  function showHome() {
    title.textContent = "Übersicht";
    nav.innerHTML = `<a class="nav-link" href="#home" aria-current="page"><span class="nav-icon">⌂</span>Übersicht</a>` +
      tools.map(tool => `<a class="nav-link" href="#${tool.id}"><span class="nav-icon">${tool.icon}</span>${tool.title}</a>`).join("");
    content.innerHTML = `
      <section class="welcome-card">
        <h2>Plane dein AE2-Netzwerk mit Überblick.</h2>
        <p>Materialien, Kanäle, Speicher und Energie an einem Ort. Deine Planung bleibt lokal in diesem Browser und benötigt keinen Server.</p>
      </section>
      <div class="section-heading"><h2>Deine Werkzeuge</h2><p>Wähle einen Rechner, um loszulegen</p></div>
      <div class="tool-grid">${tools.map(tool => `
        <a class="tool-card tool-card-link" href="#${tool.id}">
          <span class="tool-card-icon" aria-hidden="true">${tool.icon}</span>
          <h3>${tool.title}</h3>
          <p>${tool.description}</p>
        </a>`).join("")}
      </div>`;
  }

  function navigate() {
    sidebar.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    const id = location.hash.slice(1) || "home";
    if (id === "home") return showHome();
    const tool = tools.find(item => item.id === id);
    if (!tool) {
      location.hash = "home";
      return;
    }
    title.textContent = tool.title;
    nav.innerHTML = `<a class="nav-link" href="#home"><span class="nav-icon">⌂</span>Übersicht</a>` +
      tools.map(item => `<a class="nav-link" href="#${item.id}" ${item.id === id ? 'aria-current="page"' : ""}><span class="nav-icon">${item.icon}</span>${item.title}</a>`).join("");
    const module = window.AE2Modules && window.AE2Modules[id];
    if (module) module.render(content);
    else content.innerHTML = `<div class="empty-state"><strong>${tool.title}</strong><p>Dieses Werkzeug wird gerade vorbereitet.</p></div>`;
  }

  menuToggle.addEventListener("click", () => {
    const open = sidebar.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });
  window.addEventListener("hashchange", navigate);
  navigate();
})();
