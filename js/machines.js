(function () {
  const { escapeHtml, showError, clearError, number } = window.AE2UI;

  function render(container) {
    container.innerHTML = `
      <section class="tool-intro">
        <div><p class="eyebrow">PRODUKTIONSPLANUNG</p><h2>Maschinen-Rechner</h2><p>Berechne die Zahl gleichartiger Maschinen für eine gewünschte Produktionsrate.</p></div>
      </section>
      <p class="notice" data-note></p>
      <section class="tool-panel">
        <form id="machine-form" class="form-grid">
          <label>Produkt<input name="product" type="text" maxlength="80" value="Planungsprodukt" required></label>
          <label>Zielmenge pro Minute<input name="target" type="number" min="0.01" step="any" value="10" required></label>
          <label>Maschinentyp<select name="machine" required></select></label>
          <button class="primary-button" type="submit">Maschinenbedarf berechnen</button>
        </form>
        <p class="form-error" data-error hidden></p>
      </section>
      <section id="machine-result" class="result-grid" aria-live="polite"></section>`;

    const form = container.querySelector("#machine-form");
    const results = container.querySelector("#machine-result");
    let machines;

    try {
      const saved = window.AE2State.read("machines", { product: "Planungsprodukt", target: 10, machine: "" });
      form.elements.product.value = saved.product;
      form.elements.target.value = saved.target;
    } catch (error) {
      showError(container, error.message);
    }

    window.AE2Data.load().then(data => {
      machines = data.machines || [];
      if (!machines.length || machines.some(machine =>
        !Number.isFinite(machine.outputPerMinute) || machine.outputPerMinute <= 0
      )) {
        throw new Error("Hinterlege gültige Maschinenraten in data/catalog.json.");
      }
      if (data.dataNote) {
        container.querySelector("[data-note]").textContent = data.dataNote;
      } else {
        container.querySelector("[data-note]").hidden = true;
      }
      form.elements.machine.innerHTML = machines.map(machine =>
        `<option value="${escapeHtml(machine.id)}">${escapeHtml(machine.name)} · ${number(machine.outputPerMinute)} / min</option>`
      ).join("");
      const saved = window.AE2State.read("machines", { product: "Planungsprodukt", target: 10, machine: "" });
      if (machines.some(machine => machine.id === saved.machine)) form.elements.machine.value = saved.machine;
      form.addEventListener("submit", calculate);
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    }).catch(error => showError(container, error.message));

    function calculate(event) {
      event.preventDefault();
      clearError(container);
      const product = form.elements.product.value.trim();
      const target = Number(form.elements.target.value);
      if (!product) return showError(container, "Gib einen Produktnamen ein.");
      if (!Number.isFinite(target) || target <= 0) return showError(container, "Die Zielmenge muss eine Zahl größer als 0 sein.");
      const machine = machines.find(item => item.id === form.elements.machine.value);
      if (!machine) return showError(container, "Wähle einen verfügbaren Maschinentyp aus.");
      const count = Math.ceil(target / machine.outputPerMinute);
      const capacity = count * machine.outputPerMinute;
      if (!Number.isSafeInteger(count) || !Number.isFinite(capacity)) {
        return showError(container, "Die Zielmenge liegt außerhalb des unterstützten Zahlenbereichs.");
      }
      results.innerHTML = `
        <section class="tool-panel"><h3>${escapeHtml(product)}</h3><ul class="result-list">
          <li><span>Benötigte Maschinen</span><strong>${number(count)}</strong></li>
          <li><span>Gesamtkapazität pro Minute</span><strong>${number(capacity)}</strong></li>
          <li><span>Ungenutzte Kapazität pro Minute</span><strong>${number(capacity - target)}</strong></li>
          <li><span>Auslastung</span><strong>${number(target / capacity * 100)} %</strong></li>
        </ul></section>`;
      window.AE2State.write("machines", { product, target, machine: machine.id });
    }
  }

  window.AE2Modules = window.AE2Modules || {};
  window.AE2Modules.machines = { render };
})();
