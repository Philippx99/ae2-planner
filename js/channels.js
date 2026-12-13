(function () {
  const { escapeHtml, showError, clearError, number } = window.AE2UI;

  function render(container) {
    container.innerHTML = `
      <section class="tool-intro">
        <div><p class="eyebrow">NETZWERK-TOPOLOGIE</p><h2>Kanalplanung mit P2P</h2><p>Schätze den Kabelbedarf und die Zahl der P2P-Tunnel für deine Endgeräte ab.</p></div>
      </section>
      <p class="notice" data-note></p>
      <section class="tool-panel">
        <h3>Endgeräte und Kanäle</h3>
        <div id="channel-entries" class="entry-list"></div>
        <button id="channel-add" class="secondary-button" type="button">＋ Endgerät hinzufügen</button>
        <form id="channel-form" class="form-grid channel-form">
          <label>P2P-Zielkanäle<input name="remoteChannels" type="number" min="0" step="1" value="0" required></label>
          <label>Kabeltyp<select name="cableType" required></select></label>
          <button class="primary-button" type="submit">Plan berechnen</button>
        </form>
        <p class="form-error" data-error hidden></p>
      </section>
      <section id="channel-result" class="result-grid" aria-live="polite"></section>`;

    const form = container.querySelector("#channel-form");
    const rows = container.querySelector("#channel-entries");
    const results = container.querySelector("#channel-result");
    const addButton = container.querySelector("#channel-add");
    let data;
    let state;

    try {
      state = window.AE2State.read("channels", {
        entries: [{ deviceId: "sample-terminal", quantity: 1 }],
        remoteChannels: 0,
        cableType: "sample-standard"
      });
      if (!Array.isArray(state.entries) || state.entries.some(entry =>
        !entry || typeof entry.deviceId !== "string" || !Number.isSafeInteger(entry.quantity) || entry.quantity < 1
      ) || !Number.isSafeInteger(state.remoteChannels) || state.remoteChannels < 0 ||
          typeof state.cableType !== "string") {
        throw new Error("Die gespeicherte Kanalplanung hat ein ungültiges Format.");
      }
    } catch (error) {
      showError(container, error.message);
      state = { entries: [], remoteChannels: 0, cableType: "" };
    }

    function renderRows() {
      rows.innerHTML = state.entries.map((entry, index) => `
        <div class="entry-row" data-index="${index}">
          <label>Gerät<select data-device="${index}" aria-label="Gerät ${index + 1}">
            ${data.channelDevices.map(device => `<option value="${escapeHtml(device.id)}" ${device.id === entry.deviceId ? "selected" : ""}>${escapeHtml(device.name)} · ${number(device.channelDemand)} Kanal(e)</option>`).join("")}
          </select></label>
          <label>Anzahl<input data-quantity="${index}" type="number" min="1" step="1" value="${escapeHtml(entry.quantity)}" aria-label="Anzahl Gerät ${index + 1}"></label>
          <button class="icon-button remove-entry" data-remove="${index}" type="button" aria-label="Gerät entfernen">×</button>
        </div>`).join("");
    }

    window.AE2Data.load().then(loaded => {
      data = loaded;
      const options = data.channelDevices || [];
      const settings = data.channelSettings;
      if (!options.length || !settings || !settings.cableTypes || !settings.cableTypes.length) {
        throw new Error("Die Kanalgeräte oder Kabeltypen fehlen in data/catalog.json.");
      }
      if (!Number.isSafeInteger(settings.p2pMultiplier) || settings.p2pMultiplier < 1 ||
          !Number.isSafeInteger(settings.p2pChannelCost) || settings.p2pChannelCost < 0 ||
          settings.cableTypes.some(cable => !Number.isSafeInteger(cable.channels) || cable.channels < 1)) {
        throw new Error("Die Kanalwerte in data/catalog.json müssen gültige ganze Zahlen sein.");
      }
      if (data.dataNote) {
        container.querySelector("[data-note]").textContent = data.dataNote;
      } else {
        container.querySelector("[data-note]").hidden = true;
      }
      if (!state.entries.length) state.entries = [{ deviceId: options[0].id, quantity: 1 }];
      form.elements.cableType.innerHTML = settings.cableTypes.map(cable =>
        `<option value="${escapeHtml(cable.id)}">${escapeHtml(cable.name)} · ${number(cable.channels)} Kanäle</option>`
      ).join("");
      if (settings.cableTypes.some(cable => cable.id === state.cableType)) form.elements.cableType.value = state.cableType;
      form.elements.remoteChannels.value = state.remoteChannels;
      renderRows();

      rows.addEventListener("input", updateStateFromRows);
      rows.addEventListener("change", updateStateFromRows);
      rows.addEventListener("click", event => {
        const remove = event.target.closest("[data-remove]");
        if (!remove) return;
        state.entries.splice(Number(remove.dataset.remove), 1);
        if (!state.entries.length) state.entries.push({ deviceId: options[0].id, quantity: 1 });
        renderRows();
      });
      addButton.addEventListener("click", () => {
        state.entries.push({ deviceId: options[0].id, quantity: 1 });
        renderRows();
      });
      form.addEventListener("input", updateStateFromRows);
      form.addEventListener("submit", calculate);
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    }).catch(error => showError(container, error.message));

    function updateStateFromRows() {
      if (!data) return;
      state.entries = [...rows.querySelectorAll(".entry-row")].map(row => ({
        deviceId: row.querySelector("[data-device]").value,
        quantity: Number(row.querySelector("[data-quantity]").value)
      }));
      state.remoteChannels = Number(form.elements.remoteChannels.value);
      state.cableType = form.elements.cableType.value;
    }

    function calculate(event) {
      event.preventDefault();
      clearError(container);
      updateStateFromRows();
      const devices = new Map(data.channelDevices.map(device => [device.id, device]));
      let endpointChannels = 0;
      for (const entry of state.entries) {
        const device = devices.get(entry.deviceId);
        if (!device || !Number.isSafeInteger(entry.quantity) || entry.quantity < 1) {
          return showError(container, "Wähle für jedes Endgerät einen gültigen Typ und eine positive ganze Anzahl.");
        }
        endpointChannels += device.channelDemand * entry.quantity;
      }
      const remoteChannels = state.remoteChannels;
      if (!Number.isSafeInteger(remoteChannels) || remoteChannels < 0) {
        return showError(container, "Gib für P2P-Zielkanäle eine ganze Zahl ab 0 ein.");
      }
      const settings = data.channelSettings;
      const cable = settings.cableTypes.find(item => item.id === state.cableType);
      if (!cable) return showError(container, "Wähle einen verfügbaren Kabeltyp aus.");
      const tunnels = Math.ceil(remoteChannels / settings.p2pMultiplier);
      const p2pInputChannels = tunnels * settings.p2pChannelCost;
      const sourceChannels = endpointChannels + p2pInputChannels;
      if (!Number.isSafeInteger(sourceChannels)) return showError(container, "Die Planung überschreitet den unterstützten Zahlenbereich.");
      const cableRuns = sourceChannels ? Math.ceil(sourceChannels / cable.channels) : 0;
      const capacity = cableRuns * cable.channels;
      results.innerHTML = `
        <section class="tool-panel"><h3>Verteilerseite</h3><ul class="result-list">
          <li><span>Endgeräte-Kanäle</span><strong>${number(endpointChannels)}</strong></li>
          <li><span>P2P-Eingangskanäle</span><strong>${number(p2pInputChannels)}</strong></li>
          <li><span>Benötigte Quellkanäle</span><strong>${number(sourceChannels)}</strong></li>
        </ul></section>
        <section class="tool-panel"><h3>P2P und Kabel</h3><ul class="result-list">
          <li><span>Benötigte P2P-Tunnel</span><strong>${number(tunnels)}</strong></li>
          <li><span>Kabelstränge (${escapeHtml(cable.name)})</span><strong>${number(cableRuns)}</strong></li>
          <li><span>Freie Kanäle auf diesen Strängen</span><strong>${number(capacity - sourceChannels)}</strong></li>
        </ul></section>`;
      window.AE2State.write("channels", state);
    }
  }

  window.AE2Modules = window.AE2Modules || {};
  window.AE2Modules.channels = { render };
})();
