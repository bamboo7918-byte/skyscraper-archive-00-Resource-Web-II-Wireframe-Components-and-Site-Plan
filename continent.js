// continent.js
// draws east asia on a canvas and puts pins on real buildings
// uses natural earth geojson for country shapes

// east asia box (lon/lat)
const BOUNDS = {
  minLon: 70,
  maxLon: 150,
  minLat: 55,
  maxLat: 5
};

// 4 real buildings in east asia
const PINS = [
  { id: 'shanghai-tower', name: 'Shanghai Tower', city: 'Shanghai', country: 'China',
    lng: 121.5018, lat: 31.2357, height: 632, year: 2015, floors: 128, link: 'building.html' },
  { id: 'tokyo-skytree',  name: 'Tokyo Skytree',  city: 'Tokyo',    country: 'Japan',
    lng: 139.8107, lat: 35.7101, height: 634, year: 2012, floors: '—', link: '#' },
  { id: 'lotte-tower',    name: 'Lotte Tower',    city: 'Seoul',    country: 'South Korea',
    lng: 127.1025, lat: 37.5125, height: 555, year: 2017, floors: 123, link: '#' },
  { id: 'taipei-101',     name: 'Taipei 101',     city: 'Taipei',   country: 'Taiwan',
    lng: 121.5645, lat: 25.0330, height: 508, year: 2004, floors: 101, link: '#' }
];

let canvas, ctx;
let hoverPin = null;

// card elements
const card     = document.getElementById('bld-card');
const cardName = document.getElementById('card-name');
const cardLoc  = document.getElementById('card-loc');
const cardH    = document.getElementById('card-h');
const cardYr   = document.getElementById('card-yr');
const cardFl   = document.getElementById('card-fl');

// show the small card near the mouse
function showCard(p, mx, my) {
  cardName.textContent = p.name;
  cardLoc.textContent  = p.city + ', ' + p.country;
  cardH.textContent    = p.height + 'm';
  cardYr.textContent   = p.year;
  cardFl.textContent   = p.floors;

  // keep it inside the screen
  let left = mx + 18;
  let top  = my - 20;
  if (left + 220 > window.innerWidth - 8) left = mx - 228;
  if (top + 260 > window.innerHeight - 8) top = window.innerHeight - 268;
  if (top < 64) top = 64;

  card.style.left = left + 'px';
  card.style.top  = top  + 'px';
  card.classList.add('on');
}

function hideCard() {
  card.classList.remove('on');
}

// convert lon/lat to canvas x/y
function project(lon, lat) {
  const x = (lon - BOUNDS.minLon) / (BOUNDS.maxLon - BOUNDS.minLon) * canvas.width;
  const y = (BOUNDS.minLat - lat) / (BOUNDS.minLat - BOUNDS.maxLat) * canvas.height;
  return { x, y };
}

// draw one polygon ring
function drawRing(coords) {
  let started = false;
  for (const [lon, lat] of coords) {
    // skip points way outside our box
    if (lon < BOUNDS.minLon - 5 || lon > BOUNDS.maxLon + 5) continue;
    if (lat > BOUNDS.minLat + 5 || lat < BOUNDS.maxLat - 5) continue;

    const { x, y } = project(lon, lat);
    if (!started) { ctx.moveTo(x, y); started = true; }
    else          { ctx.lineTo(x, y); }
  }
}

// draw everything
function render(geojson) {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // land
  ctx.fillStyle   = '#0078BF';
  ctx.strokeStyle = '#000';
  ctx.lineWidth   = 0.6;
  ctx.globalAlpha = 0.65;

  geojson.features.forEach(feature => {
    if (!feature.geometry) return;
    const polys = feature.geometry.type === 'MultiPolygon'
      ? feature.geometry.coordinates
      : [feature.geometry.coordinates];

    polys.forEach(poly => {
      poly.forEach(ring => {
        ctx.beginPath();
        drawRing(ring);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    });
  });

  ctx.globalAlpha = 1;

  // pins on top
  PINS.forEach(p => {
    const { x, y } = project(p.lng, p.lat);
    const isHover  = p === hoverPin;
    const r        = isHover ? 8 : 5;

    // outer ring
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.strokeStyle = '#0078BF';
    ctx.lineWidth   = 1;
    ctx.globalAlpha = 0.3;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // dot
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = isHover ? '#fff' : '#0078BF';
    ctx.lineWidth   = 2;
    ctx.stroke();
  });
}

// run on page load
async function init() {
  const container = document.getElementById('map-container');

  canvas = document.createElement('canvas');
  canvas.width  = container.offsetWidth;
  canvas.height = container.offsetHeight;
  ctx = canvas.getContext('2d');
  container.appendChild(canvas);

  // load country shapes
  let geojson;
  try {
    const res = await fetch('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson');
    geojson = await res.json();
  } catch (e) {
    ctx.fillStyle = '#555';
    ctx.font      = '13px futura-pt, sans-serif';
    ctx.fillText('Failed to load map data.', 20, 40);
    return;
  }

  render(geojson);

  // hover = check if mouse is near any pin
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx   = e.clientX - rect.left;
    const my   = e.clientY - rect.top;

    const prev = hoverPin;
    hoverPin = null;

    for (const p of PINS) {
      const { x, y } = project(p.lng, p.lat);
      if (Math.hypot(x - mx, y - my) < 15) {
        hoverPin = p;
        break;
      }
    }

    if (hoverPin) showCard(hoverPin, e.clientX, e.clientY);
    else          hideCard();

    if (hoverPin !== prev) render(geojson);
  });

  canvas.addEventListener('mouseleave', () => {
    hoverPin = null;
    hideCard();
    render(geojson);
  });

  // click a pin = go to its building page
  canvas.addEventListener('click', () => {
    if (hoverPin && hoverPin.link !== '#') {
      location.href = hoverPin.link;
    }
  });

  // if window resizes, redraw
  window.addEventListener('resize', () => {
    canvas.width  = container.offsetWidth;
    canvas.height = container.offsetHeight;
    render(geojson);
  });
}

document.addEventListener('DOMContentLoaded', init);
