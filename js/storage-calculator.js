(function () {
  const { escapeHtml, showError, clearError, number } = window.AE2UI;

  function render(container) {
    container.innerHTML = `
      <section class="tool-intro">
        <div><p class="eyebrow">KAPAZITÄTSPLANUNG</p><h2>Speicher-Rechner</h2><p>Schätze getrennt, wie viele Medien du für Items und Flüssigkeiten benötigst.</p></div>
      </section>
      <p class="notice" data-note></p>
      <section class="tool-panel">
        <form id="storage-form" class="form-grid">
          <label>Item-Menge<input name="items" type="number" min="0" step="1" value="1" required></label>
          <label>Unterschiedliche Item-Typen<input name="itemTypes" type="number" min="0" step="1" value="0" required><small>Maximal 63 unterschiedliche Typen pro Zelle.</small></label>
          <label>Flüssigkeitsmenge<input name="fluids" type="number" min="0" step="1" value="0" required></label>
          <label>Speichermedium<select name="option" required></select></label>
          <button class="primary-button" type="submit">Speicherbedarf berechnen</button>
        </form>
        <p class="form-error" data-error hidden></p>
      </section>
      <section id="storage-result" class="result-grid" aria-live="polite"></section>`;

    const form = container.querySelector("#storage-form");
    const results = container.querySelector("#storage-result");
    let options;

    try {
      const saved = window.AE2State.read("storage", { items: 1, itemTypes: 0, fluids: 0, option: "" });
      form.elements.items.value = saved.items;
      form.elements.itemTypes.value = saved.itemTypes ?? 0;
      form.elements.fluids.value = saved.fluids;
    } catch (error) {
      showError(container, error.message);
    }

    window.AE2Data.load().then(data => {
      options = data.storageOptions || [];
      if (!options.length || options.some(option =>
        !Number.isSafeInteger(option.itemCapacity) || option.itemCapacity < 1 ||
        !Number.isSafeInteger(option.fluidCapacity) || option.fluidCapacity < 1
      )) {
        throw new Error("Hinterlege gültige Item- und Flüssigkeitskapazitäten in data/catalog.json.");
      }
      if (data.dataNote) {
        container.querySelector("[data-note]").textContent = data.dataNote;
      } else {
        container.querySelector("[data-note]").hidden = true;
      }
      form.elements.option.innerHTML = options.map(option =>
        `<option value="${escapeHtml(option.id)}">${escapeHtml(option.name)} · ${number(option.itemCapacity)} Items / ${number(option.fluidCapacity)} Flüssigkeit</option>`
      ).join("");
      const saved = window.AE2State.read("storage", { items: 1, itemTypes: 0, fluids: 0, option: "" });
      if (options.some(option => option.id === saved.option)) form.elements.option.value = saved.option;
      form.addEventListener("submit", calculate);
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    }).catch(error => showError(container, error.message));

    function calculate(event) {
      event.preventDefault();
      clearError(container);
      const itemCount = Number(form.elements.items.value);
      const itemTypeCount = Number(form.elements.itemTypes.value);
      const fluidCount = Number(form.elements.fluids.value);
      if (form.elements.items.value.trim() === "" ||
          form.elements.itemTypes.value.trim() === "" ||
          form.elements.fluids.value.trim() === "" ||
          !Number.isSafeInteger(itemCount) || itemCount < 0 ||
          !Number.isSafeInteger(itemTypeCount) || itemTypeCount < 0 || itemTypeCount > itemCount ||
          !Number.isSafeInteger(fluidCount) || fluidCount < 0 ||
          (itemCount === 0 && fluidCount === 0)) {
        return showError(container, "Gib gültige ganze Mengen ab 0 ein. Item-Typen dürfen die Item-Menge nicht übersteigen; mindestens eine Item- oder Flüssigkeitsmenge muss größer als 0 sein.");
      }
      const option = options.find(item => item.id === form.elements.option.value);
      if (!option) return showError(container, "Wähle ein verfügbares Speichermedium aus.");
      const itemMediaByQuantity = Math.ceil(itemCount / option.itemCapacity);
      const itemMediaByTypes = Math.ceil(itemTypeCount / 63);
      const itemMedia = Math.max(itemMediaByQuantity, itemMediaByTypes);
      const fluidMedia = Math.ceil(fluidCount / option.fluidCapacity);
      const itemSpare = itemMedia * option.itemCapacity - itemCount;
      const fluidSpare = fluidMedia * option.fluidCapacity - fluidCount;
      results.innerHTML = `
        <section class="tool-panel"><h3>Item-Speicher</h3><ul class="result-list">
          <li><span>Benötigte Item-Zellen insgesamt</span><strong>${number(itemMedia)}</strong></li>
          <li><span>Mindestanzahl wegen Item-Menge</span><strong>${number(itemMediaByQuantity)}</strong></li>
          <li><span>Mindestanzahl wegen Item-Typen (63 pro Zelle)</span><strong>${number(itemMediaByTypes)}</strong></li>
          <li><span>Freie Item-Kapazität</span><strong>${number(itemSpare)}</strong></li>
        </ul></section>
        <section class="tool-panel"><h3>Flüssigkeitsspeicher</h3><ul class="result-list">
          <li><span>Benötigte Medien</span><strong>${number(fluidMedia)}</strong></li>
          <li><span>Freie Kapazität</span><strong>${number(fluidSpare)}</strong></li>
        </ul></section>`;
      window.AE2State.write("storage", { items: itemCount, itemTypes: itemTypeCount, fluids: fluidCount, option: option.id });
    }
  }

  window.AE2Modules = window.AE2Modules || {};
  window.AE2Modules.storage = { render };
})();
