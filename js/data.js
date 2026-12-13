(function () {
  const fallback = window.AE2_EMBEDDED_DATA;

  async function load() {
    if (location.protocol === "file:") return JSON.parse(JSON.stringify(fallback));
    try {
      const response = await fetch("data/catalog.json", { cache: "no-store" });
      if (!response.ok) throw new Error("Die Datendatei konnte nicht geladen werden.");
      return await response.json();
    } catch (error) {
      console.error("Daten konnten nicht geladen werden:", error);
      throw new Error("Die AE2-Daten konnten nicht geladen werden. Prüfe data/catalog.json und lade die Seite neu.");
    }
  }

  window.AE2Data = { load };
})();
