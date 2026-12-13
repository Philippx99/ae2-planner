(function () {
  const { escapeHtml, showError, clearError, number } = window.AE2UI;

  function render(container) {
    container.innerHTML = `
      <section class="tool-intro">
        <div><p class="eyebrow">CRAFTING-AUTOMATION</p><h2>Crafting-CPU-Planer</h2><p>Plane Speicherbausteine und zusätzliche Parallelität anhand deiner konfigurierten Annahmen.</p></div>
      </section>
      <p class="notice" data-note></p>
      <section class="tool-panel">
        <form id="cpu-form" class="form-grid">
          <label>Planungsbedarf (Beispieleinheiten)<input name="capacity" type="number" min="1" step="1" value="128" required></label>
          <label>Gleichzeitige Aufträge<input name="jobs" type="number" min="1" step="1" value="1" required></label>
          <label>CPU-Speichertyp<select name="storage" required></select></label>
          <button class="primary-button" type="submit">CPU-Bedarf berechnen</button>
        </form>
        <p class="form-error" data-error hidden></p>
      </section>
      <section id="cpu-result" class="result-grid" aria-live="polite"></section>`;

    const form = container.querySelector("#cpu-form");
    const results = container.querySelector("#cpu-result");
    let data;

    try {
      const saved = window.AE2State.read("cpu", { capacity: 128, jobs: 1, storage: "" });
      form.elements.capacity.value = saved.capacity;
      form.elements.jobs.value = saved.jobs;
    } catch (error) {
      showError(container, error.message);
    }

    window.AE2Data.load().then(loaded => {
      data = loaded;
      const options = data.cpuStorageOptions || [];
      const settings = data.cpuSettings;
      if (!options.length || options.some(option => !Number.isSafeInteger(option.capacity) || option.capacity < 1) ||
          !settings || !Number.isSafeInteger(settings.baseParallelJobs) || settings.baseParallelJobs < 1 ||
          !Number.isSafeInteger(settings.parallelJobsPerProcessor) || settings.parallelJobsPerProcessor < 1) {
        throw new Error("Hinterlege gültige CPU-Speicher und Parallelitätswerte in data/catalog.json.");
      }
      if (data.dataNote) {
        container.querySelector("[data-note]").textContent = data.dataNote;
      } else {
        container.querySelector("[data-note]").hidden = true;
      }
      form.elements.storage.innerHTML = options.map(option =>
        `<option value="${escapeHtml(option.id)}">${escapeHtml(option.name)} · ${number(option.capacity)} Beispieleinheiten</option>`
      ).join("");
      const saved = window.AE2State.read("cpu", { capacity: 128, jobs: 1, storage: "" });
      if (options.some(option => option.id === saved.storage)) form.elements.storage.value = saved.storage;
      form.addEventListener("submit", calculate);
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    }).catch(error => showError(container, error.message));

    function calculate(event) {
      event.preventDefault();
      clearError(container);
      const capacityNeeded = Number(form.elements.capacity.value);
      const jobs = Number(form.elements.jobs.value);
      if (!Number.isSafeInteger(capacityNeeded) || capacityNeeded < 1) {
        return showError(container, "Der Planungsbedarf muss eine positive ganze Zahl sein.");
      }
      if (!Number.isSafeInteger(jobs) || jobs < 1) {
        return showError(container, "Gib mindestens einen gleichzeitigen Auftrag als ganze Zahl an.");
      }
      const option = data.cpuStorageOptions.find(item => item.id === form.elements.storage.value);
      if (!option) return showError(container, "Wähle einen verfügbaren CPU-Speichertyp aus.");
      const storageComponents = Math.ceil(capacityNeeded / option.capacity);
      const processors = Math.ceil(Math.max(0, jobs - data.cpuSettings.baseParallelJobs) / data.cpuSettings.parallelJobsPerProcessor);
      const capacityAvailable = storageComponents * option.capacity;
      if (!Number.isSafeInteger(storageComponents) || !Number.isSafeInteger(processors) || !Number.isSafeInteger(capacityAvailable)) {
        return showError(container, "Die Planung liegt außerhalb des unterstützten Zahlenbereichs.");
      }
      results.innerHTML = `
        <section class="tool-panel"><h3>CPU-Speicher</h3><ul class="result-list">
          <li><span>Benötigte Speicherbausteine</span><strong>${number(storageComponents)}</strong></li>
          <li><span>Verfügbare Beispieleinheiten</span><strong>${number(capacityAvailable)}</strong></li>
          <li><span>Freie Beispieleinheiten</span><strong>${number(capacityAvailable - capacityNeeded)}</strong></li>
        </ul></section>
        <section class="tool-panel"><h3>Parallelität</h3><ul class="result-list">
          <li><span>Gewünschte gleichzeitige Aufträge</span><strong>${number(jobs)}</strong></li>
          <li><span>Zusätzliche Beispiel-Koprozessoren</span><strong>${number(processors)}</strong></li>
        </ul></section>`;
      window.AE2State.write("cpu", { capacity: capacityNeeded, jobs, storage: option.id });
    }
  }

  window.AE2Modules = window.AE2Modules || {};
  window.AE2Modules.cpu = { render };
})();
