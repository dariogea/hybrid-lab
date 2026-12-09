/* Lector de la exportación de Apple Salud: descomprime el zip en streaming y
   extrae solo lo necesario, sin cargar nunca el XML completo en memoria. */
(function () {
  var isNode = typeof window === 'undefined' && typeof importScripts === 'undefined' && typeof module !== 'undefined';
  var inWorker = typeof importScripts === 'function' && typeof window === 'undefined';
  var CDN = 'vendor/fflate.js';
  var F = isNode ? require('fflate') : (self.fflate || (inWorker ? (importScripts(CDN), self.fflate) : null));

  var Q = 'HKQuantityTypeIdentifier';
  var WANT = {};
  ['HeartRate', 'RestingHeartRate', 'HeartRateVariabilitySDNN', 'VO2Max', 'StepCount', 'ActiveEnergyBurned',
    'AppleExerciseTime', 'BodyMass', 'HeartRateRecoveryOneMinute', 'WalkingHeartRateAverage', 'RespiratoryRate', 'Height', 'BodyFatPercentage', 'LeanBodyMass']
    .forEach(function (k) { WANT[Q + k] = k; });
  WANT['HKCategoryTypeIdentifierSleepAnalysis'] = 'Sleep';

  function attr(s, name) {
    var k = ' ' + name + '="', i = s.indexOf(k);
    if (i < 0) return null;
    i += k.length;
    return s.slice(i, s.indexOf('"', i));
  }
  function ts(s) { // "YYYY-MM-DD HH:MM:SS +HHMM" -> epoch s
    var sign = s.charAt(20) === '-' ? -1 : 1;
    return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +s.slice(11, 13), +s.slice(14, 16), +s.slice(17, 19)) / 1000
      - sign * (+s.slice(21, 23) * 3600 + +s.slice(23, 25) * 60);
  }
  function r1(x) { return Math.round(x * 10) / 10; }

  function createParser() {
    var hrT = [], hrV = [], days = {}, steps = {}, vo2 = [], mass = [], hrr = [], workouts = [], gpx = {}, height = [], fat = [], lean = [];
    var me = {}, rest = '', inW = null;
    function day(d) { return days[d] || (days[d] = {}); }

    function record(line) {
      var t = attr(line, 'type'), k = WANT[t];
      if (!k) return;
      var sd = attr(line, 'startDate'), d = sd.slice(0, 10), v = parseFloat(attr(line, 'value'));
      var src = attr(line, 'sourceName') || '', watch = src.indexOf('Watch') >= 0;
      switch (k) {
        case 'HeartRate': hrT.push(ts(sd)); hrV.push(Math.round(v)); break;
        case 'RestingHeartRate': day(d).rhr = Math.round(v); break;
        case 'HeartRateVariabilitySDNN': var o = day(d); o.hs = (o.hs || 0) + v; o.hn = (o.hn || 0) + 1; o.hl = (o.hl || 0) + Math.log(v); break;
        case 'VO2Max': vo2.push([d, r1(v)]); break;
        case 'StepCount': var st = steps[d] || (steps[d] = {}); st[src] = (st[src] || 0) + v; break;
        case 'ActiveEnergyBurned': if (watch) day(d).kc = (day(d).kc || 0) + v; break;
        case 'AppleExerciseTime': if (watch) day(d).ex = (day(d).ex || 0) + v; break;
        case 'BodyMass': var mu = attr(line, 'unit'); mass.push([d, r1(mu === 'lb' ? v * 0.4536 : v)]); break;
        case 'Height': var hu = attr(line, 'unit'); height.push([d, Math.round((hu === 'cm' ? v : hu === 'ft' ? v * 30.48 : v * 100) * 10) / 10]); break;
        case 'BodyFatPercentage': fat.push([d, r1(v <= 1 ? v * 100 : v)]); break;
        case 'LeanBodyMass': lean.push([d, r1(v)]); break;
        case 'HeartRateRecoveryOneMinute': hrr.push([d, Math.round(v)]); break;
        case 'WalkingHeartRateAverage': day(d).wh = Math.round(v); break;
        case 'RespiratoryRate': var p = day(d); p.rs = (p.rs || 0) + v; p.rn = (p.rn || 0) + 1; break;
        case 'Sleep':
          if (!watch) break;
          var val = attr(line, 'value') || '';
          if (val.indexOf('Asleep') < 0) break;
          var ed = attr(line, 'endDate'), h = (ts(ed) - ts(sd)) / 3600, q = day(ed.slice(0, 10));
          q.sl = (q.sl || 0) + h;
          if (val.indexOf('Deep') >= 0) q.sd = (q.sd || 0) + h;
          else if (val.indexOf('REM') >= 0) q.sr = (q.sr || 0) + h;
          break;
      }
    }

    function workout(lines) {
      var head = lines[0];
      var w = {
        type: (attr(head, 'workoutActivityType') || '').replace('HKWorkoutActivityType', ''),
        start: attr(head, 'startDate'), end: attr(head, 'endDate'),
        min: r1(parseFloat(attr(head, 'duration')) || 0), segs: 0
      };
      w.id = String(ts(w.start));
      for (var i = 1; i < lines.length; i++) {
        var l = lines[i];
        if (l.indexOf('<WorkoutStatistics') >= 0) {
          var k = (attr(l, 'type') || '').replace(Q, ''), av = parseFloat(attr(l, 'average')), mx = parseFloat(attr(l, 'maximum')), sm = parseFloat(attr(l, 'sum'));
          if (k === 'HeartRate') { w.hrAvg = Math.round(av); w.hrMax = Math.round(mx); }
          else if (k === 'ActiveEnergyBurned') w.kcal = Math.round(sm);
          else if (k === 'DistanceWalkingRunning' || k === 'DistanceCycling' || k === 'DistanceSwimming') w.km = Math.round(sm * 1000) / 1000;
          else if (k === 'RunningPower') w.power = Math.round(av);
          else if (k === 'RunningStrideLength') w.stride = Math.round(av * 100) / 100;
          else if (k === 'RunningGroundContactTime') w.gct = Math.round(av);
          else if (k === 'RunningVerticalOscillation') w.vo = r1(av);
          else if (k === 'StepCount') w.steps = Math.round(sm);
        } else if (l.indexOf('<MetadataEntry') >= 0) {
          var key = attr(l, 'key'), val = attr(l, 'value') || '';
          if (key === 'HKIndoorWorkout') w.indoor = val === '1';
          else if (key === 'HKAverageMETs') w.mets = r1(parseFloat(val));
          else if (key === 'HKElevationAscended') w.elev = Math.round(parseFloat(val) / 100);
          else if (key === 'HKWeatherTemperature') { var tf = parseFloat(val); w.temp = val.indexOf('degF') >= 0 ? Math.round((tf - 32) / 1.8) : Math.round(tf); }
        } else if (l.indexOf('<WorkoutEvent') >= 0) {
          if ((attr(l, 'type') || '').indexOf('Segment') >= 0) w.segs++;
        } else if (l.indexOf('<FileReference') >= 0) {
          var path = attr(l, 'path');
          if (path) w.route = path.split('/').pop();
        }
      }
      workouts.push(w);
    }

    function line(l) {
      var i = 0;
      while (l.charCodeAt(i) === 32 || l.charCodeAt(i) === 9) i++;
      if (inW) {
        inW.push(l);
        if (l.indexOf('</Workout>', i) >= 0) { workout(inW); inW = null; }
        return;
      }
      if (l.startsWith('<Record ', i)) record(l);
      else if (l.startsWith('<Workout ', i)) {
        if (l.trimEnd().endsWith('/>')) workout([l]); else inW = [l];
      } else if (l.startsWith('<Me ', i)) {
        me.birth = attr(l, 'HKCharacteristicTypeIdentifierDateOfBirth');
        me.sex = (attr(l, 'HKCharacteristicTypeIdentifierBiologicalSex') || '').replace('HKBiologicalSex', '');
      }
    }

    return {
      xml: function (text, final) {
        var s = rest + text, a = 0, b;
        while ((b = s.indexOf('\n', a)) >= 0) { line(s.slice(a, b)); a = b + 1; }
        rest = s.slice(a);
        if (final && rest) { line(rest); rest = ''; }
      },
      gpx: function (name, text) {
        var re = /<trkpt lon="([-\d.]+)" lat="([-\d.]+)"><ele>([-\d.]+)<\/ele><time>([^<]+)<\/time>/g, m, pts = [];
        while ((m = re.exec(text))) pts.push([Date.parse(m[4]) / 1000, +m[2], +m[1], +m[3]]);
        gpx[name] = pts;
      },
      finish: function () { var r = finish(hrT, hrV, days, steps, vo2, mass, hrr, workouts, gpx, me); r.height = height; r.fat = fat; r.lean = lean; return r; }
    };
  }

  function hav(a, b) {
    var R = 6371000, p1 = a[1] * Math.PI / 180, p2 = b[1] * Math.PI / 180, dp = p2 - p1, dl = (b[2] - a[2]) * Math.PI / 180;
    return 2 * R * Math.asin(Math.sqrt(Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2)));
  }
  function lb(arr, x) { var lo = 0, hi = arr.length; while (lo < hi) { var m = (lo + hi) >> 1; if (arr[m] < x) lo = m + 1; else hi = m; } return lo; }

  function finish(hrT, hrV, days, steps, vo2, mass, hrr, workouts, gpx, me) {
    // HR ordenado
    var idx = hrT.map(function (_, i) { return i; }).sort(function (a, b) { return hrT[a] - hrT[b]; });
    var T = idx.map(function (i) { return hrT[i]; }), V = idx.map(function (i) { return hrV[i]; });
    // tabla diaria
    var keys = Object.keys(days).concat(Object.keys(steps)).filter(function (v, i, s) { return s.indexOf(v) === i; }).sort();
    var daily = keys.map(function (d) {
      var o = days[d] || {}, r = { d: d };
      if (o.rhr) r.rhr = o.rhr;
      if (o.hn) { r.hrv = r1(o.hs / o.hn); r.lnhrv = Math.round(o.hl / o.hn * 1000) / 1000; r.hrvn = o.hn; }
      if (o.kc) r.kcal = Math.round(o.kc);
      if (o.ex) r.exmin = Math.round(o.ex);
      if (o.wh) r.walkhr = o.wh;
      if (o.rn) r.resp = r1(o.rs / o.rn);
      if (o.sl && o.sl > 2) { r.sleep = Math.round(o.sl * 100) / 100; if (o.sd) r.deep = Math.round(o.sd * 100) / 100; if (o.sr) r.rem = Math.round(o.sr * 100) / 100; }
      if (steps[d]) { var mx = 0; for (var s in steps[d]) mx = Math.max(mx, steps[d][s]); r.steps = Math.round(mx); }
      return r;
    });
    // reposo de referencia por fecha (mediana de los 30 días previos)
    var rhrDays = daily.filter(function (r) { return r.rhr; });
    function rhrAt(d) {
      var t = Date.parse(d), a = rhrDays.filter(function (r) { var x = Date.parse(r.d); return x <= t && x > t - 30 * 864e5; }).map(function (r) { return r.rhr; }).sort(function (a, b) { return a - b; });
      return a.length ? a[a.length >> 1] : 60;
    }
    var age = me.birth ? (Date.now() - Date.parse(me.birth)) / 31557600000 : 30;
    var tanaka = Math.round(208 - 0.7 * age);
    var seen = workouts.map(function (w) { return w.hrMax || 0; }).filter(function (x) { return x > 0 && x <= 225; });
    var hrmax = Math.max(tanaka, seen.length ? Math.max.apply(null, seen) : 0);
    var male = me.sex !== 'Female';

    workouts.sort(function (a, b) { return a.id - b.id; });
    workouts.forEach(function (w) {
      var s = ts(w.start), e = ts(w.end), i = lb(T, s), j = lb(T, e + 1), R = rhrAt(w.start.slice(0, 10));
      var trimp = 0, edw = 0, z = [0, 0, 0, 0, 0], ser = [];
      for (var k = i; k < j; k++) {
        var dt = k + 1 < j ? Math.min(T[k + 1] - T[k], 30) : 5, x = (V[k] - R) / (hrmax - R);
        x = Math.max(0, Math.min(1, x));
        trimp += dt / 60 * x * 0.64 * Math.exp((male ? 1.92 : 1.67) * x);
        var pm = V[k] / hrmax; edw += dt / 60 * (pm >= .9 ? 5 : pm >= .8 ? 4 : pm >= .7 ? 3 : pm >= .6 ? 2 : pm >= .5 ? 1 : 0);
        z[x < .6 ? 0 : x < .7 ? 1 : x < .8 ? 2 : x < .9 ? 3 : 4] += dt;
        ser.push([T[k] - s, V[k]]);
      }
      var cover = 0; for (var c0 = 0; c0 < 5; c0++) cover += z[c0];
      if ((!ser.length || cover < w.min * 30) && w.hrAvg) { // serie escasa: estimación con la media
        var xa = Math.max(0, Math.min(1, (w.hrAvg - R) / (hrmax - R)));
        trimp = w.min * xa * 0.64 * Math.exp((male ? 1.92 : 1.67) * xa);
      }
      w.rhrRef = R; w.trimp = Math.round(trimp); w.edw = Math.round(edw);
      if (ser.length) w.zones = z.map(Math.round);
      if (w.type !== 'Walking' && ser.length) { // serie reducida a 10 s
        var out = [], b0 = -1, acc = 0, n = 0;
        ser.forEach(function (p) { var b = Math.floor(p[0] / 10); if (b !== b0 && n) { out.push([b0 * 10, Math.round(acc / n)]); acc = 0; n = 0; } b0 = b; acc += p[1]; n++; });
        if (n) out.push([b0 * 10, Math.round(acc / n)]);
        w.hr = out;
      }
      // carrera con GPS: parciales, eficiencia y desacople
      var pts = w.route && gpx[w.route];
      if (pts && pts.length > 20 && w.type !== 'Walking') {
        var stp = Math.ceil(pts.length / 400), tk = [];
        for (var q0 = 0; q0 < pts.length; q0 += stp) tk.push([Math.round(pts[q0][0] - s), Math.round(pts[q0][1] * 1e5) / 1e5, Math.round(pts[q0][2] * 1e5) / 1e5, Math.round(pts[q0][3] * 10) / 10]);
        w.track = tk;
      }
      if (pts && pts.length > 20 && (w.type === 'Running' || w.type === 'Walking')) {
        var dist = 0, gain = 0, kStart = pts[0][0], splits = [], cum = [[pts[0][0], 0]];
        for (var q = 1; q < pts.length; q++) {
          dist += hav(pts[q - 1], pts[q]); var de = pts[q][3] - pts[q - 1][3]; if (de > 0) gain += de;
          cum.push([pts[q][0], dist]);
          if (dist >= 1000 * (splits.length + 1)) { splits.push({ km: splits.length + 1, sec: Math.round(pts[q][0] - kStart), t0: Math.round(kStart - s), t1: Math.round(pts[q][0] - s) }); kStart = pts[q][0]; }
        }
        var lastLen = dist - splits.length * 1000;
        if (lastLen > 100) splits.push({ km: Math.round(dist / 10) / 100, part: Math.round(lastLen), sec: Math.round(pts[pts.length - 1][0] - kStart), t0: Math.round(kStart - s), t1: Math.round(pts[pts.length - 1][0] - s) });
        splits.forEach(function (sp) {
          var a = lb(T, s + sp.t0), b = lb(T, s + sp.t1 + 1), sum = 0, c = 0;
          for (var u = a; u < b; u++) { sum += V[u]; c++; }
          sp.hr = c ? Math.round(sum / c) : null;
        });
        if (w.type === 'Running') {
          w.splits = splits; w.gain = Math.round(gain);
          // desacople aeróbico: eficiencia (m/min por ppm) 1ª mitad vs 2ª mitad del tiempo
          var mid = (pts[0][0] + pts[pts.length - 1][0]) / 2, dMid = 0;
          for (var c2 = 0; c2 < cum.length; c2++) if (cum[c2][0] <= mid) dMid = cum[c2][1];
          var h1 = [], h2 = [];
          for (var u2 = i; u2 < j; u2++) (T[u2] <= mid ? h1 : h2).push(V[u2]);
          var avg = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
          var tHalf = (pts[pts.length - 1][0] - pts[0][0]) / 120;
          if (h1.length > 10 && h2.length > 10 && tHalf > 0) {
            var ef1 = dMid / tHalf / avg(h1), ef2 = (dist - dMid) / tHalf / avg(h2);
            w.dec = r1((ef1 - ef2) / ef1 * 100);
          }
          var durMin = (pts[pts.length - 1][0] - pts[0][0]) / 60;
          if (w.hrAvg) w.ef = Math.round(dist / durMin / w.hrAvg * 1000) / 1000;
          if (!w.km) w.km = Math.round(dist) / 1000;
        }
      }
      delete w.route;
    });

    return { v: 2, generated: new Date().toISOString(), birth: me.birth || null, sex: me.sex || null, hrmax: hrmax, tanaka: tanaka,
      daily: daily, workouts: workouts, vo2: vo2, hrr: hrr, mass: mass };
  }

  function unzipInto(parser, onFile) {
    var uz = new F.Unzip();
    uz.register(F.UnzipInflate);
    uz.onfile = function (f) {
      var n = f.name, base = n.split('/').pop();
      var isXml = /\.xml$/i.test(base) && !/cda/i.test(base), isGpx = /\.gpx$/i.test(base);
      if (!isXml && !isGpx) return;
      var dec = new TextDecoder('utf-8'), buf = [];
      f.ondata = function (err, dat, final) {
        if (err) throw err;
        if (isXml) parser.xml(dec.decode(dat, { stream: !final }), final);
        else { buf.push(dec.decode(dat, { stream: !final })); if (final) parser.gpx(base, buf.join('')); }
        if (final && onFile) onFile(base);
      };
      f.start();
    };
    return uz;
  }

  if (isNode) { module.exports = { createParser: createParser, unzipInto: unzipInto }; return; }
  if (!inWorker) { window.HLParser = { createParser: createParser, unzipInto: unzipInto }; return; }

  self.onmessage = async function (e) {
    try {
      var file = e.data.file, total = file.size, read = 0, parser = createParser();
      var uz = unzipInto(parser);
      var reader = file.stream().getReader(), last = 0;
      for (;;) {
        var r = await reader.read();
        if (r.done) { uz.push(new Uint8Array(0), true); break; }
        uz.push(r.value, false);
        read += r.value.length;
        var now = Date.now();
        if (now - last > 250) { last = now; self.postMessage({ progress: read / total }); }
      }
      self.postMessage({ progress: 1, stage: 'calc' });
      self.postMessage({ result: parser.finish() });
    } catch (err) {
      self.postMessage({ error: String(err && err.message || err) });
    }
  };
})();
