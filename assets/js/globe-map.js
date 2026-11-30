/* Interactive 3D jurisdiction globe.

   This keeps the map dependency-free: Natural Earth topology is projected to
   an orthographic sphere directly on Canvas. Drag rotates the planet, wheel or
   pinch zooms it, and volume markers are rendered as illuminated 3D stems.
   The public API intentionally mirrors the old WorldMap so maps-page.js can
   keep its data and detail-panel logic.
*/

import { decodeTopology } from './geo.js';
import {
  PALETTE, seqColor, perceptual, fmtUsd, fmtNum, setupCanvas, debounce, el,
} from './utils.js';
import { countryFlag } from './country-flags.js';

const DEG = Math.PI / 180;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const wrapLon = (value) => ((value + 540) % 360) - 180;

export class GlobeMap {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.tooltip = opts.tooltip || null;
    this.onSelect = opts.onSelect || (() => {});
    this.onTap = opts.onTap || null;
    this.viewLabel = opts.viewLabel || null;
    this.countries = [];
    this.data = null;
    this.centerLon = 12;
    this.centerLat = 12;
    this.zoomLevel = 1;
    this.minZoom = .82;
    this.maxZoom = 2.35;
    this.showLabels = true;
    this.autoRotate = true;
    this.selectedName = null;
    this.hoverName = null;
    this.markers = [];
    this.labelRects = [];
    this.flight = null;
    this._flagImages = new Map();
    this.ready = false;
    this.drag = null;
    this.moved = false;
    this.lastInteraction = performance.now();
    this.lastFrame = performance.now();
    this.reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this._bind();
    this._animate = this._animate.bind(this);
    requestAnimationFrame(this._animate);
  }

  setTopology(topo) {
    this.countries = decodeTopology(topo, 'countries').filter((feature) => feature.name !== 'Antarctica');
    /* Per-country centre + angular span, so a frame can skip countries
       that sit entirely on the far side of the sphere without projecting
       every ring point first. */
    for (const country of this.countries) {
      let largest = country.rings[0];
      for (const ring of country.rings) if (ring.length > (largest?.length || 0)) largest = ring;
      let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
      for (const [lon, lat] of largest || []) {
        if (lon < minLon) minLon = lon;
        if (lon > maxLon) maxLon = lon;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
      country.cx = (minLon + maxLon) / 2;
      country.cy = (minLat + maxLat) / 2;
      country.spanRad = Math.min(
        Math.PI,
        Math.hypot((maxLon - minLon) / 2, (maxLat - minLat) / 2) * DEG * 1.15,
      );
    }
    this.ready = true;
    this.resize();
  }

  setData(agg) {
    this.data = agg;
    this.maxVol = agg.rows[0]?.volUsd || 0;
    this.fillByGeo = new Map();
    for (const row of agg.rows) {
      if (row.geoName) this.fillByGeo.set(row.geoName, row);
    }
    this.render();
  }

  setAutoRotate(enabled) {
    this.autoRotate = Boolean(enabled);
    this.lastInteraction = performance.now();
    this.render();
  }

  zoom(factor) {
    this.flight = null;
    this.zoomLevel = clamp(this.zoomLevel * factor, this.minZoom, this.maxZoom);
    this._interacted();
    this.render();
  }

  reset() {
    this.flight = null;
    this.centerLon = 12;
    this.centerLat = 12;
    this.zoomLevel = 1;
    this.selectedName = null;
    this._interacted();
    this.render();
    this.onSelect(null);
  }

  focus(name) {
    const row = this.data?.rows?.find((item) => item.name === name && item.lat != null && item.lon != null);
    if (!row) return;
    this.flyTo(row);
    this.onSelect(row);
  }

  /* Animated counterpart to the old instant focus(): rotate (and ease
     the zoom in) until the jurisdiction sits at the centre of the
     sphere. Longitude travels the short way around. The flight is
     stepped from the render loop (_animate) so it stays in sync with
     the frames that draw it; a drag, a wheel zoom or a reset cancels
     it. Selection is applied up front so auto-rotate stays out of the
     way and the ranking/detail sync happens immediately. */
  flyTo(row) {
    if (!row || row.lat == null || row.lon == null) return;
    const toLon = wrapLon(row.lon);
    const toLat = clamp(row.lat, -58, 68);
    const toZoom = Math.max(this.zoomLevel, 1.35);
    this.selectedName = row.name;
    this._interacted();
    if (this.reduceMotion) {
      this.flight = null;
      this.centerLon = toLon;
      this.centerLat = toLat;
      this.zoomLevel = toZoom;
      this.render();
      return;
    }
    this.flight = {
      t0: performance.now(),
      dur: 800,
      fromLon: this.centerLon,
      fromLat: this.centerLat,
      fromZoom: this.zoomLevel,
      dLon: wrapLon(toLon - this.centerLon),
      toLat,
      toZoom,
    };
    this.render();
  }

  resize() {
    const { ctx, w, h, dpr } = setupCanvas(this.canvas);
    this.ctx = ctx;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    /* The accent lives in tokens.css (--color-accent); canvas cannot read
       CSS variables per draw, so it is cached here — resize() also runs on
       theme changes, which keeps the cached value honest. */
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim();
    if (accent) this.accentColor = accent;
    this.render();
  }

  _interacted() {
    this.lastInteraction = performance.now();
  }

  _bind() {
    const canvas = this.canvas;
    if (this.onTap) canvas.style.cursor = 'pointer';

    canvas.addEventListener('pointerdown', (event) => {
      canvas.setPointerCapture?.(event.pointerId);
      this.flight = null;
      this.drag = { x: event.clientX, y: event.clientY, lon: this.centerLon, lat: this.centerLat };
      this.moved = false;
      this._interacted();
    });

    canvas.addEventListener('pointermove', (event) => {
      if (this.drag) {
        const dx = event.clientX - this.drag.x;
        const dy = event.clientY - this.drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 3) this.moved = true;
        this.centerLon = wrapLon(this.drag.lon - dx * .28 / this.zoomLevel);
        this.centerLat = clamp(this.drag.lat + dy * .22 / this.zoomLevel, -70, 70);
        this._interacted();
        this._tooltip(null);
        this.render();
        return;
      }
      const point = this._pos(event);
      const marker = this._hitTest(point.x, point.y);
      const name = marker?.row?.name || null;
      if (name !== this.hoverName) {
        this.hoverName = name;
        this.render();
      }
      this._tooltip(marker, event);
      canvas.style.cursor = this.onTap || marker ? 'pointer' : 'grab';
    });

    const release = (event) => {
      if (!this.drag) return;
      this.drag = null;
      canvas.releasePointerCapture?.(event.pointerId);
      canvas.style.cursor = this.onTap ? 'pointer' : 'grab';
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('pointerleave', () => {
      if (!this.drag) {
        this.hoverName = null;
        this._tooltip(null);
        this.render();
      }
    });

    canvas.addEventListener('click', (event) => {
      if (this.moved) return;
      this._interacted();
      /* Door mode (the homepage teaser): any plain tap — marker or open
         ocean — is handed to the page instead of selecting in place. */
      if (this.onTap) {
        this.onTap();
        return;
      }
      const point = this._pos(event);
      const hit = this._hitTest(point.x, point.y);
      if (!hit) {
        if (this.selectedName) {
          this.selectedName = null;
          this.render();
          this.onSelect(null);
        }
        return;
      }
      if (hit.row.name === this.selectedName) {
        this.selectedName = null;
        this.render();
        this.onSelect(null);
        return;
      }
      this.flyTo(hit.row);
      this.onSelect(hit.row);
    });

    canvas.addEventListener('wheel', (event) => {
      event.preventDefault();
      this.zoom(event.deltaY < 0 ? 1.12 : 1 / 1.12);
    }, { passive: false });

    let pinch = null;
    canvas.addEventListener('touchstart', (event) => {
      if (event.touches.length === 2) pinch = this._pinchDistance(event);
    }, { passive: true });
    canvas.addEventListener('touchmove', (event) => {
      if (event.touches.length !== 2 || !pinch) return;
      const distance = this._pinchDistance(event);
      this.zoom(distance / pinch);
      pinch = distance;
      event.preventDefault();
    }, { passive: false });
    canvas.addEventListener('touchend', () => { pinch = null; });

    this._sync = debounce(() => this.resize(), 100);
    if ('ResizeObserver' in window) {
      this._ro = new ResizeObserver(this._sync);
      this._ro.observe(canvas);
    }
    window.addEventListener('resize', this._sync);
    document.addEventListener('visibilitychange', this._sync);
  }

  _pos(event) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  _pinchDistance(event) {
    const [a, b] = [event.touches[0], event.touches[1]];
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  }

  _geometry() {
    const r = Math.min(this.w, this.h) * .405 * this.zoomLevel;
    return { cx: this.w * .5, cy: this.h * .5, r };
  }

  _project(lon, lat) {
    const lambda = (lon - this.centerLon) * DEG;
    const phi = lat * DEG;
    const tilt = this.centerLat * DEG;
    const cosPhi = Math.cos(phi);
    const x0 = cosPhi * Math.sin(lambda);
    const y0 = Math.sin(phi);
    const z0 = cosPhi * Math.cos(lambda);
    const cosTilt = Math.cos(tilt);
    const sinTilt = Math.sin(tilt);
    const y = y0 * cosTilt - z0 * sinTilt;
    const z = y0 * sinTilt + z0 * cosTilt;
    const { cx, cy, r } = this._geometry();
    return { x: cx + x0 * r, y: cy - y * r, z, nx: x0, ny: -y };
  }

  _hitTest(x, y) {
    /* Label chips are drawn above the markers, so they win the hit
       test: tapping a country's name flies to it, same as its dot. */
    if (this.showLabels) {
      for (let i = this.labelRects.length - 1; i >= 0; i -= 1) {
        const rect = this.labelRects[i];
        if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
          return rect.marker;
        }
      }
    }
    for (let i = this.markers.length - 1; i >= 0; i -= 1) {
      const marker = this.markers[i];
      const rr = Math.max(11, marker.radius + 5);
      if ((x - marker.x) ** 2 + (y - marker.y) ** 2 <= rr * rr) return marker;
      if (x >= marker.x - 8 && x <= marker.x + 8 && y >= marker.tipY - 8 && y <= marker.y + 6) return marker;
    }
    return null;
  }

  _animate(now) {
    const dt = Math.min(50, now - this.lastFrame);
    this.lastFrame = now;
    if (this.flight) {
      const flight = this.flight;
      const progress = clamp((now - flight.t0) / flight.dur, 0, 1);
      const eased = progress < .5
        ? 4 * progress * progress * progress
        : 1 - ((-2 * progress + 2) ** 3) / 2;
      this.centerLon = wrapLon(flight.fromLon + flight.dLon * eased);
      this.centerLat = flight.fromLat + (flight.toLat - flight.fromLat) * eased;
      this.zoomLevel = flight.fromZoom + (flight.toZoom - flight.fromZoom) * eased;
      if (progress >= 1) this.flight = null;
      if (this.ready) this.render();
    }
    if (!document.hidden && this.ready && this.autoRotate && !this.reduceMotion && !this.drag && !this.flight
      && now - this.lastInteraction > 2400 && !this.selectedName) {
      this.centerLon = wrapLon(this.centerLon + dt * .0016);
      this.render();
    }
    requestAnimationFrame(this._animate);
  }

  render() {
    if (!this.ctx || !this.ready) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!this._resizing && (dpr !== this.dpr
      || Math.abs(this.canvas.clientWidth - this.w) > 1
      || Math.abs(this.canvas.clientHeight - this.h) > 1)) {
      this._resizing = true;
      this.resize();
      this._resizing = false;
      return;
    }

    const { ctx, w, h } = this;
    const { cx, cy, r } = this._geometry();
    ctx.clearRect(0, 0, w, h);
    this._drawBackdrop(ctx, cx, cy, r);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    this._drawOcean(ctx, cx, cy, r);
    this._drawCountries(ctx);
    this._drawShading(ctx, cx, cy, r);
    this._drawGraticule(ctx);
    ctx.restore();

    this._drawAtmosphere(ctx, cx, cy, r);
    this._drawMarkers(ctx);
    this.labelRects = [];
    if (this.showLabels) this._drawLabels(ctx);
    this._syncViewLabel();
  }

  _drawBackdrop(ctx, cx, cy, r) {
    const halo = ctx.createRadialGradient(cx, cy, r * .55, cx, cy, r * 1.32);
    halo.addColorStop(0, 'rgba(54, 126, 255, 0.08)');
    halo.addColorStop(.72, 'rgba(42, 113, 235, 0.11)');
    halo.addColorStop(1, 'rgba(42, 113, 235, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.32, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawOcean(ctx, cx, cy, r) {
    /* Deep-sea gradient lit from the same top-left light as the land
       shading, so the sphere reads as one body: bright water near the
       light, dark water at the limb. Neutral land (#1a1f27 family) stays
       legible against every stop. */
    const ocean = ctx.createRadialGradient(cx - r * .34, cy - r * .38, r * .04, cx, cy, r);
    ocean.addColorStop(0, seqColor(.38));
    ocean.addColorStop(.42, seqColor(.17));
    ocean.addColorStop(1, seqColor(.05));
    ctx.fillStyle = ocean;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  /* One light pass over ocean and land together: a soft highlight near
     the light source and a darkened limb. This is what makes the filled
     countries sit on a sphere instead of on a flat disc. */
  _drawShading(ctx, cx, cy, r) {
    const shade = ctx.createRadialGradient(cx - r * .34, cy - r * .38, r * .06, cx, cy, r * 1.02);
    shade.addColorStop(0, 'rgba(255, 255, 255, 0.13)');
    shade.addColorStop(.38, 'rgba(255, 255, 255, 0.03)');
    shade.addColorStop(.72, 'rgba(2, 8, 20, 0.10)');
    shade.addColorStop(1, 'rgba(2, 8, 20, 0.42)');
    ctx.fillStyle = shade;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  _drawAtmosphere(ctx, cx, cy, r) {
    const glow = ctx.createRadialGradient(cx, cy, r * .91, cx, cy, r * 1.09);
    glow.addColorStop(0, 'rgba(90, 171, 255, 0)');
    glow.addColorStop(.63, 'rgba(90, 171, 255, 0.16)');
    glow.addColorStop(.85, 'rgba(90, 171, 255, 0.34)');
    glow.addColorStop(1, 'rgba(90, 171, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = 'rgba(174, 218, 255, 0.38)';
    ctx.stroke();
  }

  _drawGraticule(ctx) {
    ctx.save();
    ctx.strokeStyle = PALETTE.map.grid;
    ctx.lineWidth = .8;
    for (let lat = -60; lat <= 60; lat += 30) {
      const points = [];
      for (let lon = -180; lon <= 180; lon += 4) points.push(this._project(lon, lat));
      this._strokeVisible(points, ctx);
    }
    for (let lon = -180; lon < 180; lon += 30) {
      const points = [];
      for (let lat = -85; lat <= 85; lat += 3) points.push(this._project(lon, lat));
      this._strokeVisible(points, ctx);
    }
    ctx.restore();
  }

  _strokeVisible(points, ctx) {
    ctx.beginPath();
    let drawing = false;
    for (const point of points) {
      if (point.z <= .005) {
        drawing = false;
        continue;
      }
      if (!drawing) {
        ctx.moveTo(point.x, point.y);
        drawing = true;
      } else {
        ctx.lineTo(point.x, point.y);
      }
    }
    ctx.stroke();
  }

  /* One Path2D per country per frame, built from the ring runs that face
     the viewer. A run closes straight across the limb; Natural Earth
     points sit close enough together near the horizon that the chord is
     visually indistinguishable from the limb arc, and the disc clip
     trims any overshoot. evenodd keeps enclaves (Lesotho) honest. */
  _countryPath(country) {
    const path = new Path2D();
    let any = false;
    for (const ring of country.rings) {
      let run = null;
      const flush = () => {
        if (run && run.length > 1) {
          path.moveTo(run[0].x, run[0].y);
          for (let i = 1; i < run.length; i += 1) path.lineTo(run[i].x, run[i].y);
          path.closePath();
          any = true;
        }
        run = null;
      };
      for (const [lon, lat] of ring) {
        const point = this._project(lon, lat);
        if (point.z > .005) {
          if (!run) run = [];
          run.push(point);
        } else {
          flush();
        }
      }
      flush();
    }
    return any ? path : null;
  }

  _drawCountries(ctx) {
    for (const country of this.countries) {
      /* Far-side skip: the country's nearest possible point is still
         beyond the limb, so none of its rings can show. */
      if (country.cx != null) {
        const centre = this._project(country.cx, country.cy);
        if (Math.acos(Math.max(-1, Math.min(1, centre.z))) - (country.spanRad || 0) > Math.PI / 2 + .02) continue;
      }
      const path = this._countryPath(country);
      if (!path) continue;
      const row = this.fillByGeo?.get(country.name);
      const selected = row && row.name === this.selectedName;
      const hovered = row && row.name === this.hoverName;
      if (row) {
        const t = perceptual(row.volUsd, this.maxVol);
        /* Full-strength sequential fill: even the smallest jurisdiction
           lands mid-scale, so every tracked country is recognisable at a
           glance; the largest approach the scale's bright end. */
        ctx.fillStyle = selected
          ? seqColor(.97)
          : seqColor((hovered ? .48 : .38) + .6 * t);
        ctx.fill(path, 'evenodd');
        ctx.strokeStyle = selected
          ? (this.accentColor || seqColor(.62))
          : seqColor(.22 + .55 * t);
        ctx.lineWidth = selected ? 1.7 : .8;
        ctx.stroke(path);
      } else {
        ctx.fillStyle = PALETTE.map.land;
        ctx.fill(path, 'evenodd');
        ctx.strokeStyle = PALETTE.map.stroke;
        ctx.lineWidth = .68;
        ctx.stroke(path);
      }
    }
  }

  _drawMarkers(ctx) {
    if (!this.data?.rows?.length) {
      this.markers = [];
      return;
    }
    const topMapped = this.data.rows.find((row) => row.lat != null && row.lon != null);
    const markers = this.data.rows
      .filter((row) => row.lat != null && row.lon != null)
      .map((row) => {
        const point = this._project(row.lon, row.lat);
        const t = perceptual(row.volUsd, this.maxVol);
        const radius = 4.5 + 7.5 * Math.sqrt(row.volUsd / (this.maxVol || 1));
        const stem = 12 + 46 * Math.sqrt(row.volUsd / (this.maxVol || 1));
        return { row, ...point, t, radius, stem, tipY: point.y - stem, isTop: row === topMapped };
      })
      .filter((marker) => marker.z > .03)
      .sort((a, b) => a.z - b.z);

    for (const marker of markers) {
      const active = marker.row.name === this.hoverName || marker.row.name === this.selectedName;
      const color = marker.isTop ? PALETTE.status.warning : seqColor(.5 + .48 * marker.t);
      const stemTop = marker.tipY - (active ? 5 : 0);

      const halo = ctx.createRadialGradient(marker.x, marker.y, marker.radius * .2, marker.x, marker.y, marker.radius * 3.2);
      halo.addColorStop(0, marker.isTop ? 'rgba(255, 210, 85, .28)' : 'rgba(85, 166, 255, .26)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(marker.x, marker.y, marker.radius * 3.2, 0, Math.PI * 2);
      ctx.fill();

      const stemGradient = ctx.createLinearGradient(marker.x, marker.y, marker.x, stemTop);
      stemGradient.addColorStop(0, 'rgba(255,255,255,.08)');
      stemGradient.addColorStop(1, color);
      ctx.strokeStyle = stemGradient;
      ctx.lineWidth = active ? 3.2 : 2.1;
      ctx.beginPath();
      ctx.moveTo(marker.x, marker.y);
      ctx.lineTo(marker.x, stemTop);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(marker.x, stemTop, marker.radius * (active ? 1.18 : .9), 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = active ? PALETTE.ink : 'rgba(255,255,255,.42)';
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.globalAlpha = .76;
      ctx.beginPath();
      ctx.arc(marker.x, marker.y, Math.max(2.2, marker.radius * .48), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      if (marker.isTop) {
        ctx.strokeStyle = PALETTE.status.warning;
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = .66;
        ctx.beginPath();
        ctx.arc(marker.x, stemTop, marker.radius * 1.65, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    this.markers = markers;
  }

  /* Flag artwork for a label chip, from the same local flag set the
     Jurisdiction Ranking list uses (country-flags.js). Returns the image
     once loaded; the animation loop redraws every frame, so a flag pops
     into its chip as soon as it arrives — no extra wiring needed. */
  _flagImage(name) {
    if (this._flagImages.has(name)) return this._flagImages.get(name);
    const src = countryFlag(name);
    if (!src) {
      this._flagImages.set(name, null);
      return null;
    }
    const img = new Image();
    img.src = src;
    this._flagImages.set(name, img);
    return img.complete && img.naturalWidth ? img : null;
  }

  _drawLabels(ctx) {
    const candidates = this.markers
      .filter((marker) => marker.t > .24 || marker.row.name === this.hoverName || marker.row.name === this.selectedName)
      .sort((a, b) => b.row.volUsd - a.row.volUsd)
      .slice(0, this.zoomLevel > 1.25 ? 12 : 7);
    ctx.save();
    ctx.font = '600 10px Geist, Segoe UI, sans-serif';
    ctx.textBaseline = 'middle';
    for (const marker of candidates) {
      const text = marker.row.name;
      const width = ctx.measureText(text).width;
      const flag = this._flagImage(text);
      const flagW = flag ? 15 : 0;
      const flagGap = flag ? 4 : 0;
      const x = marker.x + marker.radius + 8;
      const y = marker.tipY;
      const chip = { x: x - 5, y: y - 10, w: width + 10 + flagW + flagGap, h: 20 };
      ctx.fillStyle = PALETTE.map.labelBg;
      ctx.fillRect(chip.x, chip.y, chip.w, chip.h);
      if (flag) ctx.drawImage(flag, x, y - 5, flagW, 10);
      ctx.fillStyle = PALETTE.ink;
      ctx.fillText(text, x + flagW + flagGap, y);
      this.labelRects.push({ ...chip, marker });
    }
    ctx.restore();
  }

  _tooltip(marker, event) {
    if (!this.tooltip) return;
    if (!marker || !event) {
      this.tooltip.hidden = true;
      this.tooltip.replaceChildren();
      return;
    }
    const rank = this.data?.rows?.indexOf(marker.row) + 1;
    this.tooltip.replaceChildren(
      el('strong', {}, marker.row.name),
      el('div', { class: 'muted' }, `${marker.row.region} · rank #${rank}`),
      el('div', { class: 'num' }, fmtUsd(marker.row.volUsd)),
      el('small', { class: 'muted' }, `${(marker.row.share * 100).toFixed(2)}% mapped share · ${fmtNum(marker.row.count)} exchanges`),
    );
    const point = this._pos(event);
    const maxX = Math.max(8, this.w - 286);
    const maxY = Math.max(8, this.h - 118);
    this.tooltip.style.left = `${clamp(point.x + 16, 8, maxX)}px`;
    this.tooltip.style.top = `${clamp(point.y + 14, 8, maxY)}px`;
    this.tooltip.hidden = false;
  }

  _syncViewLabel() {
    if (!this.viewLabel) return;
    const lon = Math.round(this.centerLon);
    const lat = Math.round(this.centerLat);
    this.viewLabel.textContent = `${Math.abs(lat)}°${lat >= 0 ? 'N' : 'S'} · ${Math.abs(lon)}°${lon >= 0 ? 'E' : 'W'} · ${this.zoomLevel.toFixed(1)}×`;
  }
}

/* Full-view toggle for a globe panel: a glass chip at the holder's
   bottom-right corner. Two mechanisms, one button:
   - Native fullscreen where the platform offers it (desktop, Android,
     iPad): requestFullscreen on the whole panel, so the ranking context
     travels with the globe. fullscreenchange keeps the icon honest,
     including the native ESC exit.
   - CSS full-view everywhere else — iPhone Safari has no element
     fullscreen API at all (it exists only for <video> there), which is
     why the button used to do nothing on the owner's phone. The panel
     gets .is-fullview (position:fixed; inset:0), body scroll locks,
     and the same button (now showing minimize) or ESC exits.
   In both modes the canvas box changes size, so the map's
   ResizeObserver on the canvas redraws the globe at the new size —
   no resize hook is needed here.
   Icons are lucide maximize-2 / minimize-2. */
const FULLSCREEN_MAXIMIZE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>';
const FULLSCREEN_MINIMIZE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14h6v6"/><path d="M20 10h-6V4"/><path d="M14 10l7-7"/><path d="M10 14l-7 7"/></svg>';

export function attachFullscreenToggle(holder, panel) {
  if (!holder || !panel) return null;
  /* A page may ship the button as static markup (the /maps panel does);
     adopt it instead of adding a second one. */
  let button = holder.querySelector('.globe-fullscreen-btn');
  if (button?.dataset.fullscreenWired) return button;
  if (!button) {
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'globe-fullscreen-btn';
  }
  button.dataset.fullscreenWired = 'true';

  const nativeRequest = typeof panel.requestFullscreen === 'function'
    ? () => panel.requestFullscreen()
    : (typeof panel.webkitRequestFullscreen === 'function'
      ? () => panel.webkitRequestFullscreen()
      : null);
  const inNative = () => document.fullscreenElement === panel
    || document.webkitFullscreenElement === panel;
  const inCssView = () => panel.classList.contains('is-fullview');
  const isActive = () => inNative() || inCssView();

  const sync = () => {
    const active = isActive();
    button.innerHTML = active ? FULLSCREEN_MINIMIZE : FULLSCREEN_MAXIMIZE;
    button.setAttribute('aria-label', active ? 'Exit full view' : 'View globe full screen');
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
  };
  const enterCssView = () => {
    panel.classList.add('is-fullview');
    document.documentElement.classList.add('globe-fullview-lock');
    sync();
  };
  const exitCssView = () => {
    panel.classList.remove('is-fullview');
    document.documentElement.classList.remove('globe-fullview-lock');
    sync();
  };

  button.addEventListener('click', () => {
    if (inNative()) {
      (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
      return;
    }
    if (inCssView()) {
      exitCssView();
      return;
    }
    if (nativeRequest) {
      try {
        const pending = nativeRequest();
        if (pending && typeof pending.catch === 'function') pending.catch(() => enterCssView());
      } catch {
        enterCssView();
      }
    } else {
      enterCssView();
    }
  });
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('webkitfullscreenchange', sync);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && inCssView()) exitCssView();
  });
  sync();
  holder.append(button);
  return button;
}
