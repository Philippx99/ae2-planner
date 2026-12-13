(function () {
  const { escapeHtml, showError, clearError, number } = window.AE2UI;

  function calculatePlan(endpointChannels, channelsPerTunnel, settings, cable) {
    if (!Number.isSafeInteger(endpointChannels) || endpointChannels < 0) {
      throw new Error("Die Endgeräte-Kanäle müssen eine nichtnegative ganze Zahl sein.");
    }
    if (!Number.isSafeInteger(channelsPerTunnel) || channelsPerTunnel < 1 ||
        channelsPerTunnel > settings.p2pMultiplier) {
      throw new Error(`Pro P2P-Tunnel sind maximal ${settings.p2pMultiplier} Kanäle möglich.`);
    }
    const tunnels = endpointChannels ? Math.ceil(endpointChannels / channelsPerTunnel) : 0;
    const inputCost = Number.isInteger(settings.p2pInputChannelCost) ? settings.p2pInputChannelCost : (Number.isInteger(settings.p2pChannelCost) ? settings.p2pChannelCost : 1);
    const outputCost = Number.isInteger(settings.p2pOutputChannelCost) ? settings.p2pOutputChannelCost : (Number.isInteger(settings.p2pChannelCost) ? settings.p2pChannelCost : 1);

    const inputOccupied = endpointChannels + tunnels * inputCost;
    const outputOccupied = tunnels * outputCost;

    const inputCableRuns = inputOccupied ? Math.ceil(inputOccupied / cable.channels) : 0;
    const inputFreeChannels = inputCableRuns * cable.channels - inputOccupied;

    const outputCableRuns = outputOccupied ? Math.ceil(outputOccupied / cable.channels) : 0;
    const outputFreeChannels = outputCableRuns * cable.channels - outputOccupied;

    if (![tunnels, inputOccupied, outputOccupied, inputCableRuns, inputFreeChannels, outputCableRuns, outputFreeChannels].every(Number.isSafeInteger)) {
      throw new Error("Die Planung überschreitet den unterstützten Zahlenbereich.");
    }
    return {
      tunnels,
      inputOccupied,
      outputOccupied,
      inputCableRuns,
      inputFreeChannels,
      outputCableRuns,
      outputFreeChannels,
      // Backward compatibility properties if needed
      p2pInputChannels: tunnels * inputCost,
      cableRuns: inputCableRuns,
      freeChannels: inputFreeChannels
    };
  }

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
          <label data-p2p-label>Kanäle pro P2P-Tunnel (max. 32)<input name="channelsPerTunnel" type="number" min="1" max="32" step="1" value="32" required><small data-p2p-hint>Mehr als 32 Kanäle pro Tunnel sind nicht möglich.</small></label>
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
        channelsPerTunnel: 32,
        cableType: "sample-standard"
      });
      if (state.channelsPerTunnel === undefined || state.channelsPerTunnel === null) {
        state.channelsPerTunnel = 32;
      }
      if (!Array.isArray(state.entries) || state.entries.some(entry =>
        !entry || typeof entry.deviceId !== "string" || !Number.isSafeInteger(entry.quantity) || entry.quantity < 1
      ) || !Number.isSafeInteger(state.channelsPerTunnel) || state.channelsPerTunnel < 1 ||
          typeof state.cableType !== "string") {
        throw new Error("Die gespeicherte Kanalplanung hat ein ungültiges Format.");
      }
    } catch (error) {
      showError(container, error.message);
      state = { entries: [], channelsPerTunnel: 32, cableType: "" };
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
      if (!options.length || !settings || !settings.cableTypes || settings.cableTypes.length < 2) {
        throw new Error("Die Kanalgeräte oder Kabeltypen fehlen in data/catalog.json.");
      }
      if (!Number.isSafeInteger(settings.p2pMultiplier) || settings.p2pMultiplier < 1 ||
          !Number.isSafeInteger(settings.p2pChannelCost) || settings.p2pChannelCost < 0 ||
          options.some(device => !Number.isSafeInteger(device.channelDemand) || device.channelDemand < 1) ||
          settings.cableTypes.some(cable => !Number.isSafeInteger(cable.channels) || cable.channels < 1)) {
        throw new Error("Die Kanalwerte in data/catalog.json müssen gültige ganze Zahlen sein.");
      }
      const tunnelLabel = container.querySelector("[data-p2p-label]");
      tunnelLabel.firstChild.textContent = `Kanäle pro P2P-Tunnel (max. ${settings.p2pMultiplier})`;
      form.elements.channelsPerTunnel.max = settings.p2pMultiplier;
      container.querySelector("[data-p2p-hint]").textContent = `Mehr als ${settings.p2pMultiplier} Kanäle pro Tunnel sind nicht möglich.`;
      const note = container.querySelector("[data-note]");
      const [regularCable, denseCable] = settings.cableTypes;
      note.textContent = `Standardwerte: ${regularCable.name}, ${denseCable.name}, bis zu ${settings.p2pMultiplier} Kanäle pro P2P-Tunnel. Modpacks mit anderem Kanalmodus können abweichen; Werte sind in data/catalog.json änderbar.`;
      if (!state.entries.length) state.entries = [{ deviceId: options[0].id, quantity: 1 }];
      form.elements.cableType.innerHTML = settings.cableTypes.map(cable =>
        `<option value="${escapeHtml(cable.id)}">${escapeHtml(cable.name)}</option>`
      ).join("");
      if (settings.cableTypes.some(cable => cable.id === state.cableType)) form.elements.cableType.value = state.cableType;
      form.elements.channelsPerTunnel.value = state.channelsPerTunnel;
      renderRows();

      rows.addEventListener("input", () => {
        updateStateFromRows();
        calculate();
      });
      rows.addEventListener("change", () => {
        updateStateFromRows();
        calculate();
      });
      rows.addEventListener("click", event => {
        const remove = event.target.closest("[data-remove]");
        if (!remove) return;
        state.entries.splice(Number(remove.dataset.remove), 1);
        if (!state.entries.length) state.entries.push({ deviceId: options[0].id, quantity: 1 });
        renderRows();
        calculate();
      });
      addButton.addEventListener("click", () => {
        state.entries.push({ deviceId: options[0].id, quantity: 1 });
        renderRows();
        calculate();
      });
      form.addEventListener("input", () => {
        updateStateFromRows();
        calculate();
      });
      form.addEventListener("change", () => {
        updateStateFromRows();
        calculate();
      });
      form.addEventListener("submit", calculate);
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    }).catch(error => showError(container, error.message));

    function updateStateFromRows() {
      if (!data) return;
      state.entries = [...rows.querySelectorAll(".entry-row")].map(row => ({
        deviceId: row.querySelector("[data-device]").value,
        quantity: Number(row.querySelector("[data-quantity]").value)
      }));
      state.channelsPerTunnel = Number(form.elements.channelsPerTunnel.value);
      state.cableType = form.elements.cableType.value;
    }

    function calculate(event) {
      if (event) event.preventDefault();
      clearError(container);
      results.innerHTML = "";
      updateStateFromRows();
      function invalid(message) {
        showError(container, message);
        results.innerHTML = `<p class="notice p2p-visual-unavailable">P2P-Grafik nicht verfügbar: ${escapeHtml(message)}</p>`;
      }
      const devices = new Map(data.channelDevices.map(device => [device.id, device]));
      let endpointChannels = 0;
      for (const entry of state.entries) {
        const device = devices.get(entry.deviceId);
        if (!device || !Number.isSafeInteger(entry.quantity) || entry.quantity < 1) {
          return invalid("Wähle für jedes Endgerät einen gültigen Typ und eine positive ganze Anzahl.");
        }
        endpointChannels += device.channelDemand * entry.quantity;
        if (!Number.isSafeInteger(endpointChannels)) {
          return invalid("Die Endgeräte-Kanäle überschreiten den unterstützten Zahlenbereich.");
        }
      }
      const settings = data.channelSettings;
      const cable = settings.cableTypes.find(item => item.id === state.cableType);
      if (!cable) return invalid("Wähle einen verfügbaren Kabeltyp aus.");
      let plan;
      try {
        plan = calculatePlan(endpointChannels, state.channelsPerTunnel, settings, cable);
      } catch (error) {
        return invalid(error.message);
      }
      results.innerHTML = `
        <section class="tool-panel"><h3>Eingangsseite (Verteilerseite)</h3><ul class="result-list">
          <li><span>Endgeräte-Kanäle</span><strong>${number(endpointChannels)}</strong></li>
          <li><span>Belegte Kanäle (inkl. P2P-Eingänge)</span><strong>${number(plan.inputOccupied)}</strong></li>
          <li><span>Kabelstränge (${escapeHtml(cable.name)})</span><strong>${number(plan.inputCableRuns)}</strong></li>
          <li><span>Freie Kanäle</span><strong>${number(plan.inputFreeChannels)}</strong></li>
        </ul></section>
        <section class="tool-panel"><h3>Ausgangsseite</h3><ul class="result-list">
          <li><span>Benötigte P2P-Tunnel</span><strong>${number(plan.tunnels)}</strong></li>
          <li><span>Belegte Kanäle (P2P-Ausgänge)</span><strong>${number(plan.outputOccupied)}</strong></li>
          <li><span>Kabelstränge (${escapeHtml(cable.name)})</span><strong>${number(plan.outputCableRuns)}</strong></li>
          <li><span>Freie Kanäle</span><strong>${number(plan.outputFreeChannels)}</strong></li>
        </ul></section>
        <div class="p2p-visual-host" data-p2p-visual-host></div>`;
      const visual = window.AE2Modules.p2pVisual;
      if (!visual) return invalid("Die P2P-Grafik konnte nicht geladen werden.");
      visual.render(results.querySelector("[data-p2p-visual-host]"), {
        endpointChannels,
        entries: state.entries.map(entry => {
          const device = devices.get(entry.deviceId);
          return { name: device.name, quantity: entry.quantity, channelDemand: device.channelDemand };
        }),
        channelsPerTunnel: state.channelsPerTunnel,
        cable,
        plan,
        settings
      });
      if (event && event.type === "submit") window.AE2State.write("channels", state);
    }
  }

  window.AE2Modules = window.AE2Modules || {};
  window.AE2Modules.channels = { render, calculatePlan };
})();
