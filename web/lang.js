// Do zabanein: page ki likhai Roman Urdu hai, English har element ke data-en mein (hamari apni likhai, kisi user ki nahi).
(() => {
  const root = document.documentElement, btn = document.getElementById('lang'), nodes = [...document.querySelectorAll('[data-en]')];
  nodes.forEach(n => { n.dataset.ur = n.innerHTML; });
  const put = () => { const en = root.lang === 'en'; nodes.forEach(n => { n.innerHTML = en ? n.dataset.en : n.dataset.ur; }); btn.textContent = en ? 'Urdu' : 'English'; btn.lang = en ? 'ur-Latn' : 'en'; };
  btn.addEventListener('click', () => { root.lang = root.lang === 'en' ? 'ur-Latn' : 'en'; put(); try { localStorage.setItem('boss-lang', root.lang === 'en' ? 'en' : 'ur'); } catch {} document.dispatchEvent(new Event('boss:lang')); });
  put();
})();
