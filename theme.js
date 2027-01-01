// Follows the device setting until the person picks a theme.
(() => {
  const media = matchMedia('(prefers-color-scheme: dark)');
  const saved = () => { try { return localStorage.getItem('oddpage-theme'); } catch { return null; } };
  let choice = saved();
  const apply = () => {
    const dark = choice ? choice === 'dark' : media.matches;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.getElementById('theme-toggle')?.setAttribute('aria-pressed', String(dark));
  };
  apply();
  media.addEventListener('change', apply);
  document.addEventListener('DOMContentLoaded', () => {
    apply();
    document.getElementById('theme-toggle').addEventListener('click', () => {
      choice = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('oddpage-theme', choice); } catch {}
      apply();
    });
  });
})();
