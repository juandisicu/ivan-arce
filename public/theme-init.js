// Aplica el tema guardado antes de pintar, para que no parpadee.
// Archivo externo (no inline) para no abrir la CSP con 'unsafe-inline'.
(function () {
  // Marca que hay JavaScript, para que el menú del celular se pliegue sin saltos.
  document.documentElement.classList.add('js');
  try {
    var saved = localStorage.getItem('theme');
    var theme = saved === 'light' || saved === 'dark'
      ? saved
      : (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
