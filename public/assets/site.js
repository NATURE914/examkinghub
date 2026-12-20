// Count the homepage stats up when they scroll into view (skipped for reduced motion).
const stats = document.querySelectorAll('[data-target]')
if (stats.length && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const run = el => {
    const target = Number(el.dataset.target), suffix = el.dataset.suffix || '', start = performance.now()
    const step = now => {
      const p = Math.min((now - start) / 1400, 1)
      el.textContent = Math.round(target * p).toLocaleString('en-NG') + suffix
      if (p < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }
  const io = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { run(entry.target); io.unobserve(entry.target) }
  }), { threshold: 0.5 })
  stats.forEach(el => { el.textContent = '0' + (el.dataset.suffix || ''); io.observe(el) })
}
