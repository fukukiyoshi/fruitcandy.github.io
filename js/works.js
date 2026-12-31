(() => {
  // Read the original Markdown layout so the gallery also works without JS.
  const root = document.querySelector('#article-container')
  const works = []
  let group, title, note, id
  for (const node of root.children) {
    if (node.matches('h2')) group = node.textContent
    if (node.matches('h3')) {
      title = node.textContent
      id = node.id
      note = ''
    }
    if (!node.matches('p')) continue
    const image = node.querySelector('img')
    if (image) works.push({ group, title, note, image, id })
    else note = node.textContent
  }
  if (!works.length) return
  const gallery = document.createElement('section')
  gallery.className = 'folio'
  gallery.setAttribute('aria-label', '作品画廊')
  gallery.innerHTML = `
    <div class="folio-stage">
      <div class="folio-track" tabindex="0" aria-label="左右滑动浏览作品"></div>
      <button class="folio-expand" aria-label="放大查看">⛶</button>
    </div>
    <div class="folio-panel">
      <div aria-live="polite" aria-atomic="true">
        <div class="folio-group"></div>
        <div class="folio-title"></div>
        <div class="folio-note"></div>
      </div>
      <div class="folio-nav">
        <span class="folio-count"></span>
        <button aria-label="上一张" data-step="-1">←</button>
        <button aria-label="下一张" data-step="1">→</button>
      </div>
      <div class="folio-strip" aria-label="选择作品"></div>
    </div>
    <dialog aria-label="作品大图">
      <img alt="">
      <button class="folio-close" aria-label="关闭大图">×</button>
      <button aria-label="上一张" data-step="-1">←</button>
      <button aria-label="下一张" data-step="1">→</button>
    </dialog>`
  const $ = selector => gallery.querySelector(selector)
  const track = $('.folio-track')
  const strip = $('.folio-strip')
  const zoom = $('dialog')
  const full = $('dialog img')
  let current = -1
  works.forEach(({ image }, i) => {
    const thumb = document.createElement('button')
    thumb.setAttribute('aria-label', image.alt)
    thumb.append(image.cloneNode())
    thumb.onclick = () => go(i)
    strip.append(thumb)
    image.draggable = false
    track.append(image)
  })
  root.replaceChildren(gallery)
  const number = n => String(n).padStart(2, '0')
  function select(i) {
    if (i === current || !works[i]) return
    current = i
    const item = works[i]
    $('.folio-title').textContent = item.title
    $('.folio-group').textContent = item.group
    $('.folio-note').textContent = item.note
    $('.folio-count').textContent = number(i + 1) + ' / ' + number(works.length)
    for (const button of strip.children) button.removeAttribute('aria-current')
    const thumb = strip.children[i]
    thumb.setAttribute('aria-current', 'true')
    strip.scrollLeft = thumb.offsetLeft - (strip.clientWidth - thumb.offsetWidth) / 2
    if (zoom.open) showFull()
  }
  function go(i) {
    select((i + works.length) % works.length)
    track.scrollLeft = current * track.clientWidth
  }
  function showFull() {
    full.src = works[current].image.src
    full.alt = works[current].image.alt
    if (!zoom.open) zoom.showModal()
  }
  track.onscroll = () => select(Math.round(track.scrollLeft / track.clientWidth))
  $('.folio-expand').onclick = showFull
  $('.folio-close').onclick = () => zoom.close()
  gallery.querySelectorAll('[data-step]').forEach(btn => {
    btn.onclick = () => go(current + Number(btn.dataset.step))
  })
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input, textarea, [contenteditable]')) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      go(current + (e.key === 'ArrowLeft' ? -1 : 1))
    }
    if (e.key === 'Enter' && e.target === track) showFull()
  })
  // Touch uses native snapping in the main view. Mouse dragging and the dialog use a distance threshold.
  for (const surface of [track, full]) {
    let start
    surface.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0 || (surface === track && e.pointerType !== 'mouse')) return
      start = e.clientX
      surface.setPointerCapture(e.pointerId)
    }
    surface.onpointercancel = () => { start = undefined }
    surface.onpointerup = e => {
      if (start === undefined) return
      const distance = e.clientX - start
      start = undefined
      if (Math.abs(distance) > 36) go(current + Math.sign(-distance))
      else if (surface === track) showFull()
      else zoom.close()
    }
  }
  full.draggable = false
  track.addEventListener('click', e => {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') showFull()
  })
  const initial = works.findIndex(w => '#' + encodeURIComponent(w.id) === location.hash)
  go(Math.max(0, initial))
  new ResizeObserver(() => go(current)).observe(track)
})()
