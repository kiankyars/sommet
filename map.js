const regions = [
  ['rockies', [[45.08904, -130.78125], [58.07788, -106.875]]],
  ['quebec', [[39.90974, -81.5625], [51.61802, -64.6875]]],
  ['california', [[31.95216, -132.1875], [44.08759, -113.90625]]],
  ['europe', [[34.30714, 2.8125], [56.55948, 23.90625]]],
]

const cities = [
  ['Grande Cache', 53.89, -119.12], ['Whitecourt', 54.14, -115.68], ['Grande Prairie', 55.17, -118.8],
  ['McBride', 53.3, -120.17], ['Valemount', 52.83, -119.26], ['Clearwater', 51.65, -120.04],
  ['Edmonton', 53.55, -113.49], ['Calgary', 51.05, -114.07], ['Hinton', 53.4, -117.58],
  ['Jasper', 52.87, -118.08], ['Banff', 51.18, -115.57], ['Prince George', 53.92, -122.75],
  ['Red Deer', 52.27, -113.81], ['Golden', 51.3, -116.96], ['Kamloops', 50.67, -120.33],
  ['Kelowna', 49.89, -119.50], ['Revelstoke', 50.99, -118.2], ['Vancouver', 49.28, -123.12],
  ['Victoria', 48.43, -123.36], ['Seattle', 47.61, -122.33], ['Whistler', 50.12, -122.96],
  ['San Francisco', 37.77, -122.42], ['Oakland', 37.8, -122.27], ['San Jose', 37.34, -121.89],
  ['Sacramento', 38.58, -121.49], ['Monterey', 36.6, -121.89], ['Santa Rosa', 38.44, -122.71],
  ['Lake Tahoe', 39.09, -120.04], ['Montréal', 45.5, -73.57], ['Ottawa', 45.42, -75.7],
  ['Québec', 46.81, -71.21], ['Burlington', 44.47, -73.21], ['Sherbrooke', 45.4, -71.9],
  ['Gaeta', 41.21, 13.57], ['Anzio', 41.45, 12.62], ['Civitavecchia', 42.09, 11.79],
  ['Roma', 41.9, 12.5], ['Napoli', 40.85, 14.27], ['Latina', 41.47, 12.9],
  ['Bari', 41.12, 16.87], ['L’Aquila', 42.35, 13.4], ['Pescara', 42.46, 14.21],
  ['Sabaudia', 41.3, 13.03], ['Dresden', 51.05, 13.74], ['Praha', 50.08, 14.43],
  ['Leipzig', 51.34, 12.37], ['Berlin', 52.52, 13.41], ['Wrocław', 51.11, 17.03],
]
const geography = [
  ['British Columbia', 52.39, -122.7], ['Alberta', 54.86, -115.1],
  ['Canadian Rockies', 51.93, -118.03, 'range', 50],
  ['Coast Mountains', 51.8, -125, 'range', 50], ['Pacific Ocean', 47.8, -127, 'ocean'],
  ['California', 37.7, -120.24], ['Pacific Ocean', 36.82, -124.1, 'ocean'],
  ['Québec', 46.73, -74.56], ['Ontario', 45.13, -77.65],
  ['Italy', 42.7, 12.3], ['Tyrrhenian Sea', 40.25, 11.85, 'ocean'],
  ['Adriatic Sea', 42.42, 16, 'ocean'], ['Germany', 51.3, 10.97],
  ['Czechia', 49.5, 15.12], ['Poland', 52.14, 17.13],
]
const worldLabels = [
  ['Canada', 59.6, -97], ['United States', 38.8, -98], ['Mexico', 23.1, -102.5],
  ['Greenland', 73, -40], ['Atlantic Ocean', 34.5, -42, 'ocean'],
  ['Pacific Ocean', 23, -139, 'ocean'], ['Europe', 53.9, 24], ['Africa', 22, 16],
  ['South America', -12, -60], ['Asia', 50, 95], ['Australia', -25, 135],
]

function flag(active) {
  return `<svg viewBox="0 0 34 42" aria-hidden="true">
    <circle cx="8.5" cy="35.5" r="5" fill="#fcf9ec"/>
    <circle cx="8.5" cy="35.5" r="3.5" fill="#db5220"/>
    <path d="M8.5 34V3" stroke="#253c31" stroke-width="2.4"/>
    <path d="M9 4Q14 1 20 4T32 5L27 12l4 7q-6 2-12-1T9 18Z" fill="${active ? '#ed5924' : '#245045'}" stroke="#fff8e0" stroke-width="1.5"/>
  </svg>`
}

export function createMap({select, openPhoto}) {
  const map = L.map('map', {
    zoomControl: false, attributionControl: false, zoomSnap: .1, zoomDelta: .75,
    minZoom: 1.3, maxZoom: 9, maxBounds: [[-85, -180], [85, 180]],
    maxBoundsViscosity: 1, zoomAnimation: false,
  })
  map.setView([53, -117], 7)
  const container = map.getContainer()
  const compass = document.querySelector('.compass')
  const scale = L.control.scale({imperial: false, maxWidth: 95}).addTo(map)
  const layer = L.layerGroup().addTo(map)
  const world = L.imageOverlay('./assets/maps/world.webp', [[-85.05113, -180], [85.05113, 180]], {zIndex: 1})
  const relief = regions.map(([name, bounds]) =>
    L.imageOverlay('./assets/maps/' + name + '.webp', bounds, {zIndex: 2}))
  let current, shown = [], onTarget = true

  function put(point, html, zIndex, action, label) {
    const template = document.createElement('template')
    template.innerHTML = html
    const element = action ? document.createElement('button') : template.content.firstElementChild
    if (action) {
      const content = template.content.firstElementChild
      element.className = content.className
      element.append(...content.childNodes)
      element.setAttribute('aria-label', label)
      element.addEventListener('click', action)
      L.DomEvent.disableClickPropagation(element)
    }
    const icon = L.divIcon({className: 'pin-wrap', iconSize: [0, 0], html: element})
    const m = L.marker(point, {icon, keyboard: false, interactive: false, zIndexOffset: zIndex, alt: ''})
    layer.addLayer(m)
    if (action) m.getElement().style.pointerEvents = 'auto'
    return element
  }

  function layout() {
    const {x:w, y:h} = map.getSize()
    const small = w < 540 || h < 470
    const card = Math.round(Math.min(w * (small ? .38 : .34), h * .52, 298))
    const offsetX = Math.min(w * .18, card * .69)
    const center = L.point(w/2 - offsetX, h * (small ? .525 : .51))
    const gap = Math.min(w * .135, 116)
    return {card, center, gap, small}
  }

  function focus() {
    if (!container.clientWidth) return
    const size = map.getSize()
    const {center, small} = layout()
    let zoom, target
    if (current) {
      zoom = Math.min(7.7, Math.max(5.9, 6.96 + Math.log2(size.y / 760)))
      if (current.country !== 'Canada' || current.id === 'mount-royal') zoom += .45
      const shift = size.divideBy(2).subtract(center)
      target = map.unproject(map.project(current.point, zoom).add(shift), zoom)
    } else {
      const bounds = L.latLngBounds(shown.map(p => p.point))
      if (!bounds.isValid()) return
      const pad = L.point(small ? 45 : 90, small ? 80 : 100)
      zoom = Math.max(map.getMinZoom(), Math.min(8.4, map.getBoundsZoom(bounds, false, pad.multiplyBy(2))))
      target = map.unproject(map.project(bounds.getNorthEast(), zoom).add(map.project(bounds.getSouthWest(), zoom)).divideBy(2), zoom)
    }
    map.setView(target, zoom, {animate: false, reset: true})
    onTarget = true
  }

  function draw() {
    const {x:w,y:h} = map.getSize()
    const {card, gap, small} = layout()
    const zoom = map.getZoom()
    const bounds = map.getBounds()
    const xy = p => map.latLngToContainerPoint(p)
    const at = p => map.containerPointToLatLng(p)
    const rects = [[w - 125, 0, w, 68], [w - 66, 68, w, 171]]
    compass.hidden = shown.some(peak => {
      const {x,y} = xy(peak.point)
      return x > -20 && y > 0 && x < 95 && y < 135
    })
    if (!compass.hidden) rects.push([0, 0, 93, 110])
    const free = ([l,t,r,b]) => rects.every(([x,y,u,v]) => x>r || y>b || u<l || v<t)
    layer.clearLayers()
    world.addTo(map)
    for (const overlay of relief) {
      if (zoom >= 5.3 && overlay.getBounds().intersects(bounds)) overlay.addTo(map)
      else overlay.remove()
    }
    document.getElementById('zoom-in').disabled = zoom >= map.getMaxZoom()
    document.getElementById('zoom-out').disabled = zoom <= map.getMinZoom() + .001

    if (current) {
      const p = xy(current.point)
      const x = p.x + gap
      const y = p.y + card * (small ? .37 : .39)
      const curve = `M14 -16 Q${gap*.73} -15 ${gap+30} ${-card*.34}`
      put(current.point, `<svg class="leader" aria-hidden="true"><path d="${curve}" stroke="#fffde7" stroke-width="4"/><path d="${curve}" stroke="#9c482e" stroke-dasharray="5 5" stroke-width="2"/></svg>`, 1300)
      put(current.point, `<span class="flag-pin selected">${flag(true)}</span>`, 1500, () => openPhoto(current), current.name)
      const photo = put(at([x,y]), `<span class="postcard"><img src="./assets/photos/${current.id}.webp" alt="">
        <strong>${current.name}</strong><svg><use href="#expand"/></svg></span>`, 1900,
        () => openPhoto(current), 'Open photo of ' + current.name)
      const wrap = photo.parentElement
      wrap.classList.add('card-wrap')
      wrap.style.setProperty('--card', card + 'px')
      wrap.style.width = card + 'px'
      rects.push([x-10,y-card*1.24,x+card+10,y+12],[p.x-20,p.y-65,p.x+44,p.y+8])
    }

    const groups = []
    for (const peak of shown) {
      if (peak === current || !bounds.contains(peak.point)) continue
      const pos = xy(peak.point)
      let group = zoom < 7.5 && groups.find(g => g.pos.distanceTo(pos) < (small ? 49 : 60))
      if (!group) {
        group = {pos, peaks: []}
        groups.push(group)
      }
      group.peaks.push(peak)
    }
    const anchors = current ? [xy(current.point)] : []
    for (const group of groups) {
      const {peaks, pos} = group
      const peak = peaks[0], clustered = peaks.length > 1
      const label = clustered ? peaks.length + ' peaks' : peak.name
      const width = label.length * (small ? 6 : 6.7) + 15
      let {x,y} = pos
      if (anchors.some(anchor => pos.distanceTo(anchor) < 34)) {
        x -= 15
        y += 42
        put(peak.point, '<svg class="leader"><path d="M0 0l-15 42" stroke="#385048" stroke-dasharray="3 3"/></svg>', 900)
      }
      anchors.push(pos)
      const left = x + width + 28 > w || (x > width + 10 && !free([x+18,y-33,x+width+25,y]))
      const start = left ? x - width - 10 : x+22
      const text = start >= 2 && start+width < w && free([start,y-30,start+width-8,y-3])
      rects.push([x-12,y-46,x+30,y+10])
      if (text) rects.push([start,y-42,start+width,y+5])
      const css = 'flag-pin' + (left ? ' left' : '') + (clustered ? ' cluster' : '')
      put(at([x,y]), `<span class="${css}">${flag(false)}${text ? '<span>'+label+'</span>' : ''}</span>`,
        1000, () => {
          if (clustered) {
            map.fitBounds(peaks.map(p => p.point), {padding:[55,65], maxZoom:8.3, animate:false})
          } else select(peak)
        }, peaks.map(p => p.name).join(', '))
    }

    const labels = zoom < 5.3 ? worldLabels : [...geography, ...cities.map(c => [...c,'city'])]
    for (const [name,lat,lng,style='region',angle=0] of labels) {
      if (!bounds.contains([lat,lng])) continue
      const {x,y} = xy([lat,lng])
      const city = style === 'city'
      const width = name.length * (city ? 7 : 12)
      const box = city ? [x-8,y-14,x+width+14,y+14] : [x-width/2,y-18,x+width/2,y+18]
      if (angle) {
        box[1] -= width*.32
        box[3] += width*.32
      }
      if (!free(box) || box[0]<0 || box[2]>w || y<16 || y>h-20) continue
      rects.push(box)
      put([lat,lng], `<span class="map-label ${style}" style="--angle:${angle}deg">${name}</span>`, -1000)
    }
  }

  map.on('movestart', () => {onTarget = false})
  map.on('moveend', () => {if (container.clientWidth) draw()})
  function zoomBy(delta) {
    const here = current && map.getBounds().contains(current.point)
    map.setZoomAround(here ? current.point : map.getCenter(), map.getZoom() + delta)
  }
  document.getElementById('zoom-in').onclick = () => zoomBy(.8)
  document.getElementById('zoom-out').onclick = () => zoomBy(-.8)
  new ResizeObserver(() => {
    if (!container.clientWidth) return
    const center = onTarget
    map.invalidateSize({pan:false})
    if (center && shown.length) focus()
    else if (map.getZoom()) draw()
  }).observe(container)
  return {
    display(peaks, peak) {
      current = peak
      shown = peaks
      map.invalidateSize({pan:false})
      if (shown.length) focus()
      else if (map.getZoom()) draw()
    },
    units(feet) {
      scale.options.metric = !feet
      scale.options.imperial = feet
      scale.remove().addTo(map)
    },
  }
}
