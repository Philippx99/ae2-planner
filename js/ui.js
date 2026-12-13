(function () {
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function showError(container, message) {
    const error = container.querySelector("[data-error]");
    if (error) {
      error.textContent = message;
      error.hidden = false;
    }
  }

  function clearError(container) {
    const error = container.querySelector("[data-error]");
    if (error) {
      error.textContent = "";
      error.hidden = true;
    }
  }

  function number(value) {
    return new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 }).format(value);
  }

  window.AE2UI = { escapeHtml, showError, clearError, number };
})();
