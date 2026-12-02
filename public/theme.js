(() => {
  const root = document.documentElement;
  function apply(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    for (const button of document.querySelectorAll('.theme-toggle')) {
      button.setAttribute('aria-pressed', String(dark));
      button.textContent = dark ? '☀ Light' : '☾ Dark';
      button.setAttribute('aria-label','Dark mode');
    }
  }
  let dark = false;
  try { dark = localStorage.getItem('boothtopia-theme') === 'dark'; } catch {}
  apply(dark);
  document.addEventListener('DOMContentLoaded', () => {
    apply(dark);
    for (const button of document.querySelectorAll('.theme-toggle')) button.onclick = () => {
      dark = !dark;
      apply(dark);
      try { localStorage.setItem('boothtopia-theme',root.dataset.theme); } catch {}
    };
  });
})();
