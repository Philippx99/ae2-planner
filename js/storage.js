(function () {
  function read(key, fallback) {
    const stored = localStorage.getItem(`ae2-planner:${key}`);
    if (stored === null) return JSON.parse(JSON.stringify(fallback));
    try {
      return JSON.parse(stored);
    } catch (error) {
      console.error(`Gespeicherte Daten für „${key}“ sind ungültig:`, error);
      throw new Error("Gespeicherte Planungsdaten sind beschädigt. Lösche den betroffenen Eintrag im Browser-Speicher und lade die Seite neu.");
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(`ae2-planner:${key}`, JSON.stringify(value));
    } catch (error) {
      console.error(`Daten für „${key}“ konnten nicht gespeichert werden:`, error);
      throw new Error("Die Änderung konnte nicht im Browser gespeichert werden. Prüfe, ob der lokale Speicher verfügbar ist.");
    }
  }

  window.AE2State = { read, write };
})();
