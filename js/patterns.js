(function () {
  const { escapeHtml, showError, clearError } = window.AE2UI;

  function render(container) {
    container.innerHTML = `
      <section class="tool-intro">
        <div><p class="eyebrow">AUTOMATION</p><h2>Pattern-Planer</h2><p>Halte Ein- und Ausgänge deiner Crafting- und Verarbeitungs-Patterns fest.</p></div>
      </section>
      <section class="tool-panel">
        <h3>Pattern hinzufügen</h3>
        <form id="pattern-form" class="pattern-form">
          <label>Name des Patterns<input name="name" type="text" maxlength="80" required></label>
          <label>Typ<select name="type"><option value="crafting">Crafting</option><option value="processing">Verarbeitung</option></select></label>
          <label>Eingänge<textarea name="inputs" rows="3" maxlength="1000" placeholder="Ein Eingang pro Zeile" required></textarea></label>
          <label>Ausgänge<textarea name="outputs" rows="3" maxlength="1000" placeholder="Ein Ausgang pro Zeile" required></textarea></label>
          <button class="primary-button" type="submit">Pattern speichern</button>
        </form>
        <p class="form-error" data-error hidden></p>
      </section>
      <section class="pattern-section">
        <div class="section-heading"><h2>Gespeicherte Patterns</h2><p id="pattern-count"></p></div>
        <div id="pattern-list" class="pattern-list"></div>
      </section>`;

    const form = container.querySelector("#pattern-form");
    const list = container.querySelector("#pattern-list");
    const count = container.querySelector("#pattern-count");
    let patterns;

    try {
      patterns = window.AE2State.read("patterns", []);
      if (!Array.isArray(patterns) || patterns.some(pattern =>
        !pattern || typeof pattern.id !== "string" || typeof pattern.name !== "string" ||
        typeof pattern.inputs !== "string" || typeof pattern.outputs !== "string"
      )) {
        throw new Error("Die gespeicherten Pattern-Daten haben ein ungültiges Format.");
      }
    } catch (error) {
      showError(container, error.message);
      patterns = [];
    }

    function renderPatterns() {
      count.textContent = `${patterns.length} ${patterns.length === 1 ? "Pattern" : "Patterns"}`;
      if (!patterns.length) {
        list.innerHTML = `<div class="empty-state">Noch keine Patterns gespeichert. Füge oben dein erstes hinzu.</div>`;
        return;
      }
      list.innerHTML = patterns.map(pattern => `
        <article class="pattern-card">
          <div class="pattern-card-heading">
            <div><span class="pattern-type">${pattern.type === "processing" ? "Verarbeitung" : "Crafting"}</span><h3>${escapeHtml(pattern.name)}</h3></div>
            <button class="icon-button remove-entry" type="button" data-delete="${escapeHtml(pattern.id)}" aria-label="Pattern ${escapeHtml(pattern.name)} löschen">×</button>
          </div>
          <div class="pattern-io">
            <div><span>Eingänge</span><p>${escapeHtml(pattern.inputs).replace(/\n/g, "<br>")}</p></div>
            <div><span>Ausgänge</span><p>${escapeHtml(pattern.outputs).replace(/\n/g, "<br>")}</p></div>
          </div>
        </article>`).join("");
    }

    function persist() {
      try {
        window.AE2State.write("patterns", patterns);
        clearError(container);
        renderPatterns();
      } catch (error) {
        showError(container, error.message);
      }
    }

    form.addEventListener("submit", event => {
      event.preventDefault();
      clearError(container);
      const name = form.elements.name.value.trim();
      const inputs = form.elements.inputs.value.trim();
      const outputs = form.elements.outputs.value.trim();
      if (!name || !inputs || !outputs) {
        return showError(container, "Gib einen Namen sowie mindestens einen Ein- und Ausgang an.");
      }
      patterns.unshift({
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        name,
        type: form.elements.type.value,
        inputs,
        outputs
      });
      form.reset();
      persist();
    });

    list.addEventListener("click", event => {
      const button = event.target.closest("[data-delete]");
      if (!button) return;
      patterns = patterns.filter(pattern => pattern.id !== button.dataset.delete);
      persist();
    });

    renderPatterns();
  }

  window.AE2Modules = window.AE2Modules || {};
  window.AE2Modules.patterns = { render };
})();
