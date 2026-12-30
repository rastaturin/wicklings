import { TAU, hash } from '../util/math.js';
import { ellipse, line, lump, poly, roundRect } from './canvas.js';

/**
 * Draws the picture of a good, about 24 across, around (x, y)
 * @param {CanvasRenderingContext2D} g
 * @param {string} good or 'coin'
 * @param {number} x
 * @param {number} y
 * @param {number} [scale]
 */
export function drawGood(g, good, x, y, scale = 1) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  ICONS[good](g);
  g.restore();
}

/** One picture for each good, around (0, 0) */
const ICONS = {
  nails(g) {
    for (const [x, a] of [
      [-6, -0.3],
      [0, 0.05],
      [6, 0.35],
    ]) {
      // prettier-ignore
      line(g, x, -7, x + a * 12, 9, 2.4, '#7d858f');
      line(g, x - 3.4, -7.5, x + 3.4, -7.5, 2.8, '#c9d0d8');
    }
  },
  tile(g) {
    for (const [x, y] of [
      [-6, -6],
      [4, -6],
      [-1, 1],
    ]) {
      // prettier-ignore
      roundRect(g, x - 5, y - 3, 10, 11, 4, '#8f3324');
      roundRect(g, x - 5, y - 4, 10, 10, 4, '#d2614a');
    }
  },
  pipe(g) {
    line(g, -8, 6, 7, -4, 9, '#a3583a');
    line(g, -8, 5, 7, -5, 6, '#d98a62');
    ellipse(g, 7, -4.5, 4, 5, '#e8a47e');
    ellipse(g, 7, -4.5, 2.4, 3.2, '#4a2618');
  },
  furniture(g) {
    line(g, -7, -9, -7, 9, 2.4, '#7c5d3e');
    line(g, 6, 0, 6, 9, 2.4, '#7c5d3e');
    line(g, -7, 1, 7, 1, 3.4, '#c9a878');
    line(g, -7, -8, -7, 0, 3.6, '#c9a878');
    line(g, -2, 2, -2, 8, 1.8, '#5a4532');
  },
  gear(g) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      line(g, Math.cos(a) * 6, Math.sin(a) * 6, Math.cos(a) * 10.5, Math.sin(a) * 10.5, 4, '#a87f34');
    }
    ellipse(g, 0, 0, 8, 8, '#d9b45c');
    ellipse(g, -1, -1, 5.6, 5.6, '#ecd08a');
    ellipse(g, 0, 0, 3, 3, '#4a3a20');
  },
  beam(g) {
    poly(g, [[-11, 3], [9, -7], [11, -5], [-9, 5]], '#8d95a1'); // prettier-ignore
    poly(g, [[-9, 5], [11, -5], [11, -2], [-9, 8]], '#4c525c'); // prettier-ignore
    poly(g, [[-11, 8], [9, -2], [11, 0], [-9, 10]], '#6f7782'); // prettier-ignore
  },
  clear(g) {
    poly(g, [[-7, -9], [8, -7], [7, 9], [-8, 7]], '#c9f1f6'); // prettier-ignore
    poly(g, [[-4, -8], [1, -8], [-5, 7], [-8, 6]], '#ffffff'); // prettier-ignore
  },
  copperore(g) {
    lump(g, ['#4f9a83', '#7cc4ab', '#96d6be', '#4f9a83', '#38745f', '#2b5a4a', '#c8743f']);
  },
  copper(g) {
    roundRect(g, -10, 0, 20, 7, 1.5, '#9c4f27');
    roundRect(g, -10, -1, 20, 4, 1.5, '#d8834f');
    roundRect(g, -7, -7, 15, 6, 1.5, '#b8602f');
    roundRect(g, -7, -8, 15, 3.6, 1.5, '#eda06d');
  },
  bell(g) {
    poly(g, [[-3, -9], [3, -9], [6, -2], [7, 4], [10, 7], [-10, 7], [-7, 4], [-6, -2]], '#c8743f'); // prettier-ignore
    poly(g, [[-2, -8], [0, -8], [-2, 5], [-6, 5], [-4, -2]], '#eda06d'); // prettier-ignore
    ellipse(g, 0, 8.5, 2.6, 2.2, '#6b3a1e');
  },
  log(g) {
    const q = g.createLinearGradient(0, -5, 0, 5);
    q.addColorStop(0, '#8d7052');
    q.addColorStop(0.5, '#5f4731');
    q.addColorStop(1, '#3a2a1d');
    roundRect(g, -11, -4.5, 21, 9, 3, q);
    for (let i = 0; i < 4; i++)
      line(g, -9 + i * 3, -3 + i * 1.8, i * 3 - 2, -3 + i * 1.8, 0.5, 'rgba(25,15,8,.6)');
    ellipse(g, 9, 0, 3, 4.5, '#c9a878');
    ellipse(g, 9, 0, 1.9, 3, '#a98556');
    ellipse(g, 9, 0, 0.8, 1.4, '#7d5c38');
  },
  plank(g) {
    for (const [dy, a, b] of /** @type {[number, string, string][]} */ ([
      [3, '#7c5d3e', '#97764f'],
      [-1, '#97764f', '#b7966b'],
      [-5, '#a5835a', '#c9aa7d'],
    ])) {
      roundRect(g, -11, dy - 1.6, 22, 3.8, 0.6, a);
      roundRect(g, -11, dy - 1.6, 22, 1.5, 0.6, b);
      line(g, -7, dy + 0.4, 5, dy + 0.4, 0.4, 'rgba(50,30,15,.6)');
    }
  },
  stone(g) {
    lump(g, ['#8f8b86', '#b9b4ac', '#c6c1b8', '#918d88', '#6a6766', '#57555a', '#727070']);
  },
  clay(g) {
    lump(g, ['#a8694a', '#c78a68', '#cd9270', '#a8694a', '#874f38', '#74422f', '#925a40']);
  },
  coal(g) {
    lump(g, ['#2c2c33', '#5a5a66', '#43434d', '#24242a', '#16161a', '#1b1b20', '#33333b']);
  },
  ore(g) {
    lump(g, ['#85807b', '#aaa49c', '#b3aca3', '#85807b', '#625f5f', '#525055', '#6d6a69']);
    for (const [a, b, r] of [
      [-3, -3, 2],
      [4, 0, 2.4],
      [-1, 4, 1.8],
    ]) {
      ellipse(g, a, b, r, r * 0.8, '#a85f35');
      ellipse(g, a - 0.5, b - 0.5, r * 0.5, r * 0.4, '#e0a070');
    }
  },
  sand(g) {
    poly(
      g,
      [
        [-11, 6],
        [-5, -1],
        [0, -6],
        [6, 0],
        [11, 6],
      ],
      '#c9ae7c',
    );
    poly(
      g,
      [
        [-11, 6],
        [-5, -1],
        [0, -6],
        [-1, 6],
      ],
      '#e3cd9e',
    );
    for (let i = 0; i < 9; i++) ellipse(g, hash(i) * 14 - 7, 1 + hash(i + 9) * 4, 0.6, 0.6, '#97794b');
  },
  iron(g) {
    poly(
      g,
      [
        [-10, 5],
        [-7, -3],
        [8, -3],
        [11, 5],
      ],
      '#8a9098',
    );
    poly(
      g,
      [
        [-7, -3],
        [-4, -6],
        [10, -6],
        [8, -3],
      ],
      '#d5dade',
    );
    poly(
      g,
      [
        [8, -3],
        [10, -6],
        [13, 2],
        [11, 5],
      ],
      '#5c626b',
    );
    line(g, -6, -1, 6, -1, 0.7, '#b9bfc6');
  },
  brick(g) {
    for (const [a, b] of [
      [-10, 1],
      [0, 1],
      [-5, -5],
    ]) {
      roundRect(g, a, b, 9.4, 5.4, 0.6, '#93503a');
      roundRect(g, a, b, 9.4, 1.6, 0.6, '#c17b5e');
      roundRect(g, a + 7, b, 2.4, 5.4, 0.6, '#743c2c');
    }
  },
  glass(g) {
    poly(
      g,
      [
        [-7, 8],
        [-7, -7],
        [6, -9],
        [6, 6],
      ],
      'rgba(168,206,206,.75)',
    );
    poly(
      g,
      [
        [-5, 5],
        [-5, -5],
        [-1, -5.6],
        [-3, 5],
      ],
      'rgba(245,255,255,.7)',
    );
    g.strokeStyle = '#6f9896';
    g.lineWidth = 1;
    g.strokeRect(-7, -8, 13, 15);
  },
  glow(g) {
    const c = [
      ['#e6fbf4', '#9fdccf', '#4f9c97', '#2f6d70'],
      ['#d2f3ea', '#86cabf', '#418883', '#285c60'],
    ];
    for (const [dx, h, w, r, k] of [
      [-4, 9, 3, -0.35, 1],
      [4.5, 8, 2.8, 0.4, 1],
      [0, 14, 3.8, 0.04, 0],
    ]) {
      g.save();
      g.translate(dx, 7);
      g.rotate(r);
      poly(
        g,
        [
          [-w, 0],
          [-w, -h * 0.7],
          [0, -h],
          [0, 0],
        ],
        c[k][1],
      );
      poly(
        g,
        [
          [0, 0],
          [0, -h],
          [w, -h * 0.7],
          [w, 0],
        ],
        c[k][2],
      );
      poly(
        g,
        [
          [-w, -h * 0.7],
          [0, -h],
          [-w * 0.2, -h * 0.62],
        ],
        c[k][0],
      );
      poly(
        g,
        [
          [w * 0.5, 0],
          [w * 0.4, -h * 0.8],
          [w, -h * 0.7],
          [w, 0],
        ],
        c[k][3],
      );
      g.restore();
    }
  },
  berry(g) {
    for (const [a, b] of [
      [-4, 2],
      [4, 2.5],
      [0, -3],
      [-6, -3],
      [6, -3],
    ]) {
      ellipse(g, a, b, 3.8, 3.8, '#5e1730');
      ellipse(g, a - 0.5, b - 0.5, 3, 3, '#8f2744');
      ellipse(g, a - 1.3, b - 1.4, 1, 0.8, '#e7a3b0');
    }
  },
  firewood(g) {
    for (const [a, b, r] of [
      [-3, 5, 0.05],
      [4, 5, -0.05],
      [0, 0, 0.1],
      [-5, 0, -0.1],
      [1, -5, 0],
    ]) {
      g.save();
      g.translate(a, b);
      g.rotate(r);
      poly(
        g,
        [
          [-7, 2],
          [-6, -2],
          [6, -2.4],
          [7, 1.6],
        ],
        '#6b4d32',
      );
      poly(
        g,
        [
          [-6, -2],
          [6, -2.4],
          [6.4, -0.8],
          [-6.4, -0.2],
        ],
        '#c39c68',
      );
      poly(
        g,
        [
          [6, -2.4],
          [8, -1],
          [7, 1.6],
        ],
        '#dcbb88',
      );
      g.restore();
    }
  },
  bloom(g) {
    lump(g, ['#5b4640', '#8a6a5a', '#957464', '#60493f', '#3d302e', '#2e2526', '#4b3a36'], 0.95);
    for (const [a, b] of [
      [-3, -2],
      [3, 1],
      [0, 4],
      [4, -4],
    ])
      ellipse(g, a, b, 1.1, 0.9, '#201818');
    ellipse(g, -4, 1, 1.5, 1, '#e2793a');
    ellipse(g, 1.6, -4, 1.1, 0.8, '#f0a35a');
  },
  steel(g) {
    for (const [dy, k] of [
      [4, 0],
      [0, 1],
      [-4, 2],
    ]) {
      poly(
        g,
        [
          [-11, dy + 2],
          [-8, dy - 2],
          [11, dy - 2],
          [8, dy + 2],
        ],
        ['#39434d', '#556270', '#8b9aa8'][k],
      );
      poly(
        g,
        [
          [-8, dy - 2],
          [11, dy - 2],
          [10.4, dy - 1.2],
          [-8.6, dy - 1.2],
        ],
        '#dde7ee',
      );
    }
  },
  grain(g) {
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.13;
      line(g, i * 0.5, 9, Math.sin(a) * 15, 9 - Math.cos(a) * 12, 0.9, '#b08a45');
      for (let k = 0; k < 4; k++) {
        const d = 11 + k * 1.9;
        ellipse(
          g,
          Math.sin(a) * d * 1.15 + (k % 2 ? 0.8 : -0.8),
          9 - Math.cos(a) * d,
          0.95,
          1.5,
          k % 2 ? '#c99d4e' : '#e5c27a',
          a,
        );
      }
    }
    roundRect(g, -3.4, 2.4, 6.8, 2, 0.8, '#7d5f30');
  },
  bread(g) {
    const q = g.createLinearGradient(0, -7, 0, 7);
    q.addColorStop(0, '#dfa765');
    q.addColorStop(0.6, '#a8692f');
    q.addColorStop(1, '#6d3f1c');
    ellipse(g, 0, 1, 11, 6.6, q);
    for (const k of [-5, 0, 5]) {
      line(g, k - 1.4, 1, k + 1.4, -4, 1.8, '#f0d3a0');
      line(g, k - 1, 1.2, k + 1.8, -3.6, 0.5, '#8a5526');
    }
  },
  hammer(g) {
    line(g, -5, 9, 3, -5, 2.6, '#6a4f36');
    line(g, -5.6, 8.6, 2.4, -5.4, 0.9, '#a5835a');
    g.save();
    g.translate(3, -5.5);
    g.rotate(0.5);
    roundRect(g, -6, -3.4, 13, 6, 1, '#4d525a');
    roundRect(g, -6, -3.4, 13, 1.8, 0.8, '#a3abb2');
    g.restore();
  },
  scythe(g) {
    line(g, -6, 10, 3, -9, 2, '#6a4f36');
    line(g, -2, 1.6, 2, 3.4, 1.6, '#8b6b4a');
    g.fillStyle = '#77818a';
    g.beginPath();
    g.moveTo(2, -9.6);
    g.quadraticCurveTo(-8, -10, -11, -1);
    g.quadraticCurveTo(-7, -7, 3, -7.4);
    g.fill();
    g.strokeStyle = '#dde4e8';
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(-10.6, -1.6);
    g.quadraticCurveTo(-7, -7, 2.8, -7.4);
    g.stroke();
  },
  coin(g) {
    for (const [a, b] of [
      [-3, 4],
      [3, 1],
      [-1, -3],
    ]) {
      ellipse(g, a, b + 1.4, 7, 4, '#7a5a1e');
      ellipse(g, a, b, 7, 4, '#d9b04e');
      ellipse(g, a, b, 5, 2.7, '#b98f35');
      ellipse(g, a - 1, b - 0.5, 3, 1.3, '#f0d48a');
    }
  },
  ladder(g) {
    for (const a of [-5, 5]) {
      line(g, a + 1, -10, a - 1, 9, 2.4, '#6a4f36');
      line(g, a + 0.4, -10, a - 1.6, 9, 0.8, '#b0906a');
    }
    for (let i = 0; i < 4; i++) line(g, -5, -7 + i * 4.6, 5, -7 + i * 4.6, 1.8, '#97764f');
  },
  barrow(g) {
    poly(
      g,
      [
        [-9, -5],
        [6, -5],
        [3, 3],
        [-5, 3],
      ],
      '#7c5d3e',
    );
    poly(
      g,
      [
        [-9, -5],
        [6, -5],
        [5.4, -3],
        [-8.2, -3],
      ],
      '#b7966b',
    );
    line(g, 3, 1, 12, -3, 1.8, '#6a4f36');
    line(g, 1, 3, 4, 8, 1.6, '#5d452f');
    g.strokeStyle = '#3d3f45';
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(-7, 5, 3.6, 0, TAU);
    g.stroke();
  },
  torch(g) {
    line(g, 0, 9, 0, -2, 2.8, '#6a4f36');
    roundRect(g, -2.4, -4, 4.8, 4, 1, '#3a2a1d');
    ellipse(g, 0, -7, 3, 4.6, '#d9732b');
    ellipse(g, 0, -6, 1.6, 2.8, '#ffdc8a');
  },
  lens(g) {
    ellipse(g, 0, 0, 10, 10, '#5c626b');
    const q = g.createRadialGradient(-3, -3, 0, 0, 0, 9);
    q.addColorStop(0, '#fffbe8');
    q.addColorStop(0.5, '#c6ddd6');
    q.addColorStop(1, '#5d8a88');
    ellipse(g, 0, 0, 8, 8, q);
    g.strokeStyle = 'rgba(60,100,100,.6)';
    g.lineWidth = 0.7;
    for (const r of [2.5, 4.5, 6.5]) {
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.stroke();
    }
  },
  mortar(g) {
    poly(
      g,
      [
        [-10, -1],
        [10, -1],
        [8, 8],
        [-8, 8],
      ],
      '#6a4f36',
    );
    poly(
      g,
      [
        [-10, -1],
        [10, -1],
        [9.6, 1],
        [-9.6, 1],
      ],
      '#a5835a',
    );
    ellipse(g, 0, -1.6, 8.6, 3.4, '#aaa49a');
    ellipse(g, -2, -2.8, 4, 1.5, '#c8c2b7');
    line(g, 3, -2, 8, -9, 1.6, '#8b6b4a');
  },
  lime(g) {
    sack(g, ['#a8a499', '#e9e5da', '#fbf8f0']);
    poly(
      g,
      [
        [1, -6],
        [4, -8],
        [5, -5],
      ],
      '#fbf8f0',
    );
  },
  flour(g) {
    sack(g, ['#cbb890', '#efe2c4', '#fffaf0']);
    line(g, 0, 5, 0, -0.5, 0.9, '#6d5a38');
    for (const k of [-1, 1]) line(g, 0, 2, k * 2.4, 0, 0.9, '#6d5a38');
  },
  axe(g) {
    hafted(g, () => {
      poly(
        g,
        [
          [-1, -3],
          [7, -6],
          [9, 0],
          [7, 5],
          [-1, 2],
        ],
        '#6a6766',
      );
      poly(
        g,
        [
          [7, -6],
          [9, 0],
          [7, 5],
          [5.5, 0],
        ],
        '#c6c1b8',
      );
    });
  },
  pick1(g) {
    hafted(g, () => pickHead(g, '#7c5d3e', '#b7966b'));
  },
  pick2(g) {
    hafted(g, () => pickHead(g, '#6a6766', '#b9b4ac'));
  },
  pick3(g) {
    hafted(g, () => pickHead(g, '#5c626b', '#dfe4e8'));
  },
};

/* ---------- parts that several share ---------- */

/** A sack with something in it, dark to light */
function sack(g, c) {
  g.fillStyle = '#8d7a58';
  g.beginPath();
  g.moveTo(-8, 8);
  g.bezierCurveTo(-11, -1, -6, -4, -6, -5);
  g.lineTo(6, -5);
  g.bezierCurveTo(6, -4, 11, -1, 8, 8);
  g.closePath();
  g.fill();
  g.fillStyle = '#c0aa80';
  g.beginPath();
  g.moveTo(-7, 7);
  g.bezierCurveTo(-9, 0, -5, -4, -5, -5);
  g.lineTo(0, -5);
  g.quadraticCurveTo(-4, 1, -2, 7);
  g.fill();
  ellipse(g, 0, -5.4, 6.2, 2.6, c[0]);
  ellipse(g, 0, -6.4, 5.2, 2.6, c[1]);
  ellipse(g, -1.4, -7.2, 2.6, 1.2, c[2]);
}

/** A wooden handle with a head on it */
function hafted(g, drawHead) {
  line(g, -6, 9, 4, -6, 2.6, '#6a4f36');
  line(g, -6.6, 8.6, 3.4, -6.4, 0.9, '#a5835a');
  g.save();
  g.translate(4, -6);
  g.rotate(0.6);
  drawHead();
  g.restore();
}

function pickHead(g, dark, light) {
  g.fillStyle = dark;
  g.beginPath();
  g.moveTo(-10, 3);
  g.quadraticCurveTo(0, -7, 10, 3);
  g.quadraticCurveTo(0, -1.5, -10, 3);
  g.fill();
  g.strokeStyle = light;
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(-9, 2);
  g.quadraticCurveTo(0, -6, 9, 2);
  g.stroke();
}
