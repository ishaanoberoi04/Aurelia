/**
 * Draws the interface that appears later in the scroll once, almost transparent, while the tower is still loading.
 * The browser prepares each new shadow, gradient and typeface the first time it paints one, which takes a quarter of a
 * second on integrated graphics: here nobody is scrolling yet.
 */
export async function rehearse(ms = 700) {
  const panel = document.querySelector('.reservation')
  if (!panel) return
  const box = document.createElement('div'), pill = document.createElement('button'), copy = panel.cloneNode(true)
  box.inert = true
  box.ariaHidden = 'true'
  box.style.cssText = 'position:fixed;inset:0;overflow:hidden;opacity:.012;pointer-events:none;z-index:3;will-change:opacity'
  copy.style.margin = 0
  pill.className = 'hotspot'
  pill.innerHTML = '<span>Enter restaurant</span><i></i>'
  box.append(copy, pill)
  document.body.append(box)
  const photos = [...document.querySelectorAll('.arrival, .pool')].map(el => [el, el.style.transform, el.style.opacity])
  for (const [el] of photos) { el.style.transform = 'none'; el.style.opacity = .012 }
  await new Promise(ok => setTimeout(ok, ms))
  box.remove()
  for (const [el, transform, opacity] of photos) if (el.style.opacity === '0.012') { el.style.transform = transform; el.style.opacity = opacity } // unless the visitor already scrolled there
}
