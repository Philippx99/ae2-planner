(function () {
  const { escapeHtml, showError, clearError, number } = window.AE2UI;

  function expandRequirements(targetItem, amount, recipesByOutput, itemNames) {
    const materials = new Map();
    const operations = new Map();

    function expand(itemId, needed, path) {
      if (path.includes(itemId)) {
        throw new Error("Die Rezeptdaten enthalten einen Kreislauf. Prüfe die Zutaten der Rezepte in data/catalog.json.");
      }
      const recipe = recipesByOutput.get(itemId);
      if (!recipe) {
        const materialCount = (materials.get(itemId) || 0) + needed;
        if (!Number.isSafeInteger(materialCount)) {
          throw new Error("Der Materialbedarf ist zu groß. Reduziere die gewünschte Menge.");
        }
        materials.set(itemId, materialCount);
        return;
      }
      const crafts = Math.ceil(needed / recipe.outputCount);
      if (!Number.isSafeInteger(crafts) || crafts < 1) {
        throw new Error("Der Rezeptbedarf ist zu groß. Reduziere die gewünschte Menge.");
      }
      const operationCount = (operations.get(recipe.name) || 0) + crafts;
      if (!Number.isSafeInteger(operationCount)) {
        throw new Error("Der Rezeptbedarf ist zu groß. Reduziere die gewünschte Menge.");
      }
      operations.set(recipe.name, operationCount);
      recipe.ingredients.forEach(ingredient => {
        if (!itemNames.has(ingredient.item)) {
          throw new Error(`Unbekannter Gegenstand „${ingredient.item}“ in Rezept „${recipe.name}“.`);
        }
        const ingredientCount = ingredient.count * crafts;
        if (!Number.isSafeInteger(ingredientCount) || ingredientCount < 1) {
          throw new Error("Die Rezeptdaten ergeben eine ungültige Zutatenmenge.");
        }
        expand(ingredient.item, ingredientCount, [...path, itemId]);
      });
    }

    expand(targetItem, amount, []);
    return { materials, operations };
  }

  function render(container) {
    container.innerHTML = `
      <section class="tool-intro">
        <div><p class="eyebrow">MATERIALPLANUNG</p><h2>Rezept-Rechner</h2><p>Berechne Rohstoffe und Crafting-Schritte für ein Zielprodukt.</p></div>
      </section>
      <p class="notice" data-note></p>
      <section class="tool-panel">
        <form id="crafting-form" class="form-grid">
          <label>Zielprodukt<select name="recipe" required></select></label>
          <label>Benötigte Menge<input name="amount" type="number" min="1" step="1" value="1" required></label>
          <button class="primary-button" type="submit">Bedarf berechnen</button>
        </form>
        <p class="form-error" data-error hidden></p>
      </section>
      <section id="crafting-result" class="result-grid" aria-live="polite"></section>`;

    const form = container.querySelector("#crafting-form");
    const select = form.elements.recipe;
    const amountInput = form.elements.amount;
    const results = container.querySelector("#crafting-result");

    try {
      const saved = window.AE2State.read("crafting", { recipe: "", amount: 1 });
      if (Number.isSafeInteger(saved.amount) && saved.amount > 0) amountInput.value = saved.amount;
    } catch (error) {
      showError(container, error.message);
    }

    window.AE2Data.load().then(data => {
      const items = Array.isArray(data.items) ? data.items : [];
      const recipes = Array.isArray(data.recipes) ? data.recipes : [];
      if (items.some(item => !item || typeof item.id !== "string" || !item.id || typeof item.name !== "string" || !item.name)) {
        throw new Error("Rezeptdaten in data/catalog.json enthalten einen ungültigen Gegenstand.");
      }
      const itemNames = new Map(items.map(item => [item.id, item.name]));
      if (recipes.some(recipe => !recipe || typeof recipe.id !== "string" || !recipe.id ||
            typeof recipe.name !== "string" || !recipe.name ||
            !itemNames.has(recipe.outputItem) ||
            !Number.isSafeInteger(recipe.outputCount) || recipe.outputCount < 1 ||
            !Array.isArray(recipe.ingredients) ||
            recipe.ingredients.some(ingredient => !ingredient ||
              !itemNames.has(ingredient.item) ||
              !Number.isSafeInteger(ingredient.count) || ingredient.count < 1))) {
        throw new Error("Rezeptdaten in data/catalog.json müssen gültige Produkte sowie positive ganze Mengen enthalten.");
      }
      const recipesByOutput = new Map(recipes.map(recipe => [recipe.outputItem, recipe]));

      select.innerHTML = recipes.map(recipe =>
        `<option value="${escapeHtml(recipe.id)}">${escapeHtml(recipe.name)}</option>`
      ).join("");
      if (recipes.length) select.value = recipes[recipes.length - 1].id;
      const saved = window.AE2State.read("crafting", { recipe: "", amount: 1 });
      if (recipes.some(recipe => recipe.id === saved.recipe)) select.value = saved.recipe;
      if (data.dataNote) {
        const note = container.querySelector("[data-note]");
        note.textContent = data.dataNote;
        note.hidden = false;
      } else {
        container.querySelector("[data-note]").hidden = true;
      }
      if (!recipes.length) showError(container, "Es sind noch keine Rezepte eingetragen. Ergänze sie in data/catalog.json.");

      form.addEventListener("submit", event => {
        event.preventDefault();
        clearError(container);
        const amount = Number(amountInput.value);
        const selected = recipes.find(recipe => recipe.id === select.value);
        if (!selected) return showError(container, "Wähle ein verfügbares Rezept aus.");
        if (!Number.isSafeInteger(amount) || amount < 1) return showError(container, "Gib eine ganze Menge größer als 0 ein.");
        try {
          const result = expandRequirements(selected.outputItem, amount, recipesByOutput, itemNames);
          const materialRows = [...result.materials].map(([id, count]) =>
            `<tr><td>${escapeHtml(itemNames.get(id) || id)}</td><td>${number(count)}</td></tr>`
          ).join("");
          const operationRows = [...result.operations].map(([name, count]) =>
            `<li><span>${escapeHtml(name)}</span><strong>${number(count)}×</strong></li>`
          ).join("");
          results.innerHTML = `
            <section class="tool-panel"><h3>Benötigte Grundmaterialien</h3>
              <div class="table-wrap"><table><thead><tr><th>Material</th><th>Menge</th></tr></thead><tbody>${materialRows}</tbody></table></div>
            </section>
            <section class="tool-panel"><h3>Crafting-Schritte</h3><ul class="result-list">${operationRows}</ul></section>`;
          window.AE2State.write("crafting", { recipe: selected.id, amount });
        } catch (error) {
          showError(container, error.message);
        }
      });
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    }).catch(error => showError(container, error.message));
  }

  window.AE2Modules = window.AE2Modules || {};
  window.AE2Modules.crafting = { render };
})();
