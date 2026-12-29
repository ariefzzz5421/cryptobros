/* Interactive 3D jurisdiction globe — satellite edition.

   Dependency-free Canvas orthographic sphere textured with NASA earth
   imagery (the GDP Observatory look): photoreal land/ocean, flag + rank +
   volume pills, a white geographic outline on the selected jurisdiction
   and a FLYING TO overlay while the camera travels. Drag rotates, wheel
   or pinch zooms. Until the texture arrives (or if it fails) the older
   Natural Earth vector fills render as the fallback.
*/

import { decodeTopology } from './geo.js';
import {
  PALETTE, seqColor, perceptual, fmtUsd, fmtUsdShort, fmtNum, setupCanvas, debounce, el,
} from './utils.js';
import { countryFlag, flagImage } from './country-flags.js';
import { setSpeedValue } from './speed-counter.js';

const DEG = Math.PI / 180;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const wrapLon = (value) => ((value + 540) % 360) - 180;
/* NASA Blue Marble equirectangular texture, 4096x2048 (CORS-open CDN
   mirror). The old earth-day.jpg was only 1600x800 and the disc was
   sampled at 360px then upscaled, which is why the earth looked blurry. */
const TEXTURE_URL = 'https://unpkg.com/three-globe@2.41.12/example/img/earth-blue-marble.jpg';

export class GlobeMap {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.tooltip = opts.tooltip || null;
    this.onSelect = opts.onSelect || (() => {});
    this.onTap = opts.onTap || null;
    /* Homepage teaser hides the top selected-country pill so the map
       itself is the first thing to play with; /globe/ keeps it. */
    this.showSelectedPill = opts.showSelectedPill !== false;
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
    this.texture = null;
    this._texCanvas = document.createElement('canvas');
    this._discCache = null;
    this._buildFlyingOverlay();
    if (this.showSelectedPill) this._buildSelectedPill();
    this._loadTexture();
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

  _loadTexture() {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      this.textureImg = img;
      if (!this._initGL(img)) {
        try {
          const w = Math.min(img.naturalWidth, 4096);
          const h = Math.round(w / 2);
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          const cx2 = c.getContext('2d', { willReadFrequently: true });
          cx2.drawImage(img, 0, 0, w, h);
          this.texture = { data: cx2.getImageData(0, 0, w, h).data, w, h };
        } catch { this.texture = null; }
      }
      this.render();
    };
    img.src = TEXTURE_URL;
  }

  /* WebGL disc renderer: the sphere is shaded per device pixel straight
     from the 4096px texture with mipmapped linear sampling, so the earth
     stays HD at any zoom/DPR (the GDP look) and auto-rotate costs one
     draw call instead of a per-pixel JS loop. Returns false when WebGL
     is unavailable, and the CPU sampler below takes over. */
  _initGL(img) {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
      if (!gl) return false;
      const vs = `attribute vec2 p; varying vec2 v;
        void main(){ v=p; gl_Position=vec4(p,0.,1.); }`;
      const fs = `precision highp float; varying vec2 v;
        uniform sampler2D tex; uniform float lon0; uniform float tilt;
        void main(){
          float d2 = dot(v, v);
          if (d2 > 1.0) discard;
          float z = sqrt(1.0 - d2);
          float y0 = v.y * cos(tilt) + z * sin(tilt);
          float z0 = -v.y * sin(tilt) + z * cos(tilt);
          float lat = asin(clamp(y0, -1.0, 1.0));
          float u = lon0 + atan(v.x, z0) / 6.28318530718;
          float w = 0.5 - lat / 3.14159265359;
          gl_FragColor = texture2D(tex, vec2(u, w));
        }`;
      const compile = (type, src) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error('shader');
        return sh;
      };
      const prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      this._gl = { canvas, gl,
        uLon: gl.getUniformLocation(prog, 'lon0'),
        uTilt: gl.getUniformLocation(prog, 'tilt') };
      this.texture = { gl: true };
      return true;
    } catch { this._gl = null; return false; }
  }

  /* FLYING TO overlay (GDP reference): flag + name centred low on the
     globe while the camera travels to the selected jurisdiction. */
  _buildFlyingOverlay() {
    const holder = this.canvas.parentElement;
    if (!holder) return;
    const box = document.createElement('div');
    box.className = 'globe-flying';
    box.setAttribute('aria-live', 'polite');
    box.hidden = true;
    box.innerHTML = '<span>FLYING TO</span><strong></strong>';
    holder.append(box);
    /* Imagery source: NASA Blue Marble (kept in code, not displayed). */
    this.flyingBox = box;
  }

  /* Top-left pill inside the globe column: defaults to the #1 largest
     volume jurisdiction, then follows whichever country is clicked. */
  _buildSelectedPill() {
    const holder = this.canvas.parentElement;
    if (!holder) return;
    const pill = document.createElement('div');
    pill.className = 'globe-selected-pill';
    pill.setAttribute('aria-live', 'polite');
    pill.hidden = true;
    holder.append(pill);
    this.selectedPill = pill;
  }

  _syncSelectedPill() {
    if (!this.selectedPill || !this.data?.rows?.length) return;
    const rows = this.data.rows;
    const selected = this.selectedName
      ? rows.find((row) => row.name === this.selectedName)
      : null;
    const row = selected || rows[0];
    if (!row) { this.selectedPill.hidden = true; return; }
    const rank = rows.indexOf(row) + 1;
    const flag = countryFlag(row.name);
    this.selectedPill.replaceChildren();
    const badge = document.createElement('span');
    badge.className = 'globe-selected-rank';
    badge.textContent = `#${rank}`;
    this.selectedPill.append(badge);
    if (flag) {
      const img = document.createElement('img');
      img.src = flag; img.alt = ''; img.width = 20; img.height = 15;
      this.selectedPill.append(img);
    }
    const name = document.createElement('strong');
    name.textContent = row.name;
    const meta = document.createElement('span');
    meta.className = 'globe-selected-meta';
    meta.textContent = selected ? fmtUsdShort(row.volUsd) : `${fmtUsdShort(row.volUsd)} · largest volume`;
    this.selectedPill.append(name, meta);
    this.selectedPill.hidden = false;
  }

  _showFlying(row) {
    if (!this.flyingBox) return;
    const strong = this.flyingBox.querySelector('strong');
    const flag = countryFlag(row.name);
    strong.replaceChildren();
    if (flag) {
      const img = document.createElement('img');
      img.src = flag; img.alt = ''; img.width = 26; img.height = 19;
      strong.append(img);
    }
    strong.append(document.createTextNode(row.name));
    this.flyingBox.hidden = false;
    this.flyingBox.classList.remove('is-in');
    requestAnimationFrame(() => this.flyingBox.classList.add('is-in'));
    clearTimeout(this._flyingTimer);
    this._flyingTimer = setTimeout(() => this._hideFlying(), 2100);
  }

  _hideFlying() {
    if (!this.flyingBox) return;
    this.flyingBox.classList.remove('is-in');
    this.flyingBox.hidden = true;
  }

  setData(agg) {
    this.data = agg;
    this.maxVol = agg.rows[0]?.volUsd || 0;
    this.fillByGeo = new Map();
    for (const row of agg.rows) {
      if (row.geoName) this.fillByGeo.set(row.geoName, row);
    }
    this._syncSelectedPill();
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
    this._hideFlying();
    this.centerLon = 12;
    this.centerLat = 12;
    this.zoomLevel = 1;
    this.selectedName = null;
    this._syncSelectedPill();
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
    this._syncSelectedPill();
    this._showFlying(row);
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
      this._hideFlying();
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
          this._syncSelectedPill();
          this.render();
          this.onSelect(null);
        }
        return;
      }
      if (hit.row.name === this.selectedName) {
        this.selectedName = null;
        this._syncSelectedPill();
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
    if (this.texture) {
      this._drawSatellite(ctx, cx, cy, r);
      this._drawSelectionOutline(ctx);
    } else {
      this._drawOcean(ctx, cx, cy, r);
      this._drawCountries(ctx);
      this._drawGraticule(ctx);
    }
    this._drawShading(ctx, cx, cy, r);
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

  /* Photoreal earth: inverse-orthographic sample of the equirectangular
     NASA texture into an offscreen disc at reduced resolution, then one
     smoothed drawImage. Normalised disc coordinates are cached per disc
     size, so a frame is rotation maths + texture lookups only. */
  _drawSatellite(ctx, cx, cy, r) {
    if (this._gl) {
      const { canvas, gl, uLon, uTilt } = this._gl;
      const n = Math.max(64, Math.min(1600, Math.round(r * 2 * (this.dpr || 1))));
      if (canvas.width !== n) { canvas.width = n; canvas.height = n; }
      gl.viewport(0, 0, n, n);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uLon, this.centerLon / 360 + .5);
      gl.uniform1f(uTilt, this.centerLat * DEG);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(canvas, cx - r, cy - r, r * 2, r * 2);
      return;
    }
    const scale = Math.min(1, 900 / (r * 2 * (this.dpr || 1)));
    const n = Math.max(64, Math.round(r * 2 * (this.dpr || 1) * scale));
    const tiltKey = Math.round(this.centerLat * 4);
    if (!this._discCache || this._discCache.n !== n || this._discCache.tiltKey !== tiltKey) {
      /* Per-disc-pixel texture row + longitude offset, cached per size
         and tilt: auto-rotate only shifts longitude, so a frame becomes
         integer lookups instead of per-pixel trigonometry. */
      const { w: tw, h: th } = this.texture;
      const tilt = this.centerLat * DEG;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const idx = [];
      const rows = [];
      const uOff = [];
      for (let y = 0; y < n; y += 1) {
        for (let x = 0; x < n; x += 1) {
          const nx = ((x + .5) / n) * 2 - 1;
          const ny = ((y + .5) / n) * 2 - 1;
          const d2 = nx * nx + ny * ny;
          if (d2 > 1) continue;
          const z = Math.sqrt(1 - d2);
          const y0 = -ny * cosT + z * sinT;
          const z0 = ny * sinT + z * cosT;
          const lat = Math.asin(Math.max(-1, Math.min(1, y0)));
          const v = .5 - lat / Math.PI;
          idx.push(y * n + x);
          rows.push(Math.min(th - 1, Math.max(0, (v * th) | 0)) * tw);
          uOff.push(Math.atan2(nx, z0) / (Math.PI * 2));
        }
      }
      this._discCache = {
        n, tiltKey,
        idx: new Int32Array(idx), rows: new Int32Array(rows), uOff: new Float32Array(uOff),
      };
      this._texCanvas.width = n;
      this._texCanvas.height = n;
    }
    const { idx, rows, uOff } = this._discCache;
    const tctx = this._texCanvas.getContext('2d');
    const frame = tctx.createImageData(n, n);
    const out = frame.data;
    const { data: tex, w: tw } = this.texture;
    const uBase = this.centerLon / 360 + .5;
    for (let i = 0; i < idx.length; i += 1) {
      let u = (uBase + uOff[i]) % 1;
      if (u < 0) u += 1;
      const si = (rows[i] + Math.min(tw - 1, (u * tw) | 0)) * 4;
      const di = idx[i] * 4;
      out[di] = tex[si]; out[di + 1] = tex[si + 1]; out[di + 2] = tex[si + 2]; out[di + 3] = 255;
    }
    tctx.putImageData(frame, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this._texCanvas, cx - r, cy - r, r * 2, r * 2);
  }

  /* GDP-style selected territory: subtle white tint + clean white
     geographic outline; hover gets a fainter outline. */
  _drawSelectionOutline(ctx) {
    for (const country of this.countries) {
      const row = this.fillByGeo?.get(country.name);
      if (!row) continue;
      const selected = row.name === this.selectedName;
      const hovered = row.name === this.hoverName;
      if (!selected && !hovered) continue;
      const path = this._countryPath(country);
      if (!path) continue;
      if (selected) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fill(path, 'evenodd');
      }
      ctx.strokeStyle = selected ? '#ffffff' : 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = selected ? 2.4 : 1.4;
      ctx.lineJoin = 'round';
      ctx.stroke(path);
    }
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
        const radius = 3.5 + 5 * Math.sqrt(row.volUsd / (this.maxVol || 1));
        return { row, ...point, t, radius, stem: 0, tipY: point.y, isTop: row === topMapped };
      })
      .filter((marker) => marker.z > .03)
      .sort((a, b) => a.z - b.z);

    /* GDP-style surface dots: small glowing point on the territory,
       amber for #1, white-ringed when active. Volume reads from the
       flag + rank + value pill above the dot. */
    for (const marker of markers) {
      const active = marker.row.name === this.hoverName || marker.row.name === this.selectedName;
      const fade = Math.min(1, marker.z / .3);
      const color = marker.isTop ? PALETTE.status.warning : seqColor(.55 + .45 * marker.t);
      ctx.save();
      ctx.globalAlpha = fade;
      const halo = ctx.createRadialGradient(marker.x, marker.y, 0, marker.x, marker.y, marker.radius * 3);
      halo.addColorStop(0, marker.isTop ? 'rgba(255, 210, 85, .35)' : 'rgba(110, 190, 255, .32)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(marker.x, marker.y, marker.radius * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(marker.x, marker.y, marker.radius * (active ? 1.25 : 1), 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = active ? 2 : 1.2;
      ctx.strokeStyle = active ? '#ffffff' : 'rgba(255,255,255,.65)';
      ctx.stroke();
      ctx.restore();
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

  /* Flag + #rank + volume pills (GDP reference). Greedy collision pass
     in rank order, limb fade via z, clamped inside the canvas. */
  _drawLabels(ctx) {
    const candidates = this.markers
      .filter((marker) => marker.z > .18
        || marker.row.name === this.hoverName || marker.row.name === this.selectedName)
      .sort((a, b) => b.row.volUsd - a.row.volUsd)
      .slice(0, this.zoomLevel > 1.25 ? 14 : 10);
    ctx.save();
    ctx.font = '700 10.5px Geist, Segoe UI, sans-serif';
    ctx.textBaseline = 'middle';
    const placed = [];
    for (const marker of candidates) {
      const rank = this.data.rows.indexOf(marker.row) + 1;
      const text = `#${rank} ${fmtUsdShort(marker.row.volUsd)}`;
      const flag = this._flagImage(marker.row.name);
      const flagW = flag ? 15 : 0;
      const flagGap = flag ? 5 : 0;
      const textW = ctx.measureText(text).width;
      const w = textW + flagW + flagGap + 16;
      const h = 22;
      let x = marker.x - w / 2;
      let y = marker.y - marker.radius - h - 7;
      x = clamp(x, 4, Math.max(4, this.w - w - 4));
      y = clamp(y, 4, Math.max(4, this.h - h - 4));
      const rect = { x, y, w, h };
      const active = marker.row.name === this.hoverName || marker.row.name === this.selectedName;
      if (!active && placed.some((q) => rect.x < q.x + q.w && rect.x + rect.w > q.x
        && rect.y < q.y + q.h && rect.y + rect.h > q.y)) continue;
      placed.push(rect);
      const fade = Math.min(1, marker.z / .35);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, h / 2);
      ctx.fillStyle = marker.row.name === this.selectedName
        ? 'rgba(8, 60, 44, 0.88)'
        : 'rgba(6, 14, 26, 0.78)';
      ctx.fill();
      ctx.strokeStyle = active ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
      if (flag) ctx.drawImage(flag, x + 8, y + (h - 10) / 2, flagW, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, x + 8 + flagW + flagGap, y + h / 2 + .5);
      ctx.restore();
      this.labelRects.push({ ...rect, marker });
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


/* 24H VOLUME block: moved out of the globe holder to sit centered
   below the globe column. Header bold with a live pulse dot, value
   below it as an odometer (speed-counter reels) showing the total
   mapped 24h volume from live data — it rolls on load and on every
   data refresh, never ticks invented numbers between updates.
   The old sequential scale bar is gone. */
export function renderGlobeVolume(container, { total = 0, label = '24H VOLUME' } = {}) {
  if (!container) return;
  const holder = container.closest('.map-holder');
  if (holder && container.parentElement === holder) holder.after(container);
  container.classList.remove('map-legend');
  container.classList.add('globe-volume-block');
  let valueEl = container.querySelector('.globe-volume-value');
  if (!valueEl) {
    container.replaceChildren();
    const head = document.createElement('div');
    head.className = 'globe-volume-head';
    const dot = document.createElement('span');
    dot.className = 'globe-volume-live-dot';
    dot.setAttribute('aria-hidden', 'true');
    const title = document.createElement('span');
    title.className = 'globe-volume-title';
    head.append(dot, title);
    valueEl = document.createElement('div');
    valueEl.className = 'globe-volume-value num';
    container.append(head, valueEl);
  }
  container.querySelector('.globe-volume-title').textContent = label;
  const formatted = fmtUsd(total, 2);
  /* Plain visible number first, odometer second: if the reel build
     ever fails, the real value stays on screen instead of a blank. */
  valueEl.textContent = formatted;
  try {
    setSpeedValue(valueEl, formatted, { animateMount: true });
    if (!valueEl.querySelector('.speed-cells')) valueEl.textContent = formatted;
  } catch {
    valueEl.textContent = formatted;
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

  /* Full view = the globe holder itself fills the whole screen
     (not the panel with ranking), close chip rides inside it. */
  const nativeRequest = typeof holder.requestFullscreen === 'function'
    ? () => holder.requestFullscreen()
    : (typeof holder.webkitRequestFullscreen === 'function'
      ? () => holder.webkitRequestFullscreen()
      : null);
  const inNative = () => document.fullscreenElement === holder
    || document.webkitFullscreenElement === holder;
  const inCssView = () => holder.classList.contains('is-fullview');
  let closeBtn = holder.querySelector('.globe-fullview-close');
  if (!closeBtn) {
    closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'globe-fullview-close';
    closeBtn.setAttribute('aria-label', 'Close full view');
    closeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
    closeBtn.hidden = true;
    holder.append(closeBtn);
  }
  const isActive = () => inNative() || inCssView();

  /* Portal the holder to <body> while in full view so position:fixed
     is measured against the viewport itself — an ancestor panel with
     transform/filter/contain would otherwise shrink the "full" view
     to the panel box (why it never looked truly full on the phone).
     A placeholder keeps its grid slot; exit restores it exactly. */
  let placeholder = null;
  const portalOut = () => {
    if (placeholder || holder.parentElement === document.body) return;
    placeholder = document.createComment('globe-holder-slot');
    holder.before(placeholder);
    document.body.append(holder);
  };
  const portalBack = () => {
    if (!placeholder) return;
    placeholder.replaceWith(holder);
    placeholder = null;
  };

  const sync = () => {
    const active = isActive();
    button.innerHTML = active ? FULLSCREEN_MINIMIZE : FULLSCREEN_MAXIMIZE;
    button.setAttribute('aria-label', active ? 'Exit full view' : 'View globe full screen');
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
    closeBtn.hidden = !active;
  };
  const enterCssView = () => {
    portalOut();
    holder.classList.add('is-fullview');
    document.documentElement.classList.add('globe-fullview-lock');
    sync();
  };
  const exitCssView = () => {
    holder.classList.remove('is-fullview');
    portalBack();
    document.documentElement.classList.remove('globe-fullview-lock');
    sync();
  };

  closeBtn.addEventListener('click', () => {
    if (inNative()) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
    else if (inCssView()) exitCssView();
  });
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
      portalOut();
      try {
        const pending = nativeRequest();
        if (pending && typeof pending.catch === 'function') {
          pending.catch(() => { portalBack(); enterCssView(); });
        }
      } catch {
        portalBack();
        enterCssView();
      }
    } else {
      enterCssView();
    }
  });
  const onFullscreenChange = () => {
    if (!inNative() && !inCssView()) portalBack();
    sync();
  };
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && inCssView()) exitCssView();
  });
  sync();
  holder.append(button);
  return button;
}

/* Full-view exchange sheet: clicking a country in full view lists its
   exchanges in a bottom overlay sheet over the still-full globe.
   Sheet close/minimize only hides the sheet; the X close exits. */
export function updateFullviewExchangeSheet(holder, row, rank, btcPrice) {
  if (!holder) return;
  let sheet = holder.querySelector('.globe-exchange-sheet');
  if (!row) { sheet?.remove(); return; }
  if (!sheet) {
    sheet = el('section', { class: 'globe-exchange-sheet', 'aria-label': 'Exchanges' });
    holder.append(sheet);
  }
  sheet.hidden = false;
  sheet.classList.remove('is-minimized');
  const close = el('button', {
    class: 'globe-sheet-close', type: 'button', 'aria-label': 'Close exchange list',
    onclick: (e) => { e.stopPropagation(); sheet.hidden = true; },
  });
  close.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
  const list = el('div', { class: 'globe-sheet-list' });
  for (const ex of row.exchanges) {
    const fallback = el('span', { class: 'exchange-logo-fallback', 'aria-hidden': 'true' }, (ex.name || '?').slice(0, 1).toUpperCase());
    const logo = /^https?:\/\//i.test(ex.image || '')
      ? el('img', { class: 'exchange-logo', src: ex.image, alt: '', width: '28', height: '28', loading: 'lazy',
          onerror: (e) => { e.currentTarget.hidden = true; fallback.hidden = false; } })
      : null;
    fallback.hidden = Boolean(logo);
    list.append(el('div', { class: 'globe-sheet-row' },
      logo, fallback,
      el('strong', { class: 'globe-sheet-name' }, ex.name),
      el('span', { class: 'globe-sheet-vol num' }, fmtUsd(ex.volBtc * (btcPrice || 0))),
      el('span', { class: 'globe-sheet-trust num', title: 'Trust score' }, ex.trust != null ? `★ ${ex.trust}` : '—'),
    ));
  }
  sheet.replaceChildren(
    el('div', { class: 'globe-sheet-grab', 'aria-hidden': 'true' }),
    el('div', { class: 'globe-sheet-head' },
      flagImage(row.name),
      el('strong', {}, el('span', { class: 'detail-rank-num' }, `#${rank}`), ` ${row.name}`),
      el('span', { class: 'globe-sheet-count' }, `${row.exchanges.length} exchanges`),
      close,
    ),
    el('div', { class: 'globe-sheet-cols' },
      el('span', {}, 'EXCHANGE'), el('span', {}, '24H VOLUME'), el('span', {}, 'TRUST')),
    list,
  );
  sheet.addEventListener('pointerdown', (e) => e.stopPropagation());
}
