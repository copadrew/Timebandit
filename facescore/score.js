/*
 * Face Score — proportion and symmetry math, for amusement only.
 * Input: the 68 face landmarks (iBUG layout) as [{x,y}, ...] from face-api.js.
 * Works in the browser (window.FaceScore) and in Node (module.exports) so it can be unit-tested.
 *
 * Landmark index reference (subject's right side appears on the image's left):
 *   0-16 jaw (8 = chin) · 17-21 / 22-26 brows · 27-30 nose bridge (27 = between the eyes)
 *   31-35 nostrils (33 = base of nose) · 36-41 / 42-47 eyes (39, 42 inner corners)
 *   48-59 outer lips (48, 54 corners) · 60-67 inner lips
 */
(function (root) {
  'use strict';

  var MIRROR_PAIRS = [
    [0, 16], [1, 15], [2, 14], [3, 13], [4, 12], [5, 11], [6, 10], [7, 9],
    [17, 26], [18, 25], [19, 24], [20, 23], [21, 22],
    [36, 45], [37, 44], [38, 43], [39, 42], [40, 47], [41, 46],
    [31, 35], [32, 34], [48, 54], [49, 53], [50, 52], [59, 55], [58, 56], [60, 64], [61, 63], [67, 65]
  ];
  var MIDLINE = [27, 28, 29, 30, 33, 51, 62, 66, 57, 8];
  // Classic-rule targets translated to this face map (textbook value in the comment).
  var TARGETS = {
    eyes: 1.45,   // one eye width apart (1.0)
    fifths: 5.8,  // face five eyes wide (5.0)
    mouth: 2.1,   // mouth 1.618 x the nose wings
    thirds: 1.0,  // brow-nose = nose-chin
    lips: 2.0     // lips-chin = 2 x nose-lips
  };

  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function mid(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  function avg(pts) {
    var s = pts.reduce(function (o, p) { return { x: o.x + p.x, y: o.y + p.y }; }, { x: 0, y: 0 });
    return { x: s.x / pts.length, y: s.y / pts.length };
  }

  // Rotate the face upright: the line between the eye centres becomes horizontal.
  function normalize(p) {
    var le = avg(p.slice(36, 42)), re = avg(p.slice(42, 48));
    var ang = Math.atan2(re.y - le.y, re.x - le.x);
    var c = Math.cos(-ang), s = Math.sin(-ang), o = mid(le, re);
    return p.map(function (q) {
      var dx = q.x - o.x, dy = q.y - o.y;
      return { x: dx * c - dy * s, y: dx * s + dy * c };
    });
  }

  // Best vertical midline x (faces are upright after normalize): median of midline points.
  function midlineX(p) {
    var xs = MIDLINE.map(function (i) { return p[i].x; }).sort(function (a, b) { return a - b; });
    var m = xs.length >> 1;
    return xs.length % 2 ? xs[m] : (xs[m - 1] + xs[m]) / 2;
  }

  // 10 when the ratio hits the target, falling off smoothly; tol = relative error that costs ~6.3 points.
  function closeness(value, target, tol) {
    var e = (value / target - 1) / tol;
    return 10 * Math.exp(-e * e);
  }

  function round1(x) { return Math.round(x * 10) / 10; }

  /*
   * Returns { overall, title, metrics: [{key, label, value, target, score, about}], pose: {turned, warning} }.
   */
  function analyze(points) {
    if (!points || points.length !== 68) throw new Error('Need 68 face landmarks.');
    var p = normalize(points);
    var faceW = dist(p[0], p[16]);
    if (!(faceW > 0)) throw new Error('Face too small to measure.');

    // Symmetry: mirror one side across the midline, see how far it lands from its partner.
    var mx = midlineX(p);
    var err = MIRROR_PAIRS.reduce(function (sum, pr) {
      var a = p[pr[0]], b = p[pr[1]];
      return sum + Math.hypot((2 * mx - a.x) - b.x, a.y - b.y);
    }, 0) / MIRROR_PAIRS.length / faceW;
    var symmetry = 10 * Math.max(0, 1 - err / 0.09);

    var eyeWR = dist(p[36], p[39]), eyeWL = dist(p[42], p[45]), eyeW = (eyeWR + eyeWL) / 2;
    var eyeGap = dist(p[39], p[42]);
    var noseW = dist(p[31], p[35]);
    var mouthW = dist(p[48], p[54]);
    var browY = (p[19].y + p[24].y) / 2;
    var noseBaseY = p[33].y, chinY = p[8].y, lipsY = (p[62].y + p[66].y) / 2;

    // Targets are the classic rules as this 68-point face map measures them. The map puts eye corners
    // inside the visible eye, nose points at the nostrils (not the nose wings) and the jaw ends at ear
    // level, so the raw textbook numbers (1, 5, 1.618) would mark nearly every real face as "off".
    var T = TARGETS;
    var metrics = [
      { key: 'symmetry', label: 'Symmetry', value: round1(err * 100), target: 0, score: symmetry,
        about: 'How closely the left and right sides mirror each other.' },
      { key: 'eyes', label: 'Eye spacing', value: eyeGap / eyeW, target: T.eyes, score: closeness(eyeGap / eyeW, T.eyes, 0.25),
        about: 'Gap between the eyes compared with one eye\'s width. The classic rule: one eye apart.' },
      { key: 'fifths', label: 'Rule of fifths', value: faceW / eyeW, target: T.fifths, score: closeness(faceW / eyeW, T.fifths, 0.2),
        about: 'Face width measured in eye widths. Artists draw faces five eyes wide.' },
      { key: 'mouth', label: 'Mouth to nose', value: mouthW / noseW, target: T.mouth, score: closeness(mouthW / noseW, T.mouth, 0.25),
        about: 'Mouth width compared with nose width, the golden-ratio fans\' favourite. A big smile stretches it.' },
      { key: 'thirds', label: 'Facial thirds', value: (noseBaseY - browY) / (chinY - noseBaseY), target: T.thirds,
        score: closeness((noseBaseY - browY) / (chinY - noseBaseY), T.thirds, 0.25),
        about: 'Brow-to-nose compared with nose-to-chin. The classic rule makes them equal.' },
      { key: 'lips', label: 'Lower face', value: (chinY - lipsY) / (lipsY - noseBaseY), target: T.lips,
        score: closeness((chinY - lipsY) / (lipsY - noseBaseY), T.lips, 0.3),
        about: 'Lips-to-chin compared with nose-to-lips. The classic rule is 2 to 1.' }
    ];
    metrics.forEach(function (m) { m.score = round1(m.score); if (m.key !== 'symmetry') m.value = Math.round(m.value * 100) / 100; });

    var weights = { symmetry: 2, eyes: 1, fifths: 1, mouth: 1, thirds: 1, lips: 1 };
    var wsum = 0, total = 0;
    metrics.forEach(function (m) { total += m.score * weights[m.key]; wsum += weights[m.key]; });
    var overall = round1(total / wsum);

    // Head turned sideways skews every ratio. Compare nose-tip distance to each cheek.
    var turn = Math.abs(dist(p[30], p[2]) - dist(p[30], p[14])) / faceW;
    var turned = turn > 0.12;

    return {
      overall: overall,
      title: titleFor(overall),
      metrics: metrics,
      pose: { turned: turned, turn: round1(turn * 100),
        warning: turned ? 'Head looks turned. Face the camera straight on for a fair reading.' : '' }
    };
  }

  // Every tier is friendly: this is a toy, not a verdict.
  var TITLES = [
    [9, 'Golden-ratio royalty'], [8, 'Head-turner'], [7, 'Classic good looks'],
    [6, 'Charming character'], [5, 'Uniquely you'], [0, 'One of a kind']
  ];
  function titleFor(score) {
    for (var i = 0; i < TITLES.length; i++) if (score >= TITLES[i][0]) return TITLES[i][1];
    return TITLES[TITLES.length - 1][1];
  }

  var api = { TARGETS: TARGETS, analyze: analyze, normalize: normalize, closeness: closeness, titleFor: titleFor, MIRROR_PAIRS: MIRROR_PAIRS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FaceScore = api;
})(this);
