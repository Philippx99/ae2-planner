(function () {
  const { escapeHtml, showError, clearError } = window.AE2UI;

  function render(container) {
    container.innerHTML = `
      <section class="tool-intro">
        <div><p class="eyebrow">NETZWERK-SKIZZE</p><h2>Layout-Planer</h2><p>Stelle Netzwerkelemente zusammen und halte ihre Verbindungen fest.</p></div>
      </section>
      <section class="tool-panel">
        <h3>Element hinzufügen</h3>
        <form id="layout-node-form" class="layout-node-form">
          <label>Elementtyp<select name="type" required></select></label>
          <label>Bezeichnung<input name="label" type="text" maxlength="60" placeholder="z. B. Hauptebene" required></label>
          <button class="primary-button" type="submit">Element hinzufügen</button>
        </form>
        <p class="form-error" data-error hidden></p>
      </section>
      <section class="layout-section">
        <div class="section-heading"><h2>Netzwerk-Layout</h2><p id="layout-node-count"></p></div>
        <div id="layout-nodes" class="layout-nodes"></div>
      </section>
      <section class="tool-panel layout-connections-panel">
        <h3>Verbindung festhalten</h3>
        <form id="layout-connection-form" class="layout-connection-form">
          <label>Von<select name="from" required></select></label>
          <span class="connection-arrow" aria-hidden="true">→</span>
          <label>Nach<select name="to" required></select></label>
          <button class="secondary-button" type="submit">Verbindung hinzufügen</button>
        </form>
        <div id="layout-connections" class="layout-connections"></div>
      </section>`;

    const nodeForm = container.querySelector("#layout-node-form");
    const connectionForm = container.querySelector("#layout-connection-form");
    const nodesContainer = container.querySelector("#layout-nodes");
    const connectionsContainer = container.querySelector("#layout-connections");
    const nodeCount = container.querySelector("#layout-node-count");
    let data;
    let state;

    try {
      state = window.AE2State.read("layout", { nodes: [], connections: [] });
      if (!Array.isArray(state.nodes) || !Array.isArray(state.connections) ||
          state.nodes.some(node => !node || typeof node.id !== "string" || typeof node.type !== "string" || typeof node.label !== "string") ||
          state.connections.some(connection => !connection || typeof connection.id !== "string" || typeof connection.from !== "string" || typeof connection.to !== "string")) {
        throw new Error("Die gespeicherte Layout-Skizze hat ein ungültiges Format.");
      }
    } catch (error) {
      showError(container, error.message);
      state = { nodes: [], connections: [] };
    }

    window.AE2Data.load().then(loaded => {
      data = loaded;
      const components = data.layoutComponents || [];
      if (!components.length) throw new Error("Hinterlege Layout-Elemente in data/catalog.json.");
      nodeForm.elements.type.innerHTML = components.map(component =>
        `<option value="${escapeHtml(component.id)}">${escapeHtml(component.name)}</option>`
      ).join("");
      renderLayout();

      nodeForm.addEventListener("submit", event => {
        event.preventDefault();
        clearError(container);
        const label = nodeForm.elements.label.value.trim();
        if (!label) return showError(container, "Gib eine Bezeichnung für das Element ein.");
        const type = components.find(component => component.id === nodeForm.elements.type.value);
        if (!type) return showError(container, "Wähle einen verfügbaren Elementtyp aus.");
        state.nodes.push({
          id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
          type: type.id,
          label
        });
        nodeForm.elements.label.value = "";
        persist();
      });

      nodesContainer.addEventListener("click", event => {
        const button = event.target.closest("[data-delete-node]");
        if (!button) return;
        const nodeId = button.dataset.deleteNode;
        state.nodes = state.nodes.filter(node => node.id !== nodeId);
        state.connections = state.connections.filter(connection => connection.from !== nodeId && connection.to !== nodeId);
        persist();
      });

      connectionForm.addEventListener("submit", event => {
        event.preventDefault();
        clearError(container);
        const from = connectionForm.elements.from.value;
        const to = connectionForm.elements.to.value;
        if (!from || !to) return showError(container, "Füge zuerst mindestens zwei Elemente hinzu.");
        if (from === to) return showError(container, "Ein Element kann nicht mit sich selbst verbunden werden.");
        if (state.connections.some(connection => connection.from === from && connection.to === to)) {
          return showError(container, "Diese Verbindung ist bereits eingetragen.");
        }
        state.connections.push({
          id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
          from,
          to
        });
        persist();
      });

      connectionsContainer.addEventListener("click", event => {
        const button = event.target.closest("[data-delete-connection]");
        if (!button) return;
        state.connections = state.connections.filter(connection => connection.id !== button.dataset.deleteConnection);
        persist();
      });
    }).catch(error => showError(container, error.message));

    function renderLayout() {
      const componentMap = new Map(data.layoutComponents.map(component => [component.id, component]));
      const nodeMap = new Map(state.nodes.map(node => [node.id, node]));
      nodeCount.textContent = `${state.nodes.length} ${state.nodes.length === 1 ? "Element" : "Elemente"}`;
      nodesContainer.innerHTML = state.nodes.length ? state.nodes.map(node => {
        const component = componentMap.get(node.type);
        return `<article class="layout-node">
          <span class="layout-node-icon" aria-hidden="true">${escapeHtml(component ? component.icon : "◉")}</span>
          <div><span class="layout-node-type">${escapeHtml(component ? component.name : "Element")}</span><h3>${escapeHtml(node.label)}</h3></div>
          <button class="icon-button remove-entry" data-delete-node="${escapeHtml(node.id)}" type="button" aria-label="Element ${escapeHtml(node.label)} löschen">×</button>
        </article>`;
      }).join("") : `<div class="empty-state">Dein Layout ist noch leer. Füge oben das erste Element hinzu.</div>`;

      const nodeOptions = state.nodes.map(node => `<option value="${escapeHtml(node.id)}">${escapeHtml(node.label)}</option>`).join("");
      connectionForm.elements.from.innerHTML = nodeOptions;
      connectionForm.elements.to.innerHTML = nodeOptions;
      connectionForm.elements.from.disabled = state.nodes.length < 2;
      connectionForm.elements.to.disabled = state.nodes.length < 2;
      connectionForm.querySelector("button").disabled = state.nodes.length < 2;
      connectionsContainer.innerHTML = state.connections.length ? state.connections.map(connection => {
        const from = nodeMap.get(connection.from);
        const to = nodeMap.get(connection.to);
        if (!from || !to) return "";
        return `<div class="layout-connection">
          <span>${escapeHtml(from.label)}</span><span class="connection-arrow" aria-label="verbunden mit">→</span><span>${escapeHtml(to.label)}</span>
          <button class="icon-button remove-entry" data-delete-connection="${escapeHtml(connection.id)}" type="button" aria-label="Verbindung löschen">×</button>
        </div>`;
      }).join("") : `<p class="muted layout-empty-connections">Noch keine Verbindungen eingetragen.</p>`;
    }

    function persist() {
      try {
        window.AE2State.write("layout", state);
        clearError(container);
        renderLayout();
      } catch (error) {
        showError(container, error.message);
      }
    }
  }

  window.AE2Modules = window.AE2Modules || {};
  window.AE2Modules.layout = { render };
})();
