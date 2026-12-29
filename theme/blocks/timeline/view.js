/* Creators block on the front page.
 *
 * Every creator is a soft dot. The dots glide between two views:
 *   cloud   a slowly turning 3D network, one loose cluster per field (drag to
 *           turn); threads join connected people, and a dot's size is its
 *           number of connections
 *   age     a plain chart: birth year across, age at their best-known work up
 *           the side, with a line through the typical age in each century
 * A dot looks the same in both views.
 * Hover shows a name, click opens a short card. Dots that overlap under the
 * pointer slide apart up and down so each one can be picked.
 *
 * All data comes from the JSON that render.php prints (Creators in wp-admin).
 */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function format(str) {
    var args = Array.prototype.slice.call(arguments, 1);
    var i = 0;
    return String(str).replace(/%(\d+\$)?[sd]/g, function (m, pos) {
      var v = pos ? args[parseInt(pos, 10) - 1] : args[i++];
      return v === undefined ? '' : v;
    });
  }

  var TILT_MIN = 0.08, TILT = 0.24; // how far the cloud can be tipped (0 = side on)
  // The canvas reaches this far above and below its box, so a turning
  // cloud can drift into the white space instead of being cut off.
  var BLEED = 24;
  // Stable pseudo-random number in [0, 1) for a person and a purpose.
  function rnd(i, k) {
    var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function gauss(i, k) {
    var u = Math.max(1e-6, rnd(i, k));
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * rnd(i, k + 1));
  }

  // "Ludwig van Beethoven" -> "Beethoven", "Vincent van Gogh" -> "van Gogh".
  function shortName(name) {
    var w = name.trim().split(/\s+/);
    if (name.length <= 14 || w.length < 2) return name;
    var last = w[w.length - 1];
    var before = w[w.length - 2];
    if (/^(van|von|da|de|des|di|du|der|den|la|le)$/.test(before) && last.length < 6) return before + ' ' + last;
    return last;
  }

  function rgba(hex, a) {
    var n = parseInt(String(hex).replace('#', ''), 16);
    if (isNaN(n)) n = 0x555555;
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function init(root) {
    var dataEl = root.querySelector('.aoc-tl-data');
    var i18nEl = root.querySelector('.aoc-tl-i18n');
    var canvas = root.querySelector('.aoc-tl-canvas');
    var stage = root.querySelector('.aoc-tl-stage');
    if (!dataEl || !canvas || !canvas.getContext) return;
    var data = JSON.parse(dataEl.textContent);
    var T = i18nEl ? JSON.parse(i18nEl.textContent) : {};
    var ctx = canvas.getContext('2d');

    var fields = data.fields || [];
    var fieldIndex = {};
    var fieldColor = {};
    var fieldName = {};
    fields.forEach(function (f, i) { fieldIndex[f.slug] = i; fieldColor[f.slug] = f.color; fieldName[f.slug] = f.name; });
    // The time axis hugs the people actually shown, with a little air.
    var borns = (data.people || []).map(function (p) { return p.born; }).filter(function (b) { return b; });
    var start = borns.length ? Math.floor((Math.min.apply(null, borns) - 6) / 10) * 10 : (data.start || 1400);
    var end = borns.length ? Math.ceil((Math.max.apply(null, borns) + 12) / 10) * 10 : (data.end || 1950);

    var people = (data.people || []).filter(function (p) { return p.field in fieldIndex; }).map(function (p, i) {
      var died = p.died || Math.min(end, new Date().getFullYear());
      var specks = [];
      var n = 5 + Math.floor(rnd(i, 9) * 6);
      for (var k = 0; k < n; k++) {
        specks.push({ a: rnd(i, k) * TAU, d: 1.4 + rnd(i, k + 20) * 2.2, s: 0.7 + rnd(i, k + 40) * 1.6, w: (rnd(i, k + 60) - 0.5) * 0.6, phi: rnd(i, k + 80) * TAU });
      }
      return {
        i: i, id: p.id, name: p.name, short: shortName(p.name), born: p.born, died: died, diedLabel: p.died,
        field: p.field, description: p.description || '', connections: p.connections || [],
        keyYear: p.key_year, keyWork: p.key_work || '',
        r0: 0, r: 0, rs: 0, specks: specks,
        x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, tx: 0, ty: 0, tz: 0, ta: 1, al: 1, ox: 0, oy: 0, delay: 0
      };
    });
    if (!people.length) return;
    root.classList.add('is-ready');

    var byId = {};
    people.forEach(function (p) { byId[p.id] = p; });
    var edges = [];
    var seen = {};
    people.forEach(function (p) {
      p.connections.forEach(function (id) {
        var q = byId[id];
        if (!q || q === p) return;
        var key = Math.min(p.id, q.id) + '-' + Math.max(p.id, q.id);
        if (!seen[key]) { seen[key] = 1; edges.push([p, q]); }
      });
    });
    people.forEach(function (p) { p.degree = 0; });
    edges.forEach(function (e) { e[0].degree++; e[1].degree++; });
    people.forEach(function (p) { p.r0 = 4.5 + p.degree * 2.6; });
    var hasAge = function (p) { return p.keyYear && p.keyYear >= p.born; };
    var ages = people.filter(hasAge).map(function (p) { return p.keyYear - p.born; });
    var ageMin = ages.length ? Math.max(0, Math.floor((Math.min.apply(null, ages) - 2) / 5) * 5) : 20;
    var ageMax = ages.length ? Math.ceil((Math.max.apply(null, ages) + 2) / 5) * 5 : 70;
    var first = Math.ceil(start / 50) * 50;

    var W = 0, H = 0, grow = 1;
    var net = 1; // 1 = network (specks and threads), 0 = plain chart
    var view = 'cloud';
    var only = null;
    var viewT = 0;

    function area() {
      var narrow = W < 640;
      var left = narrow ? 44 : 66, right = narrow ? 14 : 24, top = 16 + BLEED, bottom = 34 + BLEED;
      return { x0: left, x1: W - right, y0: top, y1: H - bottom, cx: (left + W - right) / 2, cy: (top + H - bottom) / 2, w: W - left - right, h: H - top - bottom };
    }
    function xYear(a, y) { return a.x0 + (y - start) / (end - start) * a.w; }
    function yAge(a, age) { return a.y1 - (age - ageMin) / (ageMax - ageMin) * a.h; }

    /* ---------- target positions per view ---------- */
    var views = {
      cloud: function () {
        var a = area();
        var R = Math.min(a.w * 0.9, a.h * 1.7) * 0.5;
        var corners = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]];
        // Clamped gaussian, so a stray dot can't stretch the whole cloud.
        function g(i, k) { return Math.max(-2, Math.min(2, gauss(i, k))); }
        var pos = people.map(function (p) {
          var mine = only === p.field;
          var c = mine ? [0, 0, 0] : corners[fieldIndex[p.field] % 4].map(function (v) { return v * R * 0.33; });
          var sd = R * (mine ? 0.42 : 0.24);
          return [c[0] * 1.3 + g(p.i, 11) * sd * 1.3, c[1] * 0.7 + g(p.i, 13) * sd * 0.55, c[2] + g(p.i, 15) * sd];
        });
        var sel = people.filter(function (p) { return !only || p.field === only; });
        function spread(n) {
          for (var it = 0; it < n; it++) {
            for (var i = 0; i < sel.length; i++) for (var j = i + 1; j < sel.length; j++) {
              var A = pos[sel[i].i], B = pos[sel[j].i];
              var dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2];
              var L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
              var m = (sel[i].r + sel[j].r) * 1.9 + 8;
              if (L < m) {
                var k = (m - L) / L * 0.5;
                A[0] -= dx * k; A[1] -= dy * k; A[2] -= dz * k;
                B[0] += dx * k; B[1] += dy * k; B[2] += dz * k;
              }
            }
          }
        }
        // Scale the cloud so it fills the stage but never leaves it, at any
        // angle: sideways it can reach its widest x/z radius, up and down
        // as far as the tilt allows, both enlarged by perspective.
        function fit() {
          var cx = 0, cy = 0, cz = 0;
          sel.forEach(function (p) { cx += pos[p.i][0]; cy += pos[p.i][1]; cz += pos[p.i][2]; });
          cx /= sel.length; cy /= sel.length; cz /= sel.length;
          pos.forEach(function (q) { q[0] -= cx; q[1] -= cy; q[2] -= cz; });
          var halfW = Math.min(a.w * (W < 640 ? 0.48 : 0.46), a.h * 1.5), halfH = a.h / 2 + BLEED - 4;
          // Try the cloud at every turn and tilt it can take, and shrink or
          // grow it until the widest projected spread just fits.
          // Widest projected reach for a horizontal scale (x and z, so it holds
          // at every turn) and a vertical one, as fractions of the room.
          function reach(sh, sv) {
            var mx = 0, my = 0;
            for (var r = 0; r < TAU; r += TAU / 16) {
              var cr = Math.cos(r), sr = Math.sin(r);
              for (var t = TILT_MIN; t <= TILT + 1e-6; t += (TILT - TILT_MIN) / 3) {
                var ct = Math.cos(t), st = Math.sin(t);
                sel.forEach(function (p) {
                  var q = pos[p.i], x = q[0] * sh, y = q[1] * sv, z = q[2] * sh;
                  var x1 = x * cr + z * sr, z1 = -x * sr + z * cr;
                  var y2 = y * ct - z1 * st, z2 = y * st + z1 * ct;
                  var k = 1100 / (1100 + z2), e = p.r * 1.1;
                  mx = Math.max(mx, (Math.abs(x1) + e) * k);
                  my = Math.max(my, (Math.abs(y2) + e) * k);
                });
              }
            }
            return [mx / halfW, my / halfH];
          }
          function largest(fits) {
            var lo = 0.05, hi = 8;
            for (var n = 0; n < 16; n++) { var mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
            return lo;
          }
          // Fill the width first, then the height; the cloud may stretch a
          // little sideways or up and down to suit the shape of the screen.
          var sh = largest(function (v) { var m = reach(v, v * 0.9); return m[0] <= 1 && m[1] <= 1; });
          var sv = Math.min(sh * 2.2, largest(function (v) { return reach(sh, v)[1] <= 1; }));
          pos.forEach(function (q) { q[0] *= sh; q[1] *= sv; q[2] *= sh; });
        }
        spread(60);
        fit();
        spread(20);
        fit();
        return pos;
      },
      age: function () {
        var a = area();
        return people.map(function (p) {
          var age = hasAge(p) ? p.keyYear - p.born : ageMin;
          return [xYear(a, p.born) - a.cx, yAge(a, age) - a.cy, 0];
        });
      }
    };
    var is3D = function () { return view === 'cloud'; };

    function layout(animate) {
      people.forEach(function (p) { p.r = p.r0 * grow; });
      var pos = views[view]();
      people.forEach(function (p, i) {
        p.tx = pos[i][0]; p.ty = pos[i][1]; p.tz = pos[i][2];
        p.ta = (only && p.field !== only) || (view === 'age' && !hasAge(p)) ? 0 : 1;
        p.delay = animate && !reduceMotion ? (i % 13) * 18 + rnd(i, 5) * 120 : 0;
        if (!animate || reduceMotion) { p.x = p.tx; p.y = p.ty; p.z = p.tz; }
      });
      viewT = performance.now();
    }

    /* ---------- controls ---------- */
    var caption = root.querySelector('.aoc-tl-caption');
    function setCaption() {
      if (!caption) return;
      caption.textContent = T[view] || '';
    }
    root.querySelectorAll('.aoc-tl-views [data-view]').forEach(function (b) {
      b.addEventListener('click', function () {
        view = b.getAttribute('data-view');
        root.querySelectorAll('.aoc-tl-views [data-view]').forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
        select(null); fan = null; setCaption(); layout(true);
      });
    });
    root.querySelectorAll('.aoc-tl-field').forEach(function (b) {
      b.addEventListener('click', function () {
        only = b.getAttribute('data-field') || null;
        root.querySelectorAll('.aoc-tl-field').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        select(null); fan = null; layout(true);
      });
    });

    /* ---------- pointer: hover, click, drag to turn ---------- */
    var mouse = { x: -1e4, y: -1e4 };
    var hover = null, sel = null, fan = null, drag = null, down = null;
    var rot = 0, tilt = 0, spin = reduceMotion ? 0 : 0.0016;
    var card = root.querySelector('.aoc-tl-card');

    function pick(x, y) {
      var best = null, bd = 1e9;
      people.forEach(function (p) {
        var d = Math.hypot(p.dx - x, p.dy - y);
        if (p.al > 0.5 && d < p.r * p.p + 10 && d < bd) { bd = d; best = p; }
      });
      return best;
    }
    function select(p) {
      sel = p;
      if (!card) return;
      if (!p) { card.hidden = true; return; }
      card.querySelector('.aoc-tl-card-name').textContent = p.name;
      var meta = p.born + '–' + (p.diedLabel || '') + ' · ' + (fieldName[p.field] || '');
      if (hasAge(p)) meta += ' · ' + format(T.known || '%1$s (%2$d), %3$d', p.keyWork, p.keyYear, p.keyYear - p.born);
      if (view === 'cloud') meta += ' · ' + format(p.degree === 1 ? T.link || '%d' : T.links || '%d', p.degree);
      card.querySelector('.aoc-tl-card-meta').textContent = meta;
      card.querySelector('.aoc-tl-card-desc').textContent = p.description;
      card.hidden = false;
    }
    canvas.addEventListener('pointermove', function (e) {
      mouse.x = e.offsetX; mouse.y = e.offsetY;
      if (drag) {
        rot = drag.r - (e.clientX - drag.x) * 0.008;
        tilt = Math.max(TILT_MIN, Math.min(TILT, drag.t - (e.clientY - drag.y) * 0.006));
      }
    });
    canvas.addEventListener('pointerleave', function () { mouse.x = mouse.y = -1e4; });
    canvas.addEventListener('pointerdown', function (e) {
      down = { x: e.clientX, y: e.clientY };
      if (is3D() && e.pointerType === 'mouse') {
        drag = { x: e.clientX, y: e.clientY, r: rot, t: tilt };
        canvas.setPointerCapture(e.pointerId);
      }
    });
    canvas.addEventListener('pointerup', function (e) {
      drag = null;
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5) select(pick(e.offsetX, e.offsetY));
      down = null;
    });
    root.addEventListener('keydown', function (e) { if (e.key === 'Escape') select(null); });

    /* ---------- size ---------- */
    function resize() {
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      W = stage.clientWidth; H = stage.clientHeight + 2 * BLEED;
      // Dots grow with the picture, so a wide screen isn't a sea of specks.
      grow = Math.max(1, Math.min(2.1, W / 700, H / 300));
      canvas.width = W * dpr; canvas.height = H * dpr;
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      layout(false);
    }
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage); else window.addEventListener('resize', resize);
    resize();
    people.forEach(function (p) { p.x = (rnd(p.i, 7) - 0.5) * 40; p.y = (rnd(p.i, 8) - 0.5) * 40; p.z = 0; });
    setCaption();
    layout(true);

    // Only animate while the picture is on screen.
    var visible = true, running = false;
    function kick() { if (visible && !running) { running = true; requestAnimationFrame(frame); } }
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; kick(); }).observe(stage);
    }

    /* ---------- drawing ---------- */
    var ink = getComputedStyle(root).color || '#000';
    var display = getComputedStyle(root).getPropertyValue('--aoc-display') || 'Georgia, serif';
    var ui = getComputedStyle(root).getPropertyValue('--aoc-ui-font') || 'sans-serif';

    // Median age at best-known work for each century of births. Centuries with
    // only one person are left out, since one age is not a typical one.
    function typicalAges() {
      var groups = {};
      people.forEach(function (p) {
        if (!hasAge(p) || (only && p.field !== only)) return;
        var century = Math.floor(p.born / 100) * 100;
        (groups[century] = groups[century] || []).push(p.keyYear - p.born);
      });
      return Object.keys(groups).map(Number).sort(function (x, y) { return x - y; }).filter(function (c) {
        return groups[c].length >= 2;
      }).map(function (c) {
        var list = groups[c].sort(function (x, y) { return x - y; });
        var mid = Math.floor(list.length / 2);
        var med = list.length % 2 ? list[mid] : (list[mid - 1] + list[mid]) / 2;
        return { year: c + 50, age: med };
      });
    }

    function frame(now) {
      if (!visible) { running = false; return; }
      var t = reduceMotion ? 0 : now / 1000;
      var a = area();
      ctx.clearRect(0, 0, W, H);

      if (is3D()) {
        if (!drag && !hover && !sel && !fan) rot += spin;
        tilt += ((drag ? tilt : 0.16) - tilt) * 0.02;
      } else {
        rot = Math.atan2(Math.sin(rot), Math.cos(rot)) * 0.93;
        tilt *= 0.93;
      }
      var cr = Math.cos(rot), sr = Math.sin(rot), ct = Math.cos(tilt), st = Math.sin(tilt), F = 1100;
      function proj(x, y, z) {
        var x1 = x * cr + z * sr, z1 = -x * sr + z * cr;
        var y2 = y * ct - z1 * st, z2 = y * st + z1 * ct;
        var p = F / (F + z2);
        return [a.cx + x1 * p, a.cy + y2 * p, p, z2];
      }

      people.forEach(function (p) {
        var k = now - viewT > p.delay ? 0.045 : 0;
        if (reduceMotion) k = 1;
        p.vx = (p.vx + (p.tx - p.x) * k) * 0.82; p.vy = (p.vy + (p.ty - p.y) * k) * 0.82; p.vz = (p.vz + (p.tz - p.z) * k) * 0.82;
        if (reduceMotion) { p.x = p.tx; p.y = p.ty; p.z = p.tz; } else { p.x += p.vx; p.y += p.vy; p.z += p.vz; }
        p.al += (p.ta - p.al) * (reduceMotion ? 1 : 0.08);
        p.rs += (p.r - p.rs) * (reduceMotion ? 1 : 0.08);
        var q = proj(p.x + Math.sin(t * 0.5 + p.i) * 2.2, p.y + Math.cos(t * 0.43 + p.i * 1.7) * 2.2, p.z);
        p.dx = q[0]; p.dy = q[1]; p.p = q[2]; p.depth = q[3];
        p.fog = Math.max(0.3, Math.min(1, 0.55 + (p.p - 0.8) * 1.6));
      });

      // Overlapping dots under the pointer slide apart up and down.
      if (fan && (Math.abs(mouse.x - fan.cx) > 60 || Math.abs(mouse.y - fan.cy) > fan.half + 30 || fan.members.some(function (p) { return p.al < 0.5; }))) fan = null;
      if (!fan && !drag) {
        var near = people.filter(function (p) { return p.al > 0.5 && Math.hypot(p.dx - mouse.x, p.dy - mouse.y) < p.r * p.p + 6; });
        if (near.length) {
          var grp = people.filter(function (p) {
            return p.al > 0.5 && near.some(function (n) { return n === p || Math.hypot(p.dx - n.dx, p.dy - n.dy) < (p.r * p.p + n.r * n.p) * 0.9; });
          });
          if (grp.length > 1) {
            grp.sort(function (p, q) { return p.dy - q.dy || p.born - q.born; });
            var gap = function (p) { return p.r * p.p * 2 + 12; };
            var total = grp.reduce(function (s, p) { return s + gap(p); }, 0);
            var cx = grp.reduce(function (s, p) { return s + p.dx; }, 0) / grp.length;
            var cy = grp.reduce(function (s, p) { return s + p.dy; }, 0) / grp.length;
            var y = cy - total / 2;
            var ys = {};
            grp.forEach(function (p) { ys[p.id] = y + gap(p) / 2; y += gap(p); });
            fan = { cx: cx, cy: cy, half: total / 2, members: grp, ys: ys };
          }
        }
      }
      people.forEach(function (p) {
        var ty = fan && fan.members.indexOf(p) >= 0 ? fan.ys[p.id] - p.dy : 0;
        p.ox += (0 - p.ox) * 0.22;
        p.oy += (ty - p.oy) * 0.22;
        p.bx = p.dx; p.by = p.dy;
        p.dx += p.ox; p.dy += p.oy;
      });

      hover = mouse.x > -1e3 ? pick(mouse.x, mouse.y) : null;
      canvas.style.cursor = hover ? 'pointer' : (is3D() ? 'grab' : 'default');
      var focus = sel || hover;
      var related = [];
      net += ((is3D() ? 1 : 0) - net) * (reduceMotion ? 1 : 0.08);
      if (focus) {
        related.push(focus);
        if (is3D()) edges.forEach(function (e) { if (e[0] === focus) related.push(e[1]); if (e[1] === focus) related.push(e[0]); });
      }
      var isRelated = function (p) { return related.indexOf(p) >= 0; };

      // Guides for the chart: year and age lines, and the typical age.
      var g = Math.min(1, (now - viewT) / 900);
      if (view === 'age') {
        ctx.save();
        ctx.globalAlpha = reduceMotion ? 1 : g;
        ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1;
        ctx.font = (W < 640 ? 12 : W > 1500 ? 18 : 16) + 'px ' + ui;
        ctx.textAlign = 'center';
        for (var yr = first; yr <= end; yr += 50) {
          if (W < 640 && yr % 100) continue;
          ctx.fillText(yr, xYear(a, yr), a.y1 + 24);
        }
        ctx.textAlign = 'right';
        for (var ag = Math.ceil(ageMin / 10) * 10; ag <= ageMax; ag += 10) {
          var y = yAge(a, ag);
          ctx.beginPath(); ctx.moveTo(a.x0, y); ctx.lineTo(a.x1, y); ctx.stroke();
          ctx.fillText(format(T.years || '%d', ag), a.x0 - 10, y + 5);
        }
        var line = typicalAges().map(function (c) { return [xYear(a, c.year), yAge(a, c.age)]; });
        if (line.length > 1) {
          var tone = only ? fieldColor[only] : ink;
          ctx.strokeStyle = tone; ctx.fillStyle = tone; ctx.lineWidth = 2;
          ctx.beginPath();
          line.forEach(function (q, i) { if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
          ctx.stroke();
          var last = line[line.length - 1];
          // Label the line just past its end, or above it where there is no room.
          ctx.font = 'italic 16px ' + display;
          var label = T.typical || '';
          if (last[0] + 10 + ctx.measureText(label).width <= W - 4) {
            ctx.textAlign = 'left'; ctx.fillText(label, last[0] + 10, last[1] + 5);
          } else {
            ctx.textAlign = 'right'; ctx.fillText(label, last[0], last[1] - 10);
          }
        }
        ctx.restore();
      }

      // Threads
      edges.forEach(function (e) {
        var u = e[0], w = e[1];
        var ea = Math.min(u.al, w.al) * Math.min(u.fog, w.fog) * net;
        if (ea < 0.02) return;
        var on = focus && (u === focus || w === focus);
        var mx = (u.dx + w.dx) / 2, my = (u.dy + w.dy) / 2;
        ctx.beginPath(); ctx.moveTo(u.dx, u.dy);
        ctx.quadraticCurveTo(mx - (w.dy - u.dy) * 0.18, my + (w.dx - u.dx) * 0.18, w.dx, w.dy);
        ctx.strokeStyle = 'rgba(0,0,0,' + (on ? 0.6 : focus ? 0.05 : (only ? 0.3 : 0.18)) * ea + ')';
        ctx.lineWidth = on ? 1.1 : 0.7;
        ctx.stroke();
      });

      // Dots, far ones first
      people.slice().sort(function (p, q) { return q.depth - p.depth; }).forEach(function (p) {
        if (p.al < 0.01) return;
        var dim = focus && !isRelated(p) && p !== hover;
        var al = (dim ? (sel ? 0.07 : 0.25) : 1) * p.al * p.fog;
        var col = fieldColor[p.field];
        if (net > 0.02) p.specks.forEach(function (s) {
          var ang = s.a + t * s.w, rr = p.rs * s.d;
          var q = proj(p.x + Math.cos(ang) * rr, p.y + Math.sin(ang) * rr * Math.cos(s.phi), p.z + Math.sin(ang) * rr * Math.sin(s.phi));
          ctx.beginPath(); ctx.arc(q[0] + p.ox, q[1] + p.oy, s.s * q[2], 0, TAU);
          ctx.fillStyle = rgba(col, 0.55 * al * net); ctx.fill();
        });
        if (Math.abs(p.oy) > 3) {
          ctx.beginPath(); ctx.moveTo(p.bx, p.by); ctx.lineTo(p.dx, p.dy);
          ctx.strokeStyle = 'rgba(0,0,0,' + 0.25 * p.al + ')'; ctx.lineWidth = 0.6; ctx.stroke();
        }
        var r = p.rs * p.p * (p === hover || p === sel ? 1.3 : 1);
        ctx.beginPath(); ctx.arc(p.dx, p.dy, r, 0, TAU);
        ctx.fillStyle = rgba(col, 0.48 * al); ctx.fill();
        ctx.strokeStyle = rgba(col, 0.85 * al); ctx.lineWidth = 1; ctx.stroke();
        ctx.beginPath(); ctx.arc(p.dx, p.dy, 1.6, 0, TAU);
        ctx.fillStyle = 'rgba(0,0,0,' + 0.7 * al + ')'; ctx.fill();

        var showLabel = p !== sel && ((sel && isRelated(p)) || p === hover || (fan && fan.members.indexOf(p) >= 0) || (only && !focus && p.field === only));
        if (showLabel) {
          var label = view === 'age' && only && !focus && hasAge(p) ? p.short + ' (' + (p.keyYear - p.born) + ')' : p.short;
          ctx.font = (p === hover ? 17 : 13) + 'px ' + display;
          ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,' + 0.9 * p.al + ')';
          // A name that would run off the right edge goes left of its dot.
          var lx = p.dx + r + 5;
          if (lx + ctx.measureText(label).width > W - 4) lx = p.dx - r - 5 - ctx.measureText(label).width;
          ctx.strokeText(label, lx, p.dy + 4);
          ctx.fillStyle = ink; ctx.globalAlpha = p.al; ctx.fillText(label, lx, p.dy + 4); ctx.globalAlpha = 1;
        }
      });

      // Card beside the selected person, on the side away from their connections
      if (card && !card.hidden) {
        if (!sel || sel.al < 0.5) { select(null); }
        else {
          var others = related.filter(function (p) { return p !== sel; });
          var mean = others.length ? others.reduce(function (s, p) { return s + p.dx; }, 0) / others.length : sel.dx - 1;
          var cw = card.offsetWidth, ch = card.offsetHeight, rr2 = sel.r * sel.p + 24;
          var left = mean > sel.dx ? sel.dx - rr2 - cw : sel.dx + rr2;
          if (left < 8) left = sel.dx + rr2;
          if (left + cw > W - 8) left = Math.max(8, sel.dx - rr2 - cw);
          card.style.left = left + 'px';
          card.style.top = Math.max(8, Math.min(H - 2 * BLEED - ch - 8, sel.dy - BLEED - 30)) + 'px';
        }
      }
      requestAnimationFrame(frame);
    }
    kick();
  }

  function boot() { document.querySelectorAll('[data-aoc-timeline]').forEach(init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
