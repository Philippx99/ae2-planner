(function () {
  const { escapeHtml, showError, clearError, number } = window.AE2UI;

  function render(container) {
    container.innerHTML = `
      <section class="tool-intro">
        <div><p class="eyebrow">LEISTUNGSPLANUNG</p><h2>Energie-Rechner</h2><p>Summiere konfigurierbare Geräteverbräuche und berücksichtige eine Reserve.</p></div>
      </section>
      <p class="notice" data-note></p>
      <section class="tool-panel">
        <h3>Verbraucher</h3>
        <div id="energy-entries" class="entry-list"></div>
        <button id="energy-add" class="secondary-button" type="button">＋ Gerät hinzufügen</button>
        <form id="energy-form" class="form-grid channel-form">
          <label>Leistungsreserve (%)<input name="margin" type="number" min="0" max="1000" step="any" value="0" required></label>
          <button class="primary-button" type="submit">Leistungsbedarf berechnen</button>
        </form>
        <p class="form-error" data-error hidden></p>
      </section>
      <section id="energy-result" class="result-grid" aria-live="polite"></section>`;

    const form = container.querySelector("#energy-form");
    const rows = container.querySelector("#energy-entries");
    const results = container.querySelector("#energy-result");
    let data;
    let state;

    try {
      state = window.AE2State.read("energy", { entries: [{ deviceId: "sample-device-a", quantity: 1 }], margin: 0 });
      if (!Array.isArray(state.entries) || state.entries.some(entry =>
        !entry || typeof entry.deviceId !== "string" || !Number.isSafeInteger(entry.quantity) || entry.quantity < 1
      ) || !Number.isFinite(state.margin) || state.margin < 0 || state.margin > 1000) {
        throw new Error("Die gespeicherte Energieplanung hat ein ungültiges Format.");
      }
      form.elements.margin.value = state.margin;
    } catch (error) {
      showError(container, error.message);
      state = { entries: [], margin: 0 };
    }

    window.AE2Data.load().then(loaded => {
      data = loaded;
      const options = data.energyDevices || [];
      if (!options.length || options.some(device => !Number.isFinite(device.powerAE) || device.powerAE < 0)) {
        throw new Error("Hinterlege gültige Geräte-Leistungswerte (powerAE) in data/catalog.json.");
      }
      if (data.dataNote) {
        container.querySelector("[data-note]").textContent = data.dataNote;
      } else {
        container.querySelector("[data-note]").hidden = true;
      }
      if (!state.entries.length) state.entries.push({ deviceId: options[0].id, quantity: 1 });
      renderRows();
      rows.addEventListener("input", updateState);
      rows.addEventListener("change", updateState);
      rows.addEventListener("click", event => {
        const remove = event.target.closest("[data-remove]");
        if (!remove) return;
        state.entries.splice(Number(remove.dataset.remove), 1);
        if (!state.entries.length) state.entries.push({ deviceId: options[0].id, quantity: 1 });
        renderRows();
      });
      container.querySelector("#energy-add").addEventListener("click", () => {
        state.entries.push({ deviceId: options[0].id, quantity: 1 });
        renderRows();
      });
      form.addEventListener("input", updateState);
      form.addEventListener("submit", calculate);
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    }).catch(error => showError(container, error.message));

    function renderRows() {
      const options = data.energyDevices;
      rows.innerHTML = state.entries.map((entry, index) => `
        <div class="entry-row">
          <label>Gerät<select data-device="${index}" aria-label="Gerät ${index + 1}">
            ${options.map(device => `<option value="${escapeHtml(device.id)}" ${device.id === entry.deviceId ? "selected" : ""}>${escapeHtml(device.name)} · ${number(device.powerAE)} AE/t</option>`).join("")}
          </select></label>
          <label>Anzahl<input data-quantity="${index}" type="number" min="1" step="1" value="${escapeHtml(entry.quantity)}" aria-label="Anzahl Gerät ${index + 1}"></label>
          <button class="icon-button remove-entry" data-remove="${index}" type="button" aria-label="Gerät entfernen">×</button>
        </div>`).join("");
    }

    function updateState() {
      if (!data) return;
      state.entries = [...rows.querySelectorAll(".entry-row")].map(row => ({
        deviceId: row.querySelector("[data-device]").value,
        quantity: Number(row.querySelector("[data-quantity]").value)
      }));
      state.margin = Number(form.elements.margin.value);
    }

    function calculate(event) {
      event.preventDefault();
      clearError(container);
      updateState();
      const devices = new Map(data.energyDevices.map(device => [device.id, device]));
      let totalAePerTick = 0;
      for (const entry of state.entries) {
        const device = devices.get(entry.deviceId);
        if (!device || !Number.isSafeInteger(entry.quantity) || entry.quantity < 1) {
          return showError(container, "Wähle für jedes Gerät einen gültigen Typ und eine positive ganze Anzahl.");
        }
        totalAePerTick += device.powerAE * entry.quantity;
      }
      if (!Number.isFinite(totalAePerTick)) return showError(container, "Der Gesamtverbrauch liegt außerhalb des unterstützten Zahlenbereichs.");
      if (!Number.isFinite(state.margin) || state.margin < 0 || state.margin > 1000) {
        return showError(container, "Die Reserve muss zwischen 0 und 1000 Prozent liegen.");
      }
      const total = totalAePerTick * (1 + state.margin / 100);
      if (!Number.isFinite(total)) return showError(container, "Der Gesamtbedarf mit Reserve ist zu groß.");
      results.innerHTML = `
        <section class="tool-panel"><h3>Leistungsbedarf</h3><ul class="result-list">
          <li><span>Geräte gesamt</span><strong>${number(state.entries.reduce((sum, entry) => sum + entry.quantity, 0))}</strong></li>
          <li><span>Verbrauch ohne Reserve</span><strong>${number(totalAePerTick)} AE/t</strong></li>
          <li><span>Reserve</span><strong>${number(state.margin)} %</strong></li>
          <li><span>Planungswert</span><strong>${number(total)} AE/t</strong></li>
        </ul></section>`;
      window.AE2State.write("energy", state);
    }
  }

  window.AE2Modules = window.AE2Modules || {};
  window.AE2Modules.energy = { render };
})();
