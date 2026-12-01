// Runs before the page paints so there's no flash of the wrong theme. Keep in sync with src/lib/theme.ts.
try {
  var choice = localStorage.getItem('sura.theme')
  var light = choice === 'light' || (choice === 'system' && window.matchMedia('(prefers-color-scheme: light)').matches)
  document.documentElement.dataset.theme = light ? 'light' : 'dark'
  document.querySelector('meta[name="theme-color"]').setAttribute('content', light ? '#f4f4f1' : '#0c0d0e')
} catch (e) {
  document.documentElement.dataset.theme = 'dark'
}
