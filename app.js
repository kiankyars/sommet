import {peaks} from './peaks.js'
import {createMap} from './map.js'

const byId = id => document.getElementById(id)
const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`
const date = p => new Date(p.date+'T12:00:00Z').toLocaleDateString('en-US', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'})
const searchText = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ß', 'ss')
const photo = p => './assets/photos/' + p.id + '.webp'
const viewer = byId('viewer')
const query = byId('query')
const sort = byId('sort-by')
let feet = false
let filtered = peaks
let current, viewing, gallery, toastTimer
const atlas = createMap({select, openPhoto})
const height = p => Math.round(p.elevation * (feet ? 3.28084 : 1)).toLocaleString('en-US') + (feet ? ' ft' : ' m')

function renderStats() {
  const highest = peaks.reduce((a,b) => a.elevation > b.elevation ? a : b)
  byId('stats').innerHTML = [
    ['mountain', peaks.length, 'Peaks'],
    ['globe', new Set(peaks.map(p => p.country)).size, 'Countries'],
    ['flag', height(highest), 'Highest peak'],
  ].map(([symbol, value, label]) =>
    `<div class="stat"><div>${icon(symbol)}${value}</div><span>${label}</span></div>`
  ).join('')
  byId('units').innerHTML = feet ? 'ft <span>/</span> <b>m</b>' : 'm <span>/</span> <b>ft</b>'
  byId('units').setAttribute('aria-label', feet ? 'Switch to metres' : 'Switch to feet')
}

function renderItems() {
  const list = byId('list')
  const grid = byId('gallery')
  list.replaceChildren()
  grid.replaceChildren()
  for (const peak of filtered) {
    const row = document.createElement('button')
    row.className = 'row'
    row.dataset.id = peak.id
    row.setAttribute('aria-current', String(peak === current))
    const details = `<span class="identity"><strong>${peak.name}</strong><span class="place">${peak.place}, ${peak.country}</span></span>
      <span class="numbers"><b>${height(peak)}</b><span class="date">${date(peak)}</span></span>`
    row.innerHTML = `<img src="${photo(peak)}" alt="">${details}`
    row.onclick = () => {
      if (current === peak) openPhoto(peak)
      else select(peak)
    }
    list.append(row)
    if (gallery) {
      const tile = document.createElement('button')
      tile.className = 'tile'
      tile.innerHTML = `<img src="${photo(peak)}" alt="${peak.alt}"><span class="caption">${details}</span>`
      tile.onclick = () => openPhoto(peak)
      grid.append(tile)
    }
  }
  if (!filtered.length) {
    const empty = document.createElement('div')
    empty.className = 'empty'
    empty.innerHTML = 'No matching peaks.<button>Clear search</button>'
    empty.querySelector('button').onclick = () => {query.value = ''; filter(); query.focus()}
    const results = gallery ? grid : list
    results.append(empty)
  }
}

function select(peak) {
  current = peak
  for (const row of byId('list').children) {
    const selected = row.dataset.id === peak?.id
    row.setAttribute('aria-current', String(selected))
    if (selected) row.scrollIntoView({block:'nearest'})
  }
  atlas.display(filtered, current)
  updateLink()
}

function filter() {
  const term = searchText(query.value.trim())
  filtered = peaks.filter(p => searchText([p.name, p.country, p.place, p.area, p.stop, p.date].join(' ')).includes(term))
  const compare = {
    name:(a,b) => a.name.localeCompare(b.name),
    latest:(a,b) => b.date.localeCompare(a.date),
    highest:(a,b) => b.elevation - a.elevation,
    country:(a,b) => a.country.localeCompare(b.country) || a.name.localeCompare(b.name),
  }[sort.value]
  if (compare) filtered.sort(compare)
  document.querySelector('.sort span').textContent = sort.selectedOptions[0].textContent
  if ((current || term) && !filtered.includes(current)) current = filtered[0]
  renderItems()
  byId('list').scrollTop = byId('gallery').scrollTop = 0
  if (!gallery) {
    atlas.display(filtered, current)
    updateLink()
  }
}

function view(showGallery, peak = current) {
  gallery = showGallery
  document.body.classList.toggle('gallery', gallery)
  byId('gallery').hidden = !gallery
  document.querySelector('.atlas').hidden = gallery
  byId('show-gallery').setAttribute('aria-pressed', gallery)
  byId('show-map').setAttribute('aria-pressed', !gallery)
  renderItems()
  if (!gallery) select(peak)
  else updateLink()
}

function updateLink() {
  const hash = gallery ? 'gallery' : current?.id || 'all'
  history.replaceState(null, '', '#' + hash)
}

function renderPhoto() {
  const p = viewing
  byId('full-photo').src = photo(p)
  byId('full-photo').alt = p.alt
  byId('counter').textContent = (filtered.indexOf(p)+1) + ' / ' + filtered.length
  document.querySelector('.paging').style.visibility = filtered.length > 1 ? '' : 'hidden'
  byId('details').innerHTML = `
    <time datetime="${p.date}">${date(p)}</time>
    <h2 id="detail-name">${p.name}</h2>
    <p>${p.area}, ${p.country}</p>
    <dl>
      <dt>Peak elevation</dt><dd>${height(p)}</dd>
      <dt>My stop</dt><dd>${p.stop}</dd>
    </dl>
    ${p.note ? '<p class="note">'+p.note+'</p>' : ''}
    <a class="source" href="${p.source}" target="_blank" rel="noopener">About this mountain${icon('north-east')}</a>`
}

function openPhoto(peak) {
  viewing = peak
  renderPhoto()
  if (!viewer.open) viewer.showModal()
}
function step(direction) {
  const i = filtered.indexOf(viewing)
  openPhoto(filtered[(i + direction + filtered.length) % filtered.length])
}
byId('prev').onclick = () => step(-1)
byId('next').onclick = () => step(1)
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') step(-1)
  if (event.key === 'ArrowRight') step(1)
})
byId('locate').onclick = () => {viewer.close(); view(false, viewing)}
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', e => {
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close()
  })
}
byId('credits').onclick = () => byId('about').showModal()

async function share(hash) {
  const url = new URL(location.href)
  url.hash = hash
  try {
    await navigator.clipboard.writeText(url.href)
    const toast = byId('toast')
    const parent = viewer.open ? viewer : document.body
    parent.append(toast)
    toast.textContent = 'Link copied'
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {toast.textContent = ''}, 2300)
  } catch {
    window.prompt('Copy link', url.href)
  }
}
byId('share-button').onclick = () => share(gallery ? 'gallery' : current?.id || 'all')
byId('share-peak').onclick = () => share(viewing.id)
byId('show-map').onclick = () => view(false)
byId('show-gallery').onclick = () => view(true)
byId('fit').onclick = () => {
  if (query.value) {query.value = ''; filter()}
  select(null)
}
byId('units').onclick = () => {
  feet = !feet
  atlas.units(feet)
  renderStats()
  renderItems()
}
query.oninput = filter
sort.onchange = filter
function route() {
  const id = location.hash.slice(1)
  const peak = peaks.find(p => p.id === id)
  if (query.value) {query.value = ''; filter()}
  current = id === 'all' ? null : peak || peaks[0]
  view(id === 'gallery')
}
window.addEventListener('hashchange', route)
renderStats()
route()
