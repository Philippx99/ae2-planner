(function () {
  const { escapeHtml, number } = window.AE2UI;
  const frequencyColors = ["#0072B2", "#D55E00", "#009E73", "#CC79A7", "#E69F00", "#56B4E9"];
  const maxVisibleTunnels = 6;
  const maxVisibleCables = 24;
  const infoByContainer = new WeakMap();
  const boundContainers = new WeakSet();

  function loadStatus(used, capacity) {
    const ratio = used / capacity;
    if (ratio > 1) return "overload";
    if (ratio >= 0.9) return "warning";
    return "normal";
  }

  function meter(used, capacity, x, y, width, height, status) {
    const filledWidth = Math.max(0, Math.min(1, used / capacity)) * width;
    const color = status === "overload" ? "#CF222E" : status === "warning" ? "#F0C419" : "#357A5B";
    return `<rect class="p2p-meter-bg" x="${x}" y="${y}" width="${width}" height="${height}" rx="3"></rect>
      <rect x="${x}" y="${y}" width="${filledWidth}" height="${height}" rx="3" fill="${color}"></rect>`;
  }

  function accessibleGroup(id, label, content) {
    const safeLabel = escapeHtml(label);
    return `<g class="p2p-element" role="button" tabindex="0" aria-label="${safeLabel}" data-p2p-element="${id}">
      <title>${safeLabel}</title>${content}
    </g>`;
  }

  function normalCable(model, x, y, width, height) {
    const { info, id, used, capacity, status } = model;
    const fill = status === "overload" ? "#CF222E" : status === "warning" ? "#F0C419" : "#245b49";
    const text = status === "warning" ? "#171717" : "#f7f8fa";
    return accessibleGroup(id, `${info.name}, Typ ${info.type}, ${info.channels}, Frequenz ${info.frequency}`, `
      <rect class="p2p-normal-cable" x="${x}" y="${y}" width="${width}" height="${height}" rx="5" fill="${fill}"></rect>
      <text x="${x + 10}" y="${y + height / 2 + 4}" fill="${text}" class="p2p-svg-label">Normal</text>
      <text x="${x + width - 8}" y="${y + height / 2 + 4}" fill="${text}" text-anchor="end" class="p2p-svg-value">${number(used)}/${number(capacity)}</text>`);
  }

  function p2pBox(model, x, y, width, height, direction, color, channelCost) {
    const { info, id } = model;
    const label = direction === "in" ? "P2P ein" : "P2P aus";
    const channelUnit = channelCost === 1 ? "Kanal" : "Kanäle";
    const sublabel = direction === "in"
      ? `+${number(channelCost)} ${channelUnit}`
      : `${number(info.payload)} Kanäle`;
    const aria = `${info.name}, Typ ${info.type}, ${info.channels}, Frequenz ${info.frequency}`;
    return accessibleGroup(id, aria, `
      <rect class="p2p-box p2p-box-${direction}" x="${x}" y="${y}" width="${width}" height="${height}" rx="6" stroke="${color}"></rect>
      <circle cx="${x + 15}" cy="${y + height / 2}" r="10" fill="${color}"></circle>
      <text x="${x + 15}" y="${y + height / 2 + 4}" text-anchor="middle" class="p2p-frequency-number">${info.frequency}</text>
      <text x="${x + width / 2 + 8}" y="${y + 15}" text-anchor="middle" class="p2p-svg-label">${label}</text>
      <text x="${x + width / 2 + 8}" y="${y + 29}" text-anchor="middle" class="p2p-svg-small">${escapeHtml(sublabel)}</text>`);
  }

  function denseCable(model, x, y, width) {
    const { info, id, used, capacity, status } = model;
    const percentage = used / capacity * 100;
    const label = `${info.name}, Typ ${info.type}, ${info.channels}, Frequenz ${info.frequency}`;
    const text = status === "warning" ? "#171717" : "#f7f8fa";
    return `<text x="${x}" y="${y - 6}" class="p2p-svg-small">${escapeHtml(info.name)} · ${number(used)}/${number(capacity)} (${number(percentage)}%)</text>
      ${accessibleGroup(id, label, `
        <rect class="p2p-dense-cable" x="${x}" y="${y}" width="${width}" height="28" rx="5"></rect>
        ${meter(used, capacity, x + 3, y + 3, width - 6, 22, status)}
        <text x="${x + width / 2}" y="${y + 19}" text-anchor="middle" fill="${text}" class="p2p-svg-label">Dense-Kabel</text>`)}`;
  }

  function frequencyPair(tunnel, inputX, inputY, outputX, outputY, routeY) {
    const color = tunnel.color;
    return `<path d="M${inputX} ${inputY} H${inputX + 28} V${routeY} H${outputX - 28} V${outputY} H${outputX}"
        fill="none" stroke="${color}" stroke-width="2.5" stroke-dasharray="7 5" class="p2p-frequency-pair"></path>
      <text x="${(inputX + outputX) / 2}" y="${routeY - 4}" text-anchor="middle" fill="${color}" class="p2p-frequency-tag">F${tunnel.frequency}</text>`;
  }

  function desktopSvg(model, ariaDescription) {
    const { cables, tunnels, plan, cable, endpointChannels } = model;
    const width = 1000;
    const top = 132;
    const cableStep = 29;
    const tunnelStep = 60;
    const height = Math.max(320, top + Math.max(cables.length * cableStep, tunnels.length * tunnelStep) + 82);
    const inputX = 250;
    const inputW = 122;
    const denseX = 490;
    const denseW = 198;
    const outputX = 806;
    const outputW = 142;
    const tunnelY = index => top + index * tunnelStep;
    const cableY = index => top + index * cableStep;
    const busStart = Math.min(cableY(0) + 11, tunnelY(0) + 2);
    const busEnd = Math.max(cableY(cables.length - 1) + 11, tunnelY(tunnels.length - 1) + 2);
    const cableMarkup = cables.map((item, index) => normalCable(item, 28, cableY(index), 184, 22)).join("");
    const moreCables = plan.cableRuns > cables.length
      ? `<text x="28" y="${cableY(cables.length - 1) + 43}" class="p2p-svg-small">+ ${number(plan.cableRuns - cables.length)} weitere Kabelstränge</text>`
      : "";
    const moreTunnels = plan.tunnels > tunnels.length
      ? `<text x="${inputX}" y="${tunnelY(tunnels.length - 1) + 48}" class="p2p-svg-small">+ ${number(plan.tunnels - tunnels.length)} weitere Tunnel</text>`
      : "";
    const cableConnectors = cables.map((item, index) =>
      `<path d="M212 ${cableY(index) + 11} H225" class="p2p-flow-line"></path>`
    ).join("") + tunnels.map(tunnel =>
      `<path d="M225 ${tunnelY(tunnel.index) + 2} H${inputX}" class="p2p-flow-line"></path>`
    ).join("");
    return `<svg class="p2p-svg p2p-svg-desktop" viewBox="0 0 ${width} ${height}" role="group"
        aria-label="P2P-Netzwerktopologie: ${escapeHtml(ariaDescription)}" preserveAspectRatio="xMidYMin meet">
      <title>P2P-Netzwerktopologie</title>
      <desc>${escapeHtml(ariaDescription)}</desc>
      <text x="28" y="24" class="p2p-svg-heading">Endgeräte: ${number(endpointChannels)} Kanäle</text>
      <text x="28" y="48" class="p2p-svg-small">Normal-Kabel · ${escapeHtml(cable.name)} · ${number(plan.cableRuns)} Stränge</text>
      <text x="${inputX}" y="48" class="p2p-svg-small">P2P-Eingänge · +${number(model.channelCost)} Hauptnetzkanal je Tunnel</text>
      <text x="${denseX}" y="48" class="p2p-svg-small">Dense-Kabel · ${escapeHtml(model.denseCable.name)}</text>
      <text x="${outputX}" y="48" class="p2p-svg-small">P2P-Ausgänge</text>
      ${cables.length ? `<path d="M225 ${busStart} V${busEnd}" class="p2p-flow-line p2p-bus-line"></path>` : ""}
      ${cableConnectors}
      ${tunnels.map(tunnel => `<path d="M${inputX + inputW} ${tunnelY(tunnel.index) + 2} H430 V${tunnelY(tunnel.index) + 27} H${denseX}
        M${denseX + denseW} ${tunnelY(tunnel.index) + 27} H760 V${tunnelY(tunnel.index) + 2} H${outputX}" class="p2p-flow-line"></path>`).join("")}
      ${tunnels.map(tunnel => frequencyPair(tunnel, inputX + inputW, tunnelY(tunnel.index) + 2, outputX, tunnelY(tunnel.index) + 2, tunnelY(tunnel.index) - 21)).join("")}
      ${cableMarkup}
      ${tunnels.map(tunnel => p2pBox(tunnel.input, inputX, tunnelY(tunnel.index) - 16, inputW, 36, "in", tunnel.color, model.channelCost) +
        denseCable(tunnel.dense, denseX, tunnelY(tunnel.index) + 11, denseW) +
        p2pBox(tunnel.output, outputX, tunnelY(tunnel.index) - 16, outputW, 36, "out", tunnel.color, model.channelCost)).join("")}
      ${moreCables}${moreTunnels}
    </svg>`;
  }

  function mobileSvg(model, ariaDescription) {
    const { cables, tunnels, plan, cable, endpointChannels } = model;
    const width = 360;
    const cableStart = 86;
    const cableStep = 30;
    const inputStart = cableStart + Math.max(1, cables.length) * cableStep + 50;
    const tunnelStep = 38;
    const denseStart = inputStart + tunnels.length * tunnelStep + 54;
    const denseStep = 48;
    const outputStart = denseStart + tunnels.length * denseStep + 54;
    const height = outputStart + tunnels.length * tunnelStep + 40;
    const inputY = index => inputStart + index * tunnelStep;
    const denseY = index => denseStart + index * denseStep;
    const outputY = index => outputStart + index * tunnelStep;
    const cableMarkup = cables.map((item, index) => normalCable(item, 18, cableStart + index * cableStep, 324, 23)).join("");
    const moreCables = plan.cableRuns > cables.length
      ? `<text x="18" y="${cableStart + cables.length * cableStep}" class="p2p-svg-small">+ ${number(plan.cableRuns - cables.length)} weitere Kabelstränge</text>`
      : "";
    const inputMarkup = tunnels.map(tunnel =>
      p2pBox(tunnel.input, 18, inputY(tunnel.index), 152, 32, "in", tunnel.color, model.channelCost)
    ).join("");
    const denseMarkup = tunnels.map(tunnel =>
      denseCable(tunnel.dense, 18, denseY(tunnel.index), 324)
    ).join("");
    const outputMarkup = tunnels.map(tunnel =>
      p2pBox(tunnel.output, 18, outputY(tunnel.index), 152, 32, "out", tunnel.color, model.channelCost)
    ).join("");
    const pairLines = tunnels.map(tunnel => {
      const routeX = 340 - tunnel.index * 8;
      return `<path d="M170 ${inputY(tunnel.index) + 16} H${routeX} V${outputY(tunnel.index) + 16} H170"
          fill="none" stroke="${tunnel.color}" stroke-width="2.5" stroke-dasharray="7 5" class="p2p-frequency-pair"></path>
        <text x="${routeX - 3}" y="${(inputY(tunnel.index) + outputY(tunnel.index)) / 2}" text-anchor="end"
          fill="${tunnel.color}" class="p2p-frequency-tag">F${tunnel.frequency}</text>
        <path d="M170 ${inputY(tunnel.index) + 32} V${denseY(tunnel.index) + 14} H18
          M342 ${denseY(tunnel.index) + 14} H350 V${outputY(tunnel.index) + 16} H170" class="p2p-flow-line"></path>`;
    }).join("");
    const cableBusStart = cableStart + 11;
    const cableBusEnd = inputY(tunnels.length - 1) + 16;
    const cableConnectors = `<path d="M8 ${cableBusStart} V${cableBusEnd}
      ${cables.map((item, index) => `M18 ${cableStart + index * cableStep + 11} H8`).join(" ")}
      ${tunnels.map(tunnel => `M8 ${inputY(tunnel.index) + 16} H18`).join(" ")}" class="p2p-flow-line p2p-bus-line"></path>`;
    const moreTunnels = plan.tunnels > tunnels.length
      ? `<text x="18" y="${outputStart + tunnels.length * tunnelStep + 24}" class="p2p-svg-small">+ ${number(plan.tunnels - tunnels.length)} weitere Tunnel</text>`
      : "";
    return `<svg class="p2p-svg p2p-svg-mobile" viewBox="0 0 ${width} ${height}" role="group"
        aria-label="P2P-Netzwerktopologie: ${escapeHtml(ariaDescription)}" preserveAspectRatio="xMidYMin meet">
      <title>P2P-Netzwerktopologie (Mobilansicht)</title>
      <desc>${escapeHtml(ariaDescription)}</desc>
      <text x="18" y="24" class="p2p-svg-heading">Endgeräte: ${number(endpointChannels)} Kanäle</text>
      <text x="18" y="48" class="p2p-svg-small">Normal-Kabel · ${escapeHtml(cable.name)} · ${number(plan.cableRuns)} Stränge</text>
      <text x="18" y="72" class="p2p-svg-small">P2P-Eingänge oben · Dense-Verteilung · Ausgänge unten</text>
      ${cableConnectors}
      ${cableMarkup}${moreCables}
      ${pairLines}
      <text x="18" y="${inputStart - 12}" class="p2p-svg-small">P2P-Eingänge · +${number(model.channelCost)} Hauptnetzkanal je Tunnel</text>
      ${inputMarkup}
      <text x="18" y="${denseStart - 18}" class="p2p-svg-small">Dense-Kabel · ${escapeHtml(model.denseCable.name)}</text>
      ${denseMarkup}
      <text x="18" y="${outputStart - 12}" class="p2p-svg-small">P2P-Ausgänge</text>
      ${outputMarkup}${moreTunnels}
    </svg>`;
  }

  function bindInfo(container) {
    if (boundContainers.has(container)) return;
    const show = event => {
      const target = event.target.closest("[data-p2p-element]");
      if (!target || !container.contains(target)) return;
      const info = infoByContainer.get(container).get(target.dataset.p2pElement);
      if (!info) return;
      container.querySelector("[data-p2p-info]").textContent =
        `Name: ${info.name}; Typ: ${info.type}; Kanäle: ${info.channels}; Frequenz: ${info.frequency}.`;
    };
    container.addEventListener("click", show);
    container.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      if (!event.target.closest("[data-p2p-element]")) return;
      event.preventDefault();
      show(event);
    });
    boundContainers.add(container);
  }

  function render(container, input) {
    if (!input || !input.plan || !Number.isSafeInteger(input.plan.tunnels) || input.plan.tunnels < 1) {
      container.innerHTML = `<p class="notice">P2P-Grafik nicht verfügbar: Es sind keine Tunnel zu zeichnen.</p>`;
      return;
    }

    const { settings, plan, cable, endpointChannels, channelsPerTunnel } = input;
    const denseCable = settings.cableTypes.reduce((largest, current) =>
      current.channels > largest.channels ? current : largest
    );
    if (!Number.isSafeInteger(endpointChannels) || endpointChannels < 1 ||
        !Number.isSafeInteger(channelsPerTunnel) || channelsPerTunnel < 1 ||
        !cable || !denseCable || !Number.isSafeInteger(denseCable.channels) || denseCable.channels < 1) {
      container.innerHTML = `<p class="notice">P2P-Grafik nicht verfügbar: Kanalwerte oder Kabeltyp sind ungültig.</p>`;
      return;
    }

    const records = new Map();
    const addInfo = (id, name, type, channels, frequency) => {
      records.set(id, { name, type, channels, frequency });
      return { id, name, type, channels, frequency };
    };
    const visibleCables = Math.min(plan.cableRuns, maxVisibleCables);
    const cables = Array.from({ length: visibleCables }, (_, index) => {
      const used = Math.min(cable.channels, endpointChannels - index * cable.channels);
      const info = addInfo(`normal-${index + 1}`, `Normal-Kabel ${index + 1}`, cable.name,
        `${number(used)}/${number(cable.channels)}`, "Hauptnetz");
      return {
        id: info.id, info, used, capacity: cable.channels,
        status: loadStatus(used, cable.channels)
      };
    });
    const visibleTunnels = Math.min(plan.tunnels, maxVisibleTunnels);
    const tunnels = Array.from({ length: visibleTunnels }, (_, index) => {
      const frequency = index + 1;
      const payload = Math.min(channelsPerTunnel, endpointChannels - index * channelsPerTunnel);
      const color = frequencyColors[index % frequencyColors.length];
      const inputInfo = addInfo(`input-${frequency}`, `P2P-Eingang ${frequency}`, "P2P ein",
        `+${number(settings.p2pChannelCost)} Hauptnetzkanal`, frequency);
      const denseInfo = addInfo(`dense-${frequency}`, `Dense-Kabel für Tunnel ${frequency}`, denseCable.name,
        `${number(payload)}/${number(denseCable.channels)} Kanäle`, frequency);
      const outputInfo = addInfo(`output-${frequency}`, `P2P-Ausgang ${frequency}`, "P2P aus",
        `${number(payload)} geleitete Kanäle`, frequency);
      return {
        index, frequency, payload, color,
        input: { id: inputInfo.id, info: inputInfo },
        dense: {
          id: denseInfo.id, info: denseInfo, used: payload, capacity: denseCable.channels,
          status: loadStatus(payload, denseCable.channels), payload
        },
        output: { id: outputInfo.id, info: outputInfo, payload }
      };
    });
    const devices = input.entries.map(entry =>
      `${number(entry.quantity)}× ${entry.name} (${number(entry.quantity * entry.channelDemand)} Kanäle)`
    ).join(", ");
    const shownTunnelText = plan.tunnels > visibleTunnels
      ? `${visibleTunnels} von ${number(plan.tunnels)} Tunneln dargestellt`
      : `${number(plan.tunnels)} Tunnel dargestellt`;
    const ariaDescription = `${number(endpointChannels)} Endgerätekanäle, ${shownTunnelText}, ` +
      `${number(plan.p2pInputChannels)} Hauptnetz-Eingangskanäle. Endgeräte: ${devices || "keine"}.`;
    const warnings = tunnels.filter(tunnel => tunnel.dense.status === "overload");
    const warningText = warnings.length
      ? `<p class="p2p-visual-warning" role="alert">Überlast: ${warnings.map(item =>
        `Frequenz ${item.frequency} leitet ${number(item.payload)} Kanäle durch ein Dense-Kabel mit ${number(denseCable.channels)} Kanälen.`
      ).join(" ")}</p>`
      : "";
    const moreCableText = plan.cableRuns > visibleCables
      ? `<p class="p2p-visual-more">+ ${number(plan.cableRuns - visibleCables)} weitere Kabelstränge werden in der Grafik zusammengefasst.</p>`
      : "";
    const legend = `<ul class="p2p-legend" aria-label="Legende">
      <li><span class="p2p-legend-swatch p2p-legend-normal"></span>Normal-Kabel</li>
      <li><span class="p2p-legend-swatch p2p-legend-dense"></span>Dense-Kabel</li>
      <li><span class="p2p-legend-swatch p2p-legend-in"></span>P2P ein</li>
      <li><span class="p2p-legend-swatch p2p-legend-out"></span>P2P aus</li>
      <li><span class="p2p-legend-swatch p2p-legend-warning"></span>Warnfarbe: ab 90% gelb, über 100% rot</li>
    </ul>`;

    container.innerHTML = `<section class="p2p-visual">
      <h3>P2P-Topologie</h3>
      <p class="p2p-device-summary">Endgeräte: ${escapeHtml(devices || "keine")} · ${number(endpointChannels)} Kanäle</p>
      ${desktopSvg({ cables, tunnels, plan, cable, endpointChannels, denseCable, channelCost: settings.p2pChannelCost }, ariaDescription)}
      ${mobileSvg({ cables, tunnels, plan, cable, endpointChannels, denseCable, channelCost: settings.p2pChannelCost }, ariaDescription)}
      ${moreCableText}${warningText}${legend}
      <p class="p2p-visual-info" data-p2p-info role="status" aria-live="polite">Element auswählen, um Name, Typ, Kanäle und Frequenz anzuzeigen.</p>
    </section>`;
    infoByContainer.set(container, records);
    bindInfo(container);
  }

  window.AE2Modules = window.AE2Modules || {};
  window.AE2Modules.p2pVisual = { render };
})();
