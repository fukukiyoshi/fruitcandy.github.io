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
  gallery.className = 'drift'
  gallery.setAttribute('aria-label', '作品画廊')
  gallery.innerHTML = `
    <div class="drift-tools">
      <button class="motion"></button>
      <button class="overview"></button>
    </div>
    <div class="drift-field"></div>
    <dialog aria-labelledby="art-title" aria-describedby="art-note">
      <div class="art-detail">
        <img draggable="false" alt="">
        <div class="art-info" aria-live="polite">
          <div class="art-group"></div>
          <div id="art-title"></div>
          <div id="art-note"></div>
          <div class="art-nav">
            <span></span>
            <button aria-label="上一张" data-step="-1">←</button>
            <button aria-label="下一张" data-step="1">→</button>
          </div>
        </div>
        <button class="art-close" aria-label="关闭" autofocus>×</button>
      </div>
    </dialog>`
  const $ = selector => gallery.querySelector(selector)
  const field = $('.drift-field')
  const dialog = $('dialog')
  const large = $('dialog img')
  const motion = $('.motion')
  const overview = $('.overview')
  const number = n => String(n).padStart(2, '0')
  let current = 0
  let tabbing = false
  document.addEventListener('keydown', e => { tabbing = e.key === 'Tab' })
  document.addEventListener('pointerdown', () => { tabbing = false })
  function show(i) {
    current = (i + works.length) % works.length
    const item = works[current]
    large.src = item.image.src
    large.alt = item.image.alt
    $('.art-group').textContent = item.group
    $('#art-title').textContent = item.title
    $('#art-note').textContent = item.note
    $('.art-nav span').textContent = number(current + 1) + ' / ' + number(works.length)
    if (!dialog.open) dialog.showModal()
  }
  // Vertical centre, width, tilt and initial progress for both screen sizes.
  const layout = [
    [25, 16, -5, .83, 17, .76], [70, 14, 4, .71, 50, .57],
    [30, 12, 5, .64, 81, .89], [76, 17, -4, .46, 16, .41],
    [21, 14, -3, .45, 47, .22], [67, 13, 5, .24, 84, .55],
    [29, 15, 3, .26, 18, .08], [75, 16, -5, .94, 52, .91],
    [20, 12, -6, .07, 80, .20]
  ]
  works.forEach(({ image, title }, i) => {
    const [y, size, tilt, progress, mobileY, mobileProgress] = layout[i % layout.length]
    const card = document.createElement('button')
    card.className = 'drift-card'
    card.setAttribute('aria-label', '查看' + image.alt)
    const duration = (i % 2 ? 61 : 72) + i * .14
    card.style.cssText = `--y:${y}%;--mobile-y:${mobileY}%;--size:${size};--tilt:${tilt}deg;
      --duration:${duration}s;--delay:${-progress * duration}s;
      --phone-speed:${37 + (i % 3) * 3.4 + i * .044}s;--phone-delay:${-mobileProgress * (37 + (i % 3) * 3.4 + i * .044)}s`
    const paper = document.createElement('span')
    const caption = document.createElement('span')
    caption.textContent = title
    image.draggable = false
    paper.append(image, caption)
    card.append(paper)
    card.onclick = () => show(i)
    card.onfocus = () => {
      if (!tabbing || !card.matches(':focus-visible') || gallery.classList.contains('grid')) return
      const rect = card.getBoundingClientRect()
      if (rect.left < 0 || rect.right > innerWidth) setGrid(true)
      else card.classList.add('key-focus')
    }
    card.onblur = () => card.classList.remove('key-focus')
    field.append(card)
  })
  function setGrid(enabled) {
    gallery.classList.toggle('grid', enabled)
    overview.textContent = enabled ? '漂浮画廊' : '全部作品'
    motion.hidden = enabled
  }
  function pause(enabled) {
    gallery.classList.toggle('paused', enabled)
    motion.textContent = enabled ? '▷ 继续漂移' : 'Ⅱ 暂停漂移'
  }
  pause(false)
  setGrid(matchMedia('(prefers-reduced-motion: reduce)').matches)
  motion.onclick = () => pause(!gallery.classList.contains('paused'))
  overview.onclick = () => setGrid(!gallery.classList.contains('grid'))
  $('.art-close').onclick = () => dialog.close()
  dialog.onclick = e => { if (e.target === dialog) dialog.close() }
  dialog.querySelectorAll('[data-step]').forEach(button => {
    button.onclick = () => show(current + Number(button.dataset.step))
  })
  dialog.onkeydown = e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      show(current + (e.key === 'ArrowLeft' ? -1 : 1))
    }
  }
  let start
  large.onpointerdown = e => {
    if (!e.isPrimary) return
    start = e.clientX
    large.setPointerCapture(e.pointerId)
  }
  large.onpointercancel = () => { start = undefined }
  large.onpointerup = e => {
    if (start === undefined) return
    const dx = start - e.clientX
    if (Math.abs(dx) > 42) show(current + Math.sign(dx))
    start = undefined
  }
  root.replaceChildren(gallery)
  const initial = works.findIndex(w => '#' + encodeURIComponent(w.id) === location.hash)
  if (initial !== -1) show(initial)
})()

