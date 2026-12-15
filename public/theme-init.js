// Aplica el tema guardado antes de pintar, para que no parpadee.
// Archivo externo (no inline) para no abrir la CSP con 'unsafe-inline'.
(function () {
  // Marca que hay JavaScript, para que el menú del celular se pliegue sin saltos.
  document.documentElement.classList.add('js');
  // Video de fondo de la portada en bucle: solo sin "reducir movimiento" y sin ahorro de datos (src/components/HeroVideo.astro).
  try {
    var quiet = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var saveData = navigator.connection && navigator.connection.saveData === true;
    if (!quiet && !saveData) document.documentElement.classList.add('motion');
  } catch (e) {}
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
