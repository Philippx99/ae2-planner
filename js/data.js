(function () {
  async function load() {
    if (window.AE2Catalog) return window.AE2Catalog;
    if (location.protocol === "file:") {
      throw new Error("Das globale Katalogobjekt window.AE2Catalog wurde nicht geladen.");
    }
    try {
      const response = await fetch("data/catalog.json", { cache: "no-store" });
      if (!response.ok) throw new Error("Die Datendatei konnte nicht geladen werden.");
      return await response.json();
    } catch (error) {
      console.error("Daten konnten nicht geladen werden:", error);
      throw new Error("Die AE2-Daten konnten nicht geladen werden. Prüfe js/catalog.js und lade die Seite neu.");
    }
  }

  window.AE2Data = { load };
})();
