// 산악 오토바이와 총 모형. 자기 앞은 +z, 오른쪽은 -x, 땅이 y=0 (GPT가 만든 모형)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V3 = THREE.Vector3;
const v = (x, y, z) => new V3(x, y, z);
const UP = v(0, 1, 0);
const PI = Math.PI;
const TAU = PI * 2;
const SIDES = [-1, 1];

const BLACK = '#111317';
const RUBBER = '#17191c';
const INK = '#20242a';
const GRAPHITE = '#343a42';
const STEEL = '#818b94';
const ALLOY = '#b8c1c8';
const CHROME = '#dce3e7';
const WHITE = '#f0f1eb';
const GOLD = '#d5a34b';
const BRONZE = '#997554';
const ORANGE = '#ff601c';

const WR = .34;
const AX = v(0, .34, .80);
const BX = v(0, .33, -.64);
const STEER = v(0, 1.06, .375);

export const MUZZLE = v(0, .088, .346);

function tube(a, b, r, r2 = r, n = 12) {
  const d = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r2, r, d.length(), n, 1);
  g.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())
  );
  g.translate(
    (a.x + b.x) * .5,
    (a.y + b.y) * .5,
    (a.z + b.z) * .5
  );
  return g;
}

function curve(pts, r, n = 24, k = 8) {
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts),
    n,
    r,
    k,
    false
  );
}

function box(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.rotateX(rx);
  g.rotateY(ry);
  g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}

function sph(r, x, y, z, sx = 1, sy = 1, sz = 1, n = 12) {
  const g = new THREE.SphereGeometry(
    r,
    n,
    Math.max(4, Math.floor(n * .65))
  );
  g.scale(sx, sy, sz);
  g.translate(x, y, z);
  return g;
}

function between(a, b, t) {
  return a.clone().lerp(b, t);
}

function axle(x1, x2, y, z, r, n = 16) {
  return tube(v(x1, y, z), v(x2, y, z), r, r, n);
}

function ringX(radius, thickness, x, y, z, radial = 6, segments = 32) {
  return new THREE.TorusGeometry(
    radius,
    thickness,
    radial,
    segments
  ).rotateY(PI / 2).translate(x, y, z);
}

// Closed longitudinal loft.
// Each row is [z, bottomY, topY, halfWidth, centreX, crownFactor].
// Cross sections are counterclockwise when viewed from +z.
function loft(rows) {
  const pos = [];
  const rings = [];

  for (const [z, bottom, top, w, x = 0, crown = 1] of rows) {
    const h = top - bottom;
    const c = Math.min(.20, .10 * crown);

    rings.push([
      [x + w,       bottom + h * .30, z],
      [x + w * .97, top - h * .30,    z],
      [x + w * .74, top - h * c,      z],
      [x,           top,              z],
      [x - w * .74, top - h * c,      z],
      [x - w * .97, top - h * .30,    z],
      [x - w,       bottom + h * .30, z],
      [x - w * .70, bottom,           z],
      [x + w * .70, bottom,           z]
    ]);
  }

  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  const count = rings[0].length;

  for (let j = 0; j < rings.length - 1; j++) {
    const a = rings[j];
    const b = rings[j + 1];

    for (let i = 0; i < count; i++) {
      const k = (i + 1) % count;
      tri(a[i], a[k], b[k]);
      tri(a[i], b[k], b[i]);
    }
  }

  const first = rings[0];
  const last = rings[rings.length - 1];

  for (let i = 1; i < count - 1; i++) {
    tri(first[0], first[i + 1], first[i]);
    tri(last[0], last[i], last[i + 1]);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

// Bevelled side silhouette. Points are [z, y] in chassis coordinates.
// Extrusion runs along x and is centred on the requested x position.
function sidePanel(points, x, depth, bevel = .004) {
  const shape = new THREE.Shape();

  shape.moveTo(-points[0][0], points[0][1]);

  for (let i = 1; i < points.length; i++) {
    shape.lineTo(-points[i][0], points[i][1]);
  }

  shape.closePath();

  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 3
  });

  g.translate(0, 0, -depth / 2);
  g.rotateY(PI / 2);
  g.translate(x, 0, 0);
  return g;
}

// Front-facing bevelled plate. Points are [x, y] around its local centre.
function frontPanel(points, x, y, z, depth, bevel = .003, tilt = 0) {
  const shape = new THREE.Shape();

  shape.moveTo(points[0][0], points[0][1]);

  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }

  shape.closePath();

  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 3
  });

  g.translate(0, 0, -depth / 2);
  g.rotateX(tilt);
  g.translate(x, y, z);
  return g;
}

// Annular solid with an x-axis, including both faces and both edges.
function annulus(inner, outer, width, x, segments = 32) {
  const pos = [];
  const point = (xx, r, a) => [xx, r * Math.cos(a), r * Math.sin(a)];
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  const quad = (a, b, c, d) => {
    tri(a, b, c);
    tri(a, c, d);
  };

  const l = x - width / 2;
  const r = x + width / 2;

  for (let i = 0; i < segments; i++) {
    const a = TAU * i / segments;
    const b = TAU * (i + 1) / segments;

    const lo0 = point(l, outer, a);
    const lo1 = point(l, outer, b);
    const li0 = point(l, inner, a);
    const li1 = point(l, inner, b);
    const ro0 = point(r, outer, a);
    const ro1 = point(r, outer, b);
    const ri0 = point(r, inner, a);
    const ri1 = point(r, inner, b);

    quad(ri0, ro0, ro1, ri1);
    quad(li0, li1, lo1, lo0);
    quad(lo0, lo1, ro1, ro0);
    quad(li0, ri0, ri1, li1);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

// Radial placement around a wheel. The local +y direction points outward.
function radialBlock(w, h, d, x, radius, angle, lean = 0, yaw = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.rotateY(yaw);
  g.rotateZ(lean);
  g.translate(x, radius, 0);
  g.rotateX(angle);
  return g;
}

export function makeMoto(paint) {
  function assembly() {
    const parts = [];

    function add(g, color, metalness = .08, roughness = .42) {
      parts.push(paint(g, color, metalness, roughness));
    }

    function rod(a, b, r, color, metalness = .75, roughness = .32,
                 r2 = r, segments = 10) {
      add(tube(a, b, r, r2, segments), color, metalness, roughness);
    }

    function pipe(points, r, color, metalness = .65, roughness = .32,
                  segments = 16, sides = 7) {
      add(curve(points, r, segments, sides), color, metalness, roughness);
    }

    function finish() {
      return mergeGeometries(parts, false);
    }

    return { add, rod, pipe, finish };
  }

  function wheel(rear) {
    const { add, rod, finish } = assembly();

    const R = rear ? .33 : WR;
    const width = rear ? .115 : .085;
    const half = width / 2;
    const rimR = rear ? .228 : .255;
    const treadDepth = rear ? .018 : .016;
    const carcassR = R - treadDepth;
    const tyreRadius = (carcassR - rimR + .004) / 2;
    const centreR = carcassR - tyreRadius;

    // Rounded carcass with a deliberately broader rear section.
    const tyre = new THREE.TorusGeometry(
      centreR,
      tyreRadius,
      12,
      44
    );

    tyre.scale(1, 1, half * .96 / tyreRadius);
    tyre.rotateY(PI / 2);
    add(tyre, '#101113', 0, .94);

    // Raised sidewall ribs and bead edges.
    for (const s of SIDES) {
      add(
        ringX(centreR - .006, .0023, s * half * .955, 0, 0, 4, 36),
        '#222326', 0, .88
      );

      add(
        ringX(rimR + .008, .004, s * half * .54, 0, 0, 5, 36),
        RUBBER, 0, .86
      );
    }

    // Alternating central drive blocks and staggered shoulder lugs.
    const rows = rear ? 32 : 36;

    for (let i = 0; i < rows; i++) {
      const a = TAU * i / rows;
      const alternate = i % 2 ? 1 : -1;
      const h = treadDepth + .006;
      const d = rear ? .034 : .028;

      // Compensate for the tangent corners so the outer envelope is R.
      const outer = Math.sqrt(R * R - d * d / 4);

      add(
        radialBlock(
          width * .41,
          h,
          d,
          alternate * width * .046,
          outer - h / 2,
          a
        ),
        '#16181a', 0, .96
      );

      for (const s of SIDES) {
        const shoulderAngle = a + TAU / rows * (s > 0 ? .43 : .57);

        add(
          radialBlock(
            width * .265,
            h * 1.12,
            d * .83,
            s * width * .345,
            R - h * .64 - .009,
            shoulderAngle,
            -s * .32,
            s * alternate * .14
          ),
          '#191b1e', 0, .94
        );
      }
    }

    // Black anodised rim with machined lips.
    add(
      annulus(rimR - .014, rimR + .004, rear ? .047 : .036, 0, 40),
      '#292e34', .78, .29
    );

    for (const s of SIDES) {
      const x = s * (rear ? .0235 : .018);

      add(
        ringX(rimR - .003, .004, x, 0, 0, 5, 40),
        ALLOY, .88, .24
      );
    }

    // Hub barrel, spoke flanges and axle.
    const hubHalf = rear ? .058 : .048;

    add(axle(-hubHalf, hubHalf, 0, 0, .025, 16), GRAPHITE, .78, .32);
    add(axle(-.084, .084, 0, 0, .0115, 12), STEEL, .88, .26);

    for (const s of SIDES) {
      const x = s * (rear ? .039 : .032);

      add(
        axle(x - .005, x + .005, 0, 0, .036, 16),
        STEEL, .82, .3
      );

      add(
        axle(s * hubHalf, s * (hubHalf + .011), 0, 0, .018, 12),
        ALLOY, .85, .27
      );
    }

    // Fourteen crossed spokes per flange.
    for (let i = 0; i < 28; i++) {
      const s = i % 2 ? 1 : -1;
      const a = TAU * i / 28;
      const b = a + (i % 4 < 2 ? .48 : -.48);
      const start = v(
        s * (rear ? .041 : .034),
        Math.cos(b) * .032,
        Math.sin(b) * .032
      );
      const end = v(
        s * .006,
        Math.cos(a) * (rimR - .012),
        Math.sin(a) * (rimR - .012)
      );

      rod(start, end, .00165, '#c8d0d5', .9, .27, .00145, 4);

      rod(
        between(start, end, .955),
        end,
        .003,
        STEEL, .85, .26, .003, 5
      );
    }

    function brakeDisc(x, radius) {
      add(
        annulus(radius - .026, radius, .0045, x, 36),
        '#b7bec2', .92, .28
      );

      add(
        annulus(.020, .043, .0055, x, 20),
        GRAPHITE, .82, .3
      );

      const count = 6;

      for (let i = 0; i < count; i++) {
        const a = TAU * i / count;

        const g = box(
          .005,
          radius - .059,
          .014,
          x,
          (radius - .026 + .033) * .5,
          0,
          .18
        );

        g.rotateX(a);
        add(g, '#69737b', .86, .3);

        const y = Math.cos(a) * .033;
        const z = Math.sin(a) * .033;

        add(
          axle(x - .004, x + .004, y, z, .004, 6),
          CHROME, .9, .22
        );
      }

      // Dark inset marks on the outer braking track.
      const face = x + Math.sign(x) * .0024;

      for (let i = 0; i < 18; i++) {
        const a = TAU * i / 18;
        const r = radius - (i % 2 ? .009 : .017);

        add(
          axle(
            face - .00035,
            face + .00035,
            Math.cos(a) * r,
            Math.sin(a) * r,
            .0036,
            5
          ),
          '#4b5359', .55, .48
        );
      }
    }

    brakeDisc(rear ? -.061 : -.054, rear ? .105 : .123);

    if (rear) {
      // The chain line is on the rider's left, +x.
      const x = .073;

      add(annulus(.070, .096, .006, x, 32), '#8e7953', .77, .34);
      add(annulus(.022, .042, .008, x, 20), STEEL, .82, .3);

      for (let i = 0; i < 6; i++) {
        const a = TAU * i / 6;

        add(
          radialBlock(.007, .046, .015, x, .055, a),
          '#9c865e', .78, .32
        );

        add(
          axle(
            x - .005,
            x + .006,
            .033 * Math.cos(a),
            .033 * Math.sin(a),
            .0045,
            6
          ),
          CHROME, .9, .25
        );
      }

      for (let i = 0; i < 32; i++) {
        add(
          radialBlock(.0065, .009, .009, x, .098, TAU * i / 32),
          '#b29a68', .8, .32
        );
      }
    }

    return finish();
  }

  function frame(col) {
    const { add, rod, pipe, finish } = assembly();

    const pivot = v(0, .445, -.115);
    const headTop = v(0, 1.035, .387);
    const headBottom = v(0, .854, .484);

    // Steering head and the main aluminium perimeter spars.
    rod(headBottom, headTop, .037, GRAPHITE, .8, .3, .034, 14);

    for (const s of SIDES) {
      const x = s * .095;

      const spar = [
        [.458, .867],
        [.380, .904],
        [.080, .775],
        [-.105, .617],
        [-.152, .475],
        [-.120, .422],
        [-.066, .459],
        [-.026, .596],
        [.142, .721],
        [.389, .825]
      ];

      // The forward end converges towards the steering head.
      const beam = sidePanel(spar, x, .029, .005);
      const bp = beam.getAttribute('position');

      for (let i = 0; i < bp.count; i++) {
        const t = THREE.MathUtils.clamp(
          (bp.getZ(i) - .10) / .36,
          0,
          1
        );
        bp.setX(i, bp.getX(i) - s * .069 * t);
      }

      beam.computeVertexNormals();
      add(beam, '#abb4ba', .79, .3);

      rod(
        v(s * .045, .848, .438),
        v(s * .087, .505, .304),
        .022, ALLOY, .8, .32, .017, 10
      );

      pipe([
        v(s * .087, .505, .304),
        v(s * .088, .368, .263),
        v(s * .086, .314, .161),
        v(s * .086, .315, -.040),
        v(s * .092, .439, -.115)
      ], .016, STEEL, .78, .34, 14, 7);

      // Rear subframe, following the seat and tail.
      rod(
        v(s * .085, .698, -.015),
        v(s * .080, .836, -.635),
        .015, GRAPHITE, .73, .35, .012, 8
      );

      rod(
        v(s * .087, .484, -.130),
        v(s * .079, .824, -.546),
        .013, STEEL, .75, .34, .012, 8
      );

      rod(
        v(s * .083, .777, -.315),
        v(s * .081, .636, -.309),
        .012, GRAPHITE, .7, .36, .010, 8
      );
    }

    add(axle(-.131, .131, pivot.y, pivot.z, .033, 16), INK, .76, .32);

    for (const s of SIDES) {
      add(
        axle(s * .123, s * .139, pivot.y, pivot.z, .018, 8),
        ALLOY, .9, .25
      );
    }

    // Tapered twin-sided swingarm.
    for (const s of SIDES) {
      const arm = sidePanel([
        [-.690, .315],
        [-.668, .363],
        [-.465, .412],
        [-.195, .480],
        [-.107, .483],
        [-.091, .431],
        [-.136, .392],
        [-.442, .331],
        [-.642, .304]
      ], s * .094, .027, .004);

      add(arm, '#a6afb5', .8, .31);

      add(
        sidePanel([
          [-.605, .343],
          [-.421, .386],
          [-.201, .442],
          [-.232, .417],
          [-.482, .358]
        ], s * .109, .003, .001),
        '#747e86', .75, .37
      );

      add(
        axle(s * .072, s * .117, BX.y, BX.z, .028, 12),
        GRAPHITE, .8, .3
      );

      add(
        axle(s * .116, s * .128, BX.y, BX.z, .015, 6),
        CHROME, .9, .23
      );

      add(
        box(.016, .025, .072, s * .111, .333, -.652, -.10),
        STEEL, .8, .32
      );
    }

    add(axle(-.094, .094, .417, -.251, .021, 12), STEEL, .8, .31);

    // Rear shock with a genuine helical spring.
    const shockA = v(0, .411, -.272);
    const shockB = v(0, .792, -.072);
    const shockDir = shockB.clone().sub(shockA).normalize();
    const springX = v(1, 0, 0);
    const springY = shockDir.clone().cross(springX).normalize();

    rod(shockA, shockB, .016, CHROME, .95, .2, .016, 12);

    rod(
      between(shockA, shockB, .52),
      shockB,
      .032, GRAPHITE, .75, .29, .030, 12
    );

    for (const t of [.12, .82]) {
      rod(
        between(shockA, shockB, t),
        between(shockA, shockB, t + .045),
        .045, INK, .8, .28, .045, 12
      );
    }

    const coil = [];

    for (let i = 0; i <= 88; i++) {
      const t = i / 88;
      const a = TAU * 7.5 * t;

      coil.push(
        between(shockA, shockB, .164 + .655 * t)
          .addScaledVector(springX, .037 * Math.cos(a))
          .addScaledVector(springY, .037 * Math.sin(a))
      );
    }

    pipe(coil, .0061, '#ed5725', .35, .27, 88, 5);

    add(axle(-.055, .055, shockA.y, shockA.z, .017, 10), INK, .7, .36);
    add(axle(-.070, .070, shockB.y, shockB.z, .018, 10), STEEL, .8, .32);

    // Single-cylinder engine, crankcases and sump.
    add(
      sidePanel([
        [-.087, .365],
        [-.045, .331],
        [.130, .327],
        [.221, .366],
        [.247, .441],
        [.214, .510],
        [.140, .550],
        [.008, .555],
        [-.073, .497]
      ], 0, .174, .009),
      '#555e65', .76, .37
    );

    add(
      loft([
        [-.073, .302, .344, .074],
        [.015, .286, .343, .108],
        [.173, .287, .348, .107],
        [.257, .315, .365, .078]
      ]),
      '#636c72', .8, .35
    );

    const cylA = v(0, .487, .112);
    const cylB = v(0, .704, .185);

    rod(cylA, cylB, .078, '#434a50', .75, .38, .072, 12);

    for (let i = 0; i < 8; i++) {
      const t = .13 + i * .092;
      const a = between(cylA, cylB, t);
      const b = between(cylA, cylB, t + .031);
      const r = .090 - i * .0011;

      rod(a, b, r, '#929ba1', .83, .32, r, 12);
    }

    rod(
      between(cylA, cylB, .83),
      between(cylA, cylB, 1.05),
      .089, STEEL, .8, .33, .086, 12
    );

    rod(
      between(cylA, cylB, 1.05),
      between(cylA, cylB, 1.15),
      .082, GRAPHITE, .72, .32, .070, 12
    );

    // Intake boot and airbox.
    pipe([
      v(0, .665, .135),
      v(0, .679, .056),
      v(0, .690, -.023),
      v(0, .720, -.104)
    ], .035, BLACK, .12, .64, 10, 8);

    add(
      loft([
        [-.386, .687, .825, .069],
        [-.295, .621, .842, .096],
        [-.152, .632, .838, .103],
        [-.056, .705, .815, .080]
      ]),
      '#23282d', .15, .6
    );

    for (const s of SIDES) {
      const right = s < 0;
      const y = right ? .426 : .432;
      const z = right ? .075 : .105;
      const radius = right ? .092 : .077;

      add(
        axle(s * .078, s * .114, y, z, radius, 20),
        right ? '#777f85' : '#69737a', .82, .34
      );

      add(
        axle(s * .112, s * .124, y, z, radius * .84, 20),
        right ? '#4b535a' : '#555e65', .74, .34
      );

      add(
        ringX(radius * .77, .003, s * .125, y, z, 5, 20),
        STEEL, .85, .27
      );

      add(
        axle(s * .123, s * .128, y, z, .024, 12),
        GRAPHITE, .8, .31
      );

      for (let i = 0; i < 7; i++) {
        const a = TAU * i / 7;

        add(
          axle(
            s * .113,
            s * .122,
            y + Math.cos(a) * radius * .91,
            z + Math.sin(a) * radius * .91,
            .0045,
            6
          ),
          CHROME, .9, .24
        );
      }

      // Radiator cores and cooling louvres.
      const radX = s * .100;

      add(
        box(.058, .203, .095, radX, .721, .320, -.28),
        '#30383e', .72, .4
      );

      for (let i = 0; i < 9; i++) {
        const dy = (i - 4) * .020;

        add(
          box(
            .061, .0055, .096,
            radX,
            .721 + dy * Math.cos(.28),
            .320 - dy * Math.sin(.28),
            -.28
          ),
          '#818c93', .8, .34
        );
      }

      for (const dz of [-.044, .044]) {
        rod(
          v(radX, .620, .349 + dz),
          v(radX, .820, .292 + dz),
          .009, STEEL, .77, .34, .009, 8
        );
      }

      pipe([
        v(s * .077, .623, .321),
        v(s * .076, .569, .289),
        v(s * .073, .538, .226)
      ], .011, RUBBER, .06, .68, 8, 6);
    }

    // Fuel cell and sculpted top plastics.
    add(
      loft([
        [-.092, .748, .879, .074],
        [-.010, .750, .918, .099],
        [.092, .752, .960, .122],
        [.196, .760, .990, .127],
        [.288, .794, .996, .108],
        [.346, .851, .979, .073],
        [.374, .887, .950, .043]
      ]),
      col, .18, .29
    );

    add(
      loft([
        [.071, .938, .963, .052],
        [.148, .963, .988, .068],
        [.221, .977, 1.000, .070],
        [.291, .980, 1.001, .054],
        [.342, .960, .983, .036]
      ]),
      '#252a30', .2, .46
    );

    // Exposed filler cap, fasteners and vent hose.
    rod(
      v(0, .990, .241),
      v(0, 1.008, .241),
      .041, BLACK, .45, .38, .040, 16
    );

    rod(
      v(0, 1.007, .241),
      v(0, 1.013, .241),
      .033, GRAPHITE, .7, .3, .033, 16
    );

    for (let i = 0; i < 8; i++) {
      const a = TAU * i / 8;

      add(
        box(
          .009, .008, .012,
          .035 * Math.sin(a),
          1.009,
          .241 + .035 * Math.cos(a),
          0, a
        ),
        INK, .55, .36
      );
    }

    rod(
      v(0, 1.011, .241),
      v(0, 1.028, .241),
      .006, STEEL, .8, .3, .005, 8
    );

    pipe([
      v(0, 1.026, .241),
      v(-.003, 1.046, .253),
      v(-.008, 1.049, .293),
      v(-.010, 1.031, .336),
      v(-.008, 1.010, .358)
    ], .0038, BLACK, .08, .64, 12, 5);

    // Broad radiator shrouds taper into sharp forward points.
    for (const s of SIDES) {
      const shroud = sidePanel([
        [-.004, .818],
        [.065, .901],
        [.199, .955],
        [.309, .948],
        [.403, .883],
        [.367, .803],
        [.305, .664],
        [.239, .633],
        [.249, .754],
        [.112, .783]
      ], s * .126, .019, .004);

      const sp = shroud.getAttribute('position');

      for (let i = 0; i < sp.count; i++) {
        const z = sp.getZ(i);
        const y = sp.getY(i);
        const flare = .023 * Math.sin(
          PI * THREE.MathUtils.clamp(z / .405, 0, 1)
        );

        sp.setX(
          i,
          sp.getX(i) + s * (flare - .068 * Math.max(0, .82 - y))
        );
      }

      shroud.computeVertexNormals();
      add(shroud, col, .15, .29);

      add(
        sidePanel([
          [.067, .835],
          [.186, .906],
          [.318, .902],
          [.354, .880],
          [.216, .865],
          [.126, .811]
        ], s * .161, .003, .001),
        WHITE, .1, .34
      );

      add(
        sidePanel([
          [.135, .803],
          [.253, .850],
          [.339, .856],
          [.270, .811],
          [.220, .790]
        ], s * .160, .003, .001),
        INK, .18, .4
      );

      add(
        axle(s * .151, s * .164, .886, .205, .006, 6),
        ALLOY, .88, .25
      );
    }

    // Seat base and continuous grippy saddle.
    add(
      loft([
        [-.678, .834, .863, .052],
        [-.590, .814, .864, .080],
        [-.350, .801, .849, .098],
        [-.105, .808, .870, .100],
        [.045, .848, .894, .088],
        [.135, .889, .922, .060]
      ]),
      '#252a30', .18, .52
    );

    add(
      loft([
        [-.663, .850, .899, .057, 0, .70],
        [-.590, .837, .904, .082, 0, .65],
        [-.465, .832, .899, .094, 0, .60],
        [-.350, .830, .900, .096, 0, .55],
        [-.195, .838, .910, .096, 0, .55],
        [-.065, .854, .922, .090, 0, .60],
        [.050, .884, .940, .078, 0, .70],
        [.127, .915, .953, .055, 0, .80],
        [.156, .933, .950, .035, 0, .90]
      ]),
      '#16181c', .015, .83
    );

    // Subtle transverse traction ribs.
    for (let i = 0; i < 9; i++) {
      const z = -.550 + i * .052;
      const y = z < -.350
        ? .900 + (-.350 - z) * .015
        : .900 + (z + .350) * .067;

      const w = .079 + .006 * Math.cos((z + .32) * 7);

      pipe([
        v(-w, y - .008, z),
        v(-w * .55, y - .0015, z),
        v(0, y + .0015, z),
        v(w * .55, y - .0015, z),
        v(w, y - .008, z)
      ], .0023, '#303338', .02, .86, 6, 4);
    }

    // Upturned rear mudguard with a narrow tip and dark underside.
    add(
      loft([
        [-.978, .910, .928, .032],
        [-.947, .902, .936, .063],
        [-.835, .867, .917, .092],
        [-.704, .835, .891, .105],
        [-.574, .807, .873, .112],
        [-.437, .795, .851, .106],
        [-.352, .797, .839, .093]
      ]),
      col, .14, .31
    );

    add(
      loft([
        [-.951, .897, .912, .042],
        [-.838, .853, .878, .076],
        [-.700, .817, .850, .085],
        [-.569, .797, .828, .090]
      ]),
      INK, .15, .5
    );

    add(
      loft([
        [-.953, .922, .935, .031],
        [-.860, .910, .926, .045],
        [-.741, .882, .903, .053],
        [-.659, .862, .882, .057]
      ]),
      WHITE, .12, .34
    );

    // White side number boards over the airbox and rear subframe.
    for (const s of SIDES) {
      add(
        sidePanel([
          [-.658, .835],
          [-.553, .853],
          [-.307, .848],
          [-.138, .816],
          [-.165, .754],
          [-.296, .670],
          [-.435, .693],
          [-.561, .748]
        ], s * .110, .017, .005),
        WHITE, .12, .34
      );

      add(
        sidePanel([
          [-.613, .830],
          [-.449, .834],
          [-.269, .825],
          [-.170, .806],
          [-.228, .786],
          [-.443, .802]
        ], s * .124, .003, .001),
        col, .16, .31
      );

      add(
        sidePanel([
          [-.494, .738],
          [-.326, .699],
          [-.201, .767],
          [-.318, .733]
        ], s * .124, .003, .001),
        '#292e33', .15, .4
      );

      for (const [z, y] of [[-.541, .811], [-.244, .788]]) {
        add(
          axle(s * .119, s * .128, y, z, .005, 6),
          STEEL, .85, .3
        );
      }
    }

    // Chain, front drive sprocket and upper chain slider.
    const chainX = .073;
    const driveY = .432;
    const driveZ = -.069;

    add(
      axle(.059, .081, driveY, driveZ, .042, 16),
      '#897751', .78, .34
    );

    add(
      axle(.080, .086, driveY, driveZ, .020, 8),
      STEEL, .8, .29
    );

    const chainRuns = [
      [v(chainX, .429, -.640), v(chainX, .475, driveZ)],
      [v(chainX, .231, -.640), v(chainX, .389, driveZ)]
    ];

    for (const [a, b] of chainRuns) {
      rod(a, b, .0054, '#514b40', .77, .45, .0054, 6);

      for (let i = 0; i < 22; i++) {
        const p = between(a, b, (i + .5) / 22);

        add(
          axle(chainX - .005, chainX + .005, p.y, p.z, .0035, 5),
          '#ad9868', .78, .36
        );
      }
    }

    const wrap = [];

    for (let i = 0; i <= 14; i++) {
      const a = PI * i / 14;

      wrap.push(v(
        chainX,
        BX.y + .099 * Math.cos(a),
        BX.z - .099 * Math.sin(a)
      ));
    }

    pipe(wrap, .0054, '#76674a', .76, .4, 14, 5);

    add(
      sidePanel([
        [-.535, .447],
        [-.214, .477],
        [-.142, .483],
        [-.175, .461],
        [-.498, .432]
      ], .087, .022, .002),
      BLACK, .1, .67
    );

    // Rear brake caliper and hydraulic line.
    add(
      sidePanel([
        [-.613, .398],
        [-.559, .397],
        [-.528, .366],
        [-.550, .337],
        [-.597, .355]
      ], -.068, .032, .003),
      GRAPHITE, .75, .34
    );

    pipe([
      v(-.080, .392, -.565),
      v(-.109, .415, -.462),
      v(-.113, .449, -.280),
      v(-.111, .475, -.117)
    ], .0036, BLACK, .1, .6, 12, 5);

    // Hot header curling forward and down, then back along the right.
    pipe([
      v(-.038, .656, .236),
      v(-.077, .643, .293),
      v(-.118, .600, .333),
      v(-.137, .526, .329),
      v(-.144, .461, .289),
      v(-.145, .432, .192),
      v(-.143, .454, .075),
      v(-.142, .519, -.044),
      v(-.140, .600, -.163),
      v(-.139, .673, -.304),
      v(-.141, .720, -.428)
    ], .021, BRONZE, .83, .32, 32, 8);

    rod(
      v(-.046, .656, .238),
      v(-.078, .641, .292),
      .028, '#77634e', .83, .33, .026, 10
    );

    pipe([
      v(-.147, .464, .280),
      v(-.155, .452, .210),
      v(-.154, .468, .115)
    ], .0225, '#737b80', .8, .34, 8, 7);

    // Silencer with tapered end caps, bands and a recessed outlet.
    const silA = v(-.142, .697, -.364);
    const silB = v(-.150, .818, -.782);

    rod(silA, between(silA, silB, .15), .025, STEEL, .8, .31, .048, 12);

    rod(
      between(silA, silB, .15),
      between(silA, silB, .89),
      .048, '#a6afb5', .82, .29, .044, 12
    );

    rod(
      between(silA, silB, .89),
      silB,
      .044, GRAPHITE, .76, .32, .031, 12
    );

    for (const t of [.19, .72, .86]) {
      rod(
        between(silA, silB, t),
        between(silA, silB, t + .028),
        .049, '#555e65', .84, .29, .049, 12
      );
    }

    rod(
      silB,
      between(silA, silB, 1.055),
      .022, STEEL, .84, .29, .019, 12
    );

    rod(
      between(silA, silB, 1.055),
      between(silA, silB, 1.058),
      .014, '#090a0b', .05, .9, .014, 12
    );

    rod(
      v(-.100, .819, -.504),
      v(-.148, .773, -.608),
      .010, GRAPHITE, .75, .34, .010, 8
    );

    // Serrated foot pegs centred at the rider's existing foot positions.
    for (const s of SIDES) {
      rod(
        v(s * .092, .396, -.108),
        v(s * .166, .357, -.120),
        .014, GRAPHITE, .78, .34, .012, 8
      );

      add(
        axle(s * .144, s * .171, .359, -.120, .015, 10),
        STEEL, .8, .31
      );

      for (const dz of [-.027, .027]) {
        add(
          box(.094, .014, .009, s * .200, .356, -.120 + dz),
          '#818b91', .82, .34
        );

        for (let i = 0; i < 5; i++) {
          add(
            box(
              .009, .007, .009,
              s * (.162 + i * .019),
              .366,
              -.120 + dz
            ),
            ALLOY, .8, .34
          );
        }
      }

      for (const dx of [-.043, 0, .043]) {
        add(
          box(.009, .013, .055, s * (.200 + dx), .356, -.120),
          STEEL, .8, .35
        );
      }
    }

    // Rear brake pedal and left shift lever.
    pipe([
      v(-.126, .404, -.122),
      v(-.150, .361, -.080),
      v(-.154, .345, .042),
      v(-.176, .353, .090)
    ], .007, STEEL, .8, .32, 10, 6);

    add(box(.050, .012, .027, -.177, .355, .090), ALLOY, .8, .35);

    pipe([
      v(.126, .418, -.025),
      v(.150, .381, .009),
      v(.154, .360, .070),
      v(.181, .362, .080)
    ], .006, STEEL, .8, .32, 9, 6);

    add(axle(.162, .205, .362, .080, .010, 10), RUBBER, .03, .78);

    return finish();
  }

  function bars(mine = false) {
    const { add, rod, pipe, finish } = assembly();
    const forkEnd = AX.clone().sub(STEER);
    const forkStart = v(0, .002, .021);
    const forkAxis = forkEnd.clone().sub(forkStart).normalize();
    const forkSpacing = .087;

    const forkPoint = (s, t) => {
      const p = between(forkStart, forkEnd, t);
      p.x = s * forkSpacing;
      return p;
    };

    // Upper and lower triple clamps.
    for (const [t, thickness] of [[.047, .027], [.227, .036]]) {
      const c = between(forkStart, forkEnd, t);
      const angle = -Math.atan2(forkAxis.z, -forkAxis.y);

      add(
        box(.205, thickness, .061, 0, c.y, c.z, angle),
        '#30363d', .78, .28
      );

      for (const s of SIDES) {
        const a = forkPoint(s, t - .021);
        const b = forkPoint(s, t + .021);

        rod(a, b, .035, GRAPHITE, .8, .28, .035, 12);

        if (mine) {
          for (const offset of [-.011, .011]) {
            const p = forkPoint(s, t + offset);

            add(
              axle(
                s * .111,
                s * .125,
                p.y,
                p.z + .002,
                .0058,
                6
              ),
              CHROME, .92, .23
            );
          }
        }
      }
    }

    rod(
      v(0, -.179, .097),
      v(0, .021, -.008),
      .023, INK, .75, .29, .022, 12
    );

    rod(
      v(0, .013, -.005),
      v(0, .028, -.011),
      .023, STEEL, .85, .25, .022, 8
    );

    rod(
      v(0, .027, -.011),
      v(0, .033, -.014),
      .013, CHROME, .9, .24, .013, 6
    );

    // Inverted suspension. Gold upper bodies, chrome sliders and guards.
    for (const s of SIDES) {
      rod(
        forkPoint(s, -.008),
        forkPoint(s, .579),
        .0275, GOLD, .83, .24, .0265, 14
      );

      rod(
        forkPoint(s, .565),
        forkPoint(s, .954),
        .019, '#cbd4da', .94, .17, .019, 12
      );

      for (const [a, b, r] of [
        [-.014, .008, .029],
        [.290, .322, .0285],
        [.526, .561, .029],
        [.560, .590, .030]
      ]) {
        rod(
          forkPoint(s, a),
          forkPoint(s, b),
          r, a === -.014 ? STEEL : INK, .72, .31, r, 12
        );
      }

      rod(
        forkPoint(s, .917),
        forkPoint(s, 1.014),
        .024, '#424950', .8, .31, .029, 12
      );

      const x = s * forkSpacing;

      add(
        axle(
          x - .022,
          x + .022,
          forkEnd.y,
          forkEnd.z,
          .027,
          12
        ),
        GRAPHITE, .8, .3
      );

      add(
        axle(
          s * .101,
          s * .117,
          forkEnd.y,
          forkEnd.z,
          .014,
          8
        ),
        ALLOY, .9, .24
      );

      // Tapered fork protector with clearance from the tyre.
      const a = forkPoint(s, .610);
      const b = forkPoint(s, .965);

      add(
        sidePanel([
          [a.z + .003, a.y + .006],
          [a.z + .032, a.y + .002],
          [b.z + .039, b.y + .029],
          [b.z + .023, b.y - .012],
          [b.z - .011, b.y - .004],
          [a.z + .006, a.y - .046]
        ], x, .039, .003),
        WHITE, .13, .33
      );

      add(
        sidePanel([
          [a.z + .020, a.y - .021],
          [a.z + .031, a.y - .024],
          [b.z + .030, b.y + .059],
          [b.z + .011, b.y + .086]
        ], x + s * .023, .002, .0008),
        '#272c32', .22, .4
      );

      if (mine) {
        const cap = forkPoint(s, -.015);

        rod(
          forkPoint(s, -.026),
          cap,
          .018, '#747f88', .88, .23, .018, 8
        );

        rod(
          forkPoint(s, -.030),
          forkPoint(s, -.025),
          .008, s < 0 ? '#be4232' : '#347997',
          .75, .27, .008, 6
        );
      }
    }

    add(
      axle(-.099, .099, forkEnd.y, forkEnd.z, .012, 12),
      STEEL, .87, .27
    );

    // Front caliper and hose on the right fork.
    add(
      sidePanel([
        [forkEnd.z - .104, forkEnd.y + .040],
        [forkEnd.z - .090, forkEnd.y + .095],
        [forkEnd.z - .049, forkEnd.y + .117],
        [forkEnd.z - .024, forkEnd.y + .074],
        [forkEnd.z - .048, forkEnd.y + .028]
      ], -.063, .034, .004),
      '#3b434a', .76, .34
    );

    pipe([
      v(-.075, forkEnd.y + .081, forkEnd.z - .070),
      v(-.112, -.545, .298),
      v(-.116, -.386, .223),
      v(-.121, -.205, .146),
      v(-.114, -.054, .098),
      v(-.142, .047, .103),
      v(-.182, .083, .062)
    ], .004, BLACK, .1, .62, mine ? 26 : 16, 5);

    // High-mounted, ridged front mudguard.
    add(
      loft([
        [.068, -.244, -.221, .045],
        [.105, -.217, -.184, .060],
        [.171, -.192, -.152, .067],
        [.260, -.183, -.141, .073],
        [.361, -.181, -.139, .082],
        [.458, -.195, -.154, .084],
        [.552, -.220, -.185, .073],
        [.628, -.247, -.220, .054],
        [.659, -.253, -.237, .028]
      ]),
      WHITE, .15, .3
    );

    add(
      loft([
        [.154, -.171, -.151, .024],
        [.271, -.158, -.133, .031],
        [.360, -.155, -.131, .037],
        [.460, -.171, -.148, .033],
        [.568, -.205, -.186, .024],
        [.631, -.236, -.222, .012]
      ]),
      '#fafbf5', .13, .29
    );

    add(
      loft([
        [.093, -.232, -.214, .043],
        [.188, -.207, -.187, .055],
        [.338, -.196, -.179, .064],
        [.483, -.214, -.193, .063],
        [.609, -.249, -.230, .039]
      ]),
      '#343a40', .16, .5
    );

    for (const s of SIDES) {
      rod(
        v(s * .043, -.140, .115),
        v(s * .043, -.181, .169),
        .009, GRAPHITE, .72, .32, .008, 8
      );
    }

    // Front number plate and inset compact headlight.
    const plate = [
      [-.108, .090],
      [-.082, .112],
      [.082, .112],
      [.108, .090],
      [.099, -.028],
      [.065, -.097],
      [0, -.111],
      [-.065, -.097],
      [-.099, -.028]
    ];

    add(
      frontPanel(plate, 0, -.040, .158, .022, .006, -.25),
      WHITE, .13, .33
    );

    add(
      frontPanel([
        [-.091, .028],
        [-.075, .047],
        [.075, .047],
        [.091, .028],
        [.084, -.015],
        [.061, -.024],
        [-.061, -.024],
        [-.084, -.015]
      ], 0, -.012, .177, .009, .003, -.25),
      INK, .35, .34
    );

    add(
      frontPanel([
        [-.068, .016],
        [.068, .016],
        [.060, -.014],
        [.035, -.023],
        [-.035, -.023],
        [-.060, -.014]
      ], 0, -.012, .185, .008, .002, -.25),
      '#bbcdd2', .43, .18
    );

    add(
      frontPanel([
        [-.057, .008],
        [.057, .008],
        [.048, -.006],
        [-.048, -.006]
      ], 0, -.008, .191, .003, .001, -.25),
      '#e9f6f5', .22, .16
    );

    add(
      frontPanel([
        [-.071, .008],
        [.071, .008],
        [.052, -.005],
        [-.052, -.005]
      ], 0, -.095, .193, .003, .001, -.25),
      '#2c333a', .23, .4
    );

    for (const s of SIDES) {
      rod(
        v(s * .075, -.035, .094),
        v(s * .077, -.030, .153),
        .009, INK, .65, .36, .008, 8
      );

      rod(
        v(s * .075, -.062, .174),
        v(s * .075, -.062, .187),
        .005, STEEL, .86, .26, .005, 6
      );
    }

    // Handlebar risers with split top clamps.
    for (const s of SIDES) {
      const x = s * .045;

      rod(
        v(x, -.019, .025),
        v(x, .054, .044),
        .015, GRAPHITE, .78, .29, .014, 10
      );

      add(
        box(.033, .030, .048, x, .055, .044, -.07),
        '#3c444c', .8, .3
      );

      add(
        box(.034, .010, .047, x, .073, .044, -.07),
        '#69747e', .82, .27
      );

      for (const dz of [-.014, .014]) {
        rod(
          v(x, .074, .044 + dz),
          v(x, .083, .044 + dz),
          .0055, CHROME, .92, .22, .0055, 6
        );

        if (mine) {
          rod(
            v(x, .083, .044 + dz),
            v(x, .084, .044 + dz),
            .0027, INK, .58, .42, .0027, 6
          );
        }
      }
    }

    pipe([
      v(-.235, .0885, .023),
      v(-.190, .087, .034),
      v(-.145, .080, .044),
      v(-.097, .056, .045),
      v(0, .055, .045),
      v(.097, .056, .045),
      v(.145, .080, .044),
      v(.190, .087, .034),
      v(.235, .0885, .023)
    ], .0125, '#a7b2ba', .88, .26, mine ? 34 : 20, mine ? 10 : 8);

    rod(
      v(-.091, .055, .045),
      v(.091, .055, .045),
      .0155, STEEL, .85, .28, .0155, 12
    );

    // Crossbar and protective foam pad.
    rod(
      v(-.161, .080, .044),
      v(.161, .080, .044),
      .0065, ALLOY, .85, .27, .0065, 8
    );

    rod(
      v(-.109, .094, .045),
      v(.109, .094, .045),
      .027, '#171b20', .06, .75, .027, mine ? 16 : 12
    );

    for (const s of SIDES) {
      rod(
        v(s * .097, .094, .045),
        v(s * .107, .094, .045),
        .028, '#434b54', .18, .48, .028, 12
      );
    }

    if (mine) {
      add(
        box(.145, .004, .026, 0, .120, .045),
        '#292e35', .12, .61
      );

      for (const s of SIDES) {
        add(
          box(.006, .0045, .026, s * .077, .120, .045),
          '#929da5', .48, .37
        );
      }
    }

    // Grip endpoints exactly match the existing rider hand pose.
    for (const s of SIDES) {
      const A = v(s * .235, .0885, .023);
      const B = v(s * .349, .090, -.0055);
      const gripAt = t => between(A, B, t);

      rod(A, B, .0165, '#121417', .02, .88, .0165, mine ? 16 : 12);

      const ribs = mine ? 13 : 6;

      for (let i = 1; i <= ribs; i++) {
        const t = i / (ribs + 1);

        rod(
          gripAt(t - .009),
          gripAt(t + .009),
          .0177, '#282b2f', .015, .9, .0177, mine ? 10 : 8
        );
      }

      rod(
        gripAt(0),
        gripAt(.052),
        .022, RUBBER, .03, .78, .021, 12
      );

      rod(
        gripAt(.944),
        gripAt(1),
        .019, GRAPHITE, .62, .36, .019, 12
      );

      rod(
        gripAt(.985),
        gripAt(1),
        .012, STEEL, .83, .28, .012, 8
      );

      const housingA = gripAt(-.25);
      const housingB = gripAt(-.015);

      rod(
        housingA, housingB,
        s < 0 ? .023 : .021,
        INK, .46, .38,
        s < 0 ? .023 : .021, 12
      );

      const pivot = v(s * .194, .087, .062);

      add(
        box(
          .041, .028, .043,
          s * .196, .087, .047,
          0, s * .18
        ),
        GRAPHITE, .69, .34
      );

      rod(
        v(pivot.x, .071, pivot.z),
        v(pivot.x, .106, pivot.z),
        .007, ALLOY, .87, .25, .007, 8
      );

      // Lever arcs forward of the hands.
      pipe([
        pivot,
        v(s * .220, .084, .087),
        v(s * .262, .081, .087),
        v(s * .308, .080, .069),
        v(s * .333, .081, .057)
      ], .0058, '#c5cdd2', .9, .25, mine ? 14 : 9, 6);

      add(
        sph(.008, s * .333, .081, .057, 1, 1, 1, 8),
        ALLOY, .88, .25
      );

      // Master cylinders, control switches and cable loops.
      add(
        box(
          s < 0 ? .049 : .039,
          .023, .033,
          s * .173, .093, .062,
          0, s * .13
        ),
        '#242a30', .65, .34
      );

      add(
        box(
          s < 0 ? .051 : .041,
          .005, .034,
          s * .173, .107, .062,
          0, s * .13
        ),
        '#4d5861', .78, .31
      );

      const cableStart = v(s * .168, .085, .079);

      pipe([
        cableStart,
        v(s * .138, .115, .107),
        v(s * .081, .125, .134),
        v(s * .020, .094, .150),
        v(-s * .024, .018, .133),
        v(-s * .031, -.106, .091)
      ], .0035, '#101215', .08, .61, mine ? 22 : 13, 5);

      if (mine) {
        for (const dx of [-.013, .013]) {
          rod(
            v(s * .173 + dx, .108, .062),
            v(s * .173 + dx, .112, .062),
            .0033, CHROME, .9, .24, .0033, 6
          );
        }

        add(
          box(
            .016, .011, .016,
            s * .216, .109, .031,
            -.15, s * .20
          ),
          s < 0 ? '#d74d35' : '#388b76', .30, .33
        );

        add(
          box(
            .015, .009, .013,
            s * .217, .098, .012,
            .18, s * .20
          ),
          '#707a83', .45, .36
        );

        pipe([
          v(s * .209, .087, .017),
          v(s * .170, .066, -.002),
          v(s * .095, .052, .012),
          v(s * .026, .010, .018),
          v(s * .018, -.080, .042)
        ], .0027, BLACK, .1, .64, 15, 5);

        rod(
          v(s * .157, .085, .078),
          v(s * .142, .095, .093),
          .006, STEEL, .8, .29, .005, 8
        );
      }
    }

    if (mine) {
      // Twin throttle cables on the rider's right.
      for (const dz of [0, .009]) {
        pipe([
          v(-.219, .080, .038 + dz),
          v(-.202, .056, .074 + dz),
          v(-.155, .047, .104 + dz),
          v(-.088, .022, .111 + dz),
          v(-.052, -.045, .077 + dz),
          v(-.041, -.145, .062 + dz)
        ], .0029, '#15171a', .08, .61, 18, 5);
      }
    }

    return finish();
  }

  function gun() {
    const { add, rod, pipe, finish } = assembly();

    const BODY = '#343b43';
    const SLIDE = '#505963';
    const DARK = '#181c21';
    const EDGE = '#87939c';

    // Palm-centred grip, with the heel swept slightly rearward.
    add(
      sidePanel([
        [-.068, -.095],
        [-.025, -.103],
        [.008, -.091],
        [.039, .042],
        [.020, .065],
        [-.038, .059],
        [-.043, .013]
      ], 0, .048, .004),
      DARK, .22, .59
    );

    for (const s of SIDES) {
      add(
        sidePanel([
          [-.059, -.083],
          [-.027, -.090],
          [-.002, -.077],
          [.021, .022],
          [-.021, .033],
          [-.036, -.008]
        ], s * .026, .004, .0015),
        '#2c3238', .08, .72
      );

      for (let i = 0; i < 7; i++) {
        const y = -.071 + i * .013;
        const z = -.026 + y * .25;

        add(
          box(.003, .0035, .035, s * .029, y, z, -.18),
          '#161a1d', .05, .8
        );
      }

      add(
        axle(s * .028, s * .032, -.066, -.042, .004, 6),
        EDGE, .78, .29
      );
    }

    add(
      loft([
        [-.077, -.106, -.090, .022],
        [-.050, -.110, -.091, .030],
        [-.006, -.108, -.091, .030],
        [.005, -.101, -.088, .022]
      ]),
      '#424951', .58, .37
    );

    // Lower receiver and sculpted upper housing.
    add(
      sidePanel([
        [-.089, .047],
        [-.082, .077],
        [-.059, .097],
        [.174, .097],
        [.195, .079],
        [.183, .043],
        [.145, .032],
        [.091, .034],
        [.074, .045],
        [.025, .045],
        [-.001, .033],
        [-.059, .034]
      ], 0, .052, .004),
      BODY, .62, .35
    );

    add(
      loft([
        [-.094, .065, .104, .020],
        [-.080, .059, .120, .028],
        [-.049, .058, .128, .033],
        [.080, .058, .128, .033],
        [.149, .061, .124, .032],
        [.184, .068, .113, .028],
        [.197, .073, .105, .024]
      ]),
      SLIDE, .73, .3
    );

    // Rear slide insert and sight notch.
    add(
      frontPanel([
        [-.023, -.019],
        [.023, -.019],
        [.023, .012],
        [.014, .020],
        [-.014, .020],
        [-.023, .012]
      ], 0, .088, -.095, .006, .0015),
      DARK, .66, .36
    );

    add(box(.014, .005, .004, 0, .093, -.099), ORANGE, .22, .28);

    for (const s of SIDES) {
      add(
        sidePanel([
          [-.074, .076],
          [-.046, .111],
          [.062, .111],
          [.084, .099],
          [.062, .083],
          [-.008, .077]
        ], s * .033, .003, .001),
        '#282f36', .65, .34
      );

      for (let i = 0; i < 5; i++) {
        add(
          box(
            .0035, .026, .004,
            s * .035,
            .093,
            -.057 + i * .009,
            -.28
          ),
          '#68747d', .74, .31
        );
      }

      add(
        sidePanel([
          [.079, .085],
          [.090, .105],
          [.156, .105],
          [.169, .090],
          [.153, .085]
        ], s * .033, .003, .001),
        DARK, .56, .35
      );

      add(
        box(.003, .004, .044, s * .035, .095, .124),
        ORANGE, .2, .25
      );

      add(
        axle(s * .028, s * .036, .056, -.014, .007, 8),
        EDGE, .8, .26
      );

      add(
        axle(s * .028, s * .035, .056, .147, .005, 6),
        STEEL, .8, .29
      );
    }

    // Open trigger guard and compact trigger.
    pipe([
      v(0, .044, .019),
      v(0, .018, .022),
      v(0, .001, .034),
      v(0, -.003, .061),
      v(0, .004, .079),
      v(0, .039, .087)
    ], .006, BODY, .67, .35, 14, 7);

    pipe([
      v(0, .043, .048),
      v(0, .030, .044),
      v(0, .017, .047),
      v(0, .011, .055)
    ], .004, EDGE, .75, .29, 8, 6);

    // Forward magazine well and angular box magazine.
    add(
      sidePanel([
        [.082, .046],
        [.151, .046],
        [.159, .022],
        [.148, .005],
        [.093, .008],
        [.085, .020]
      ], 0, .051, .003),
      '#272e35', .53, .39
    );

    add(
      sidePanel([
        [.095, .021],
        [.145, .021],
        [.150, -.041],
        [.162, -.106],
        [.115, -.116],
        [.101, -.055]
      ], 0, .040, .003),
      '#414951', .62, .39
    );

    for (const s of SIDES) {
      add(
        sidePanel([
          [.105, .004],
          [.136, .004],
          [.140, -.042],
          [.151, -.096],
          [.122, -.102],
          [.111, -.051]
        ], s * .022, .003, .001),
        '#242b31', .45, .48
      );

      for (let i = 0; i < 3; i++) {
        add(
          box(
            .003, .065, .0035,
            s * .024,
            -.052,
            .119 + i * .009,
            -.15
          ),
          '#535d66', .58, .4
        );
      }
    }

    add(
      box(.051, .013, .057, 0, -.113, .139, -.16),
      DARK, .42, .45
    );

    // Barrel, vented handguard and muzzle collar.
    rod(
      v(0, .088, .164),
      v(0, .088, .341),
      .013, '#252b31', .78, .31, .013, 16
    );

    rod(
      v(0, .088, .175),
      v(0, .088, .205),
      .027, GRAPHITE, .72, .32, .025, 12
    );

    rod(
      v(0, .088, .205),
      v(0, .088, .306),
      .019, '#171b20', .68, .36, .019, 12
    );

    // Longitudinal rails and spaced ribs leave actual open vents.
    for (let i = 0; i < 6; i++) {
      const a = TAU * i / 6;
      const x = .023 * Math.cos(a);
      const y = .088 + .023 * Math.sin(a);

      add(
        box(.007, .009, .108, x, y, .254, 0, 0, a),
        '#515c65', .76, .31
      );
    }

    for (const z of [.203, .231, .260, .289, .306]) {
      rod(
        v(0, .088, z - .0035),
        v(0, .088, z + .0035),
        .027, BODY, .72, .32, .027, 12
      );
    }

    for (const s of SIDES) {
      for (let i = 0; i < 3; i++) {
        add(
          box(
            .003, .0035, .014,
            s * .019,
            .088,
            .217 + i * .029
          ),
          ORANGE, .23, .26
        );
      }
    }

    rod(
      v(0, .088, .310),
      v(0, .088, .327),
      .020, EDGE, .8, .27, .020, 12
    );

    rod(
      v(0, .088, .327),
      v(0, .088, .345),
      .022, '#30363c', .8, .28, .020, 16
    );

    rod(
      v(0, .088, .345),
      MUZZLE,
      .0125, '#080a0c', .08, .95, .0125, 16
    );

    // Accessory rail.
    add(box(.034, .009, .230, 0, .130, .053), DARK, .72, .32);

    for (let i = 0; i < 14; i++) {
      add(
        box(.039, .006, .008, 0, .137, -.052 + i * .016),
        '#606b75', .76, .3
      );
    }

    add(box(.031, .007, .083, 0, .051, .174), DARK, .68, .36);

    for (let i = 0; i < 5; i++) {
      add(
        box(.035, .005, .008, 0, .045, .145 + i * .014),
        STEEL, .74, .32
      );
    }

    // Open reflex sight hood. The aperture stays clear with opaque paint.
    add(
      loft([
        [-.046, .138, .147, .018],
        [-.038, .137, .152, .024],
        [.019, .137, .152, .024],
        [.029, .138, .147, .018]
      ]),
      DARK, .62, .35
    );

    for (const s of SIDES) {
      rod(
        v(s * .021, .147, -.016),
        v(s * .018, .180, -.009),
        .0045, BODY, .74, .3, .0045, 8
      );

      rod(
        v(s * .018, .180, -.009),
        v(s * .012, .186, -.008),
        .0045, BODY, .74, .3, .0045, 8
      );

      add(
        axle(s * .021, s * .027, .148, .003, .006, 8),
        '#68747e', .78, .28
      );
    }

    rod(
      v(-.013, .186, -.008),
      v(.013, .186, -.008),
      .0045, BODY, .75, .29, .0045, 8
    );

    add(
      box(.022, .006, .015, 0, .153, -.026),
      '#20262b', .55, .37
    );

    add(
      sph(.0027, 0, .158, -.029, 1, 1, .75, 8),
      '#ff401d', .12, .2
    );

    // Low front backup sight.
    add(
      sidePanel([
        [.153, .138],
        [.172, .138],
        [.168, .154],
        [.160, .158]
      ], 0, .010, .001),
      DARK, .66, .34
    );

    add(
      box(.005, .008, .003, 0, .151, .157),
      ORANGE, .15, .24
    );

    return finish();
  }

  return {
    WR,
    AX: AX.clone(),
    BX: BX.clone(),
    STEER: STEER.clone(),
    MUZZLE: MUZZLE.clone(),
    wheelF: () => wheel(false),
    wheelR: () => wheel(true),
    frame,
    bars,
    gun
  };
}
