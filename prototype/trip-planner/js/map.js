(function () {
  const M = {};
  let map = null;
  let el = null;
  let layer = null;
  let opts = null;
  let markers = {};
  const GLYPH = { airport: '✈', hotel: 'H', car: 'C', station: '⇋' };
  const PROVIDERS = [
    { id: 'amap', gcj: true, url: 'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}', opts: { subdomains: '1234', maxZoom: 18, attribution: '© 高德地图' } },
    { id: 'osm', gcj: false, url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', opts: { maxZoom: 19, attribution: '© OpenStreetMap' } },
  ];
  let provider = 0;
  let tiles = null;
  let tileErrors = 0;

  const PI = Math.PI;
  function tLat(x, y) {
    let r = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
    r += ((20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2) / 3;
    r += ((20 * Math.sin(y * PI) + 40 * Math.sin((y / 3) * PI)) * 2) / 3;
    r += ((160 * Math.sin((y / 12) * PI) + 320 * Math.sin((y * PI) / 30)) * 2) / 3;
    return r;
  }
  function tLng(x, y) {
    let r = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
    r += ((20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2) / 3;
    r += ((20 * Math.sin(x * PI) + 40 * Math.sin((x / 3) * PI)) * 2) / 3;
    r += ((150 * Math.sin((x / 12) * PI) + 300 * Math.sin((x / 30) * PI)) * 2) / 3;
    return r;
  }
  function toGcj(lat, lng) {
    const a = 6378245.0;
    const ee = 0.00669342162296594323;
    let dLat = tLat(lng - 105, lat - 35);
    let dLng = tLng(lng - 105, lat - 35);
    const rad = (lat / 180) * PI;
    let magic = Math.sin(rad);
    magic = 1 - ee * magic * magic;
    const sq = Math.sqrt(magic);
    dLat = (dLat * 180) / (((a * (1 - ee)) / (magic * sq)) * PI);
    dLng = (dLng * 180) / ((a / sq) * Math.cos(rad) * PI);
    return [lat + dLat, lng + dLng];
  }

  function useProvider(i) {
    provider = i;
    tileErrors = 0;
    if (tiles) map.removeLayer(tiles);
    const p = PROVIDERS[i];
    tiles = L.tileLayer(p.url, p.opts).addTo(map);
    tiles.on('tileerror', () => {
      tileErrors += 1;
      if (tileErrors > 4 && !failed[provider]) {
        failed[provider] = true;
        useProvider(1 - provider);
        if (opts) M.show(Object.assign({}, opts, { fit: false }));
      }
    });
  }
  const failed = {};

  function pickProvider(days) {
    const overseas = days.some((d) => d.entries.some((e) => e.places.concat(e.arc || []).some((pid) => App.E.place(pid).country !== 'CN')));
    let want = overseas ? 1 : 0;
    if (failed[want]) want = 1 - want;
    if (want !== provider) useProvider(want);
  }

  M.ensure = function () {
    if (el) return;
    el = document.createElement('div');
    el.className = 'map-canvas';
    el.style.position = 'absolute';
    el.style.inset = '0';
    if (!window.L) {
      el.innerHTML = '<div class="map-fallback">地图库没有加载</div>';
      return;
    }
    map = L.map(el, { zoomControl: false, attributionControl: true, worldCopyJump: true });
    useProvider(0);
    layer = L.layerGroup().addTo(map);
    map.on('click', () => opts && opts.onBlank && opts.onBlank());
    map.setView([10, 130], 2);
  };

  M.attach = function (slot) {
    M.ensure();
    slot.appendChild(el);
    if (map) {
      map.invalidateSize(false);
      setTimeout(() => map.invalidateSize(false), 0);
    }
  };
  M.detach = function () {
    if (el && el.parentNode) el.parentNode.removeChild(el);
  };

  const ll = (pid) => {
    const p = App.E.place(pid);
    if (p.lat == null) return null;
    return PROVIDERS[provider].gcj && p.country === 'CN' ? toGcj(p.lat, p.lng) : [p.lat, p.lng];
  };

  function arc(a, b) {
    const pts = [];
    const dx = b[1] - a[1];
    const dy = b[0] - a[0];
    const k = 0.22;
    const c = [(a[0] + b[0]) / 2 + dx * k, (a[1] + b[1]) / 2 - dy * k];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      pts.push([
        (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
        (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1],
      ]);
    }
    return pts;
  }

  function icon(color, num, glyph, sel, small) {
    if (small) {
      return L.divIcon({ className: 'mk', html: `<div class="mk-dot ${sel ? 'sel' : ''}" style="background:${color}"></div>`, iconSize: [14, 14], iconAnchor: [7, 7] });
    }
    return L.divIcon({
      className: 'mk',
      html: `<div class="mk-in ${sel ? 'sel' : ''}" style="background:${color}">${num}${glyph ? `<i>${glyph}</i>` : ''}</div>`,
      iconSize: [26, 26], iconAnchor: [13, 13],
    });
  }

  M.show = function (o) {
    opts = o;
    M.ensure();
    if (!map) return;
    layer.clearLayers();
    markers = {};
    const all = o.selected === 'all';
    const days = all ? o.days : o.days.filter((d) => d.date === o.selected);
    pickProvider(days);
    const bounds = [];
    days.forEach((day) => {
      let seq = 0;
      let cur = null;
      const seen = {};
      day.entries.forEach((e) => {
        if (all && e.kind === 'stay') return;
        if (e.kind === 'transfer') {
          const a = ll(e.places[0]);
          const b = ll(e.places[1]);
          if (a && b) {
            L.polyline([a, b], { color: day.color, weight: 2, dashArray: '2 6' }).addTo(layer);
            bounds.push(a, b);
            cur = b;
          }
          return;
        }
        const pid = e.places[0];
        const p = ll(pid);
        if (!p) return;
        if (cur && (cur[0] !== p[0] || cur[1] !== p[1])) {
          L.polyline([cur, p], { color: day.color, weight: all ? 1.5 : 2.5, opacity: 0.75 }).addTo(layer);
        }
        if (e.arc) {
          const b = ll(e.arc[1]);
          if (b) {
            L.polyline(arc(p, b), { color: day.color, weight: 2, dashArray: '6 6' }).addTo(layer);
            bounds.push(b);
            cur = b;
          }
        } else cur = p;
        bounds.push(p);
        const key = `${day.date}|${pid}`;
        if (seen[key]) {
          markers[e.id] = seen[key];
          return;
        }
        seq += 1;
        const sel = o.selEntryId === e.id;
        const kind = App.E.place(pid).kind;
        const m = L.marker(p, { icon: icon(day.color, seq, GLYPH[kind], sel, all), zIndexOffset: sel ? 1000 : 0 }).addTo(layer);
        m.on('click', (ev) => {
          L.DomEvent.stopPropagation(ev);
          if (o.onSelect) o.onSelect(e.id, day.date);
        });
        if (sel) m.bindTooltip(App.UI.h(e.title), { permanent: true, direction: 'top', offset: [0, -14], className: 'mk-tip' }).openTooltip();
        seen[key] = m;
        markers[e.id] = m;
      });
    });
    if (o.fit) M.fitTo(bounds);
    M._bounds = bounds;
  };

  M.fitTo = function (bounds) {
    if (!map) return;
    bounds = bounds || M._bounds || [];
    const pad = (opts && opts.bottomPad) || 120;
    if (bounds.length === 1) map.setView(bounds[0], 13);
    else if (bounds.length > 1) map.fitBounds(bounds, { paddingTopLeft: [36, 36], paddingBottomRight: [36, pad + 24], maxZoom: 15 });
  };

  M.focus = function (entryId) {
    const m = markers[entryId];
    if (!map || !m) return false;
    const z = Math.max(map.getZoom(), 14);
    const pad = (opts && opts.bottomPad) || 120;
    const pt = map.project(m.getLatLng(), z).add([0, pad / 2]);
    map.setView(map.unproject(pt, z), z, { animate: true });
    return true;
  };

  App.Map = M;
})();
