/* ------------------------------------------------------------------
   Drawn stand-ins for hotel photos (SVG, 860 x 470). They are generic
   pictures, not the real hotels, and the site labels them that way.
   A hotel with a Foto column in the dataset shows its photos instead.
------------------------------------------------------------------- */
const SKIES = {
  lilac: { sky: ['#8f56c7', '#d4b8e8', '#fbe6ee'], far: '#a678d2', mid: '#8558b4', land: '#5f3f86', wall: '#fff1f6', shade: '#e4ceec', roof: '#6a3a5c', cloth: '#7a3fb5' },
  blue:  { sky: ['#3b3a7c', '#8f7fd0', '#e9cfe9'], far: '#7468b8', mid: '#574c98', land: '#3d3570', wall: '#e9e4f7', shade: '#bdb2e0', roof: '#4a3f86', cloth: '#3978c8' },
  dusk:  { sky: ['#6a3f9c', '#c98cc4', '#ffd9c9'], far: '#8d5ea9', mid: '#6b4389', land: '#4a3360', wall: '#fbeae6', shade: '#deb9cc', roof: '#54304f', cloth: '#a0527f' },
  rose:  { sky: ['#c79ad6', '#f1c9dc', '#fff3ee'], far: '#c7a0d4', mid: '#a47bb8', land: '#6f5588', wall: '#fffaf7', shade: '#ecd2df', roof: '#8a4a5e', cloth: '#b0578a' },
  gold:  { sky: ['#b08bd2', '#f3c6c4', '#ffe7bd'], far: '#b58bbd', mid: '#8f6799', land: '#5d4a6b', wall: '#fff6e8', shade: '#ecd0b8', roof: '#75454a', cloth: '#c07f3a' }
};
const GLOW = '#ffd98a', WATER = '#6fa6dc', LEAF = '#4f7a68', LEAF_DARK = '#365849';
let sceneCount = 0;

const box = (x, y, w, h, fill, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${more}/>`;
const shape = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d, colour, w = 3, more = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" ${more}/>`;
const oval = (x, y, rx, ry, fill, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;

function palm(x, y, h, s = 1) {
  const top = y - h, leaves = [[-70, 22], [-58, -18], [-22, -44], [24, -44], [60, -16], [70, 24]];
  return line(`M${x} ${y}Q${x + 10 * s} ${y - h / 2} ${x} ${top}`, '#5a4152', 7 * s) + leaves.map(([dx, dy], i) => {
    const ex = x + dx * s, ey = top + dy * s, cx = x + dx * .45 * s, cy = top + (dy - 26) * s;
    return shape(`M${x} ${top}Q${cx} ${cy - 5 * s} ${ex} ${ey}Q${cx} ${cy + 15 * s} ${x} ${top}Z`, i % 2 ? LEAF : LEAF_DARK);
  }).join('');
}
const bush = (x, y, s = 1) => oval(x, y, 34 * s, 22 * s, LEAF_DARK) + oval(x + 30 * s, y + 4 * s, 28 * s, 18 * s, LEAF) + oval(x - 26 * s, y + 6 * s, 24 * s, 15 * s, LEAF);

/* Sky, sun and hills. */
function backdrop(c, id) {
  return `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${c.sky[0]}"/><stop offset=".55" stop-color="${c.sky[1]}"/><stop offset="1" stop-color="${c.sky[2]}"/></linearGradient></defs>` +
    box(0, 0, 860, 470, `url(#${id})`) + oval(676, 188, 40, 40, '#fff', 'opacity=".55"') +
    oval(210, 92, 62, 15, '#fff', 'opacity=".3"') + oval(262, 80, 44, 14, '#fff', 'opacity=".3"') + oval(470, 58, 52, 11, '#fff', 'opacity=".22"') +
    shape('M-20 330C60 250 150 214 250 230S440 300 560 262S780 214 880 268V330Z', c.far, 'opacity=".7"') +
    shape('M0 330Q130 270 290 306T600 292T860 300V470H0Z', c.mid, 'opacity=".75"');
}

const BUILDINGS = {
  tower: c => {
    let windows = '';
    for (let r = 0; r < 9; r++) for (let k = 0; k < 6; k++)
      windows += box(380 + k * 34, 92 + r * 29, 22, 17, (r * 7 + k * 5) % 4 ? GLOW : c.far, 'rx="2"');
    return box(362, 66, 228, 326, c.wall) + box(552, 66, 38, 326, c.shade) + windows + box(378, 50, 196, 16, c.roof) + box(440, 34, 60, 16, c.shade) +
      box(214, 322, 470, 70, c.shade) + box(206, 312, 486, 12, c.roof) +
      [232, 292, 352, 472, 532, 592, 640].map(x => box(x, 336, 40, 56, GLOW, 'rx="2"')).join('') +
      box(412, 330, 50, 62, c.roof) + box(418, 338, 18, 54, '#ffe9b8') + box(438, 338, 18, 54, '#ffe9b8') + shape('M394 330H480L470 318H404Z', c.cloth);
  },
  villa: c =>
    box(360, 214, 250, 86, c.wall) + box(336, 202, 298, 14, c.roof) + box(378, 232, 126, 68, GLOW) + line('M420 232V300M462 232V300', c.roof, 4) + box(530, 240, 56, 44, GLOW) +
    box(196, 304, 480, 88, c.wall) + box(172, 292, 528, 14, c.roof) + box(222, 320, 178, 72, GLOW) + line('M281 320V392M341 320V392', c.roof, 4) +
    box(424, 320, 60, 72, c.cloth) + box(510, 320, 140, 72, GLOW) + line('M556 320V392M604 320V392', c.roof, 4) + box(196, 304, 480, 6, '#000', 'opacity=".08"'),
  colonial: c =>
    box(216, 196, 428, 196, c.wall) + shape('M190 198L262 134H598L670 198Z', c.roof) + shape('M350 198L430 138L510 198Z', c.shade) + oval(430, 178, 11, 11, GLOW) +
    [244, 312, 520, 588].map(x => shape(`M${x} 278V236q15-20 30 0V278Z`, GLOW) + box(x - 10, 230, 9, 48, c.cloth) + box(x + 31, 230, 9, 48, c.cloth)).join('') +
    shape('M398 284V232q32-34 64 0V284Z', GLOW) + line('M430 220V284', c.roof, 3) + box(376, 282, 108, 6, c.roof) +
    line('M380 268H480M386 268V284M400 268V284M414 268V284M446 268V284M460 268V284M474 268V284', c.roof, 3) + box(216, 290, 428, 8, c.shade) +
    [244, 312, 520, 588].map(x => shape(`M${x} 372V328q15-20 30 0V372Z`, GLOW) + box(x - 10, 322, 9, 50, c.cloth) + box(x + 31, 322, 9, 50, c.cloth)).join('') +
    shape('M400 392V326q30-32 60 0V392Z', c.roof) + shape('M408 392V332q22-22 44 0V392Z', '#ffe9b8') + box(384, 290, 9, 102, c.shade) + box(467, 290, 9, 102, c.shade),
  cottage: c =>
    [[170, 1], [390, 1.16], [622, .86]].map(([x, s]) => `<g transform="translate(${x} ${392 - 150 * s}) scale(${s})">` +
      box(16, 72, 138, 64, '#a5735f') + line('M16 88H154M16 104H154M16 120H154', '#7d5149', 2) + box(34, 84, 34, 34, GLOW) + box(94, 82, 38, 54, c.roof) + box(100, 88, 26, 48, '#ffe9b8') +
      shape('M-8 78L52 6H118L178 78Z', c.roof) + shape('M-8 78L52 6H84V78Z', '#fff', 'opacity=".08"') + box(20, 136, 8, 14, '#5b3a4a') + box(142, 136, 8, 14, '#5b3a4a') + box(6, 134, 158, 6, c.shade) + '</g>').join('')
};

const SHOT_DRAWINGS = {
  exterior(c, h, id) {
    const field = h.scene.building === 'cottage';
    const front = field // rice terraces
      ? box(0, 390, 860, 80, '#6b8f6a') + [402, 420, 442].map((y, i) => line(`M0 ${y}Q215 ${y - 9} 430 ${y}T860 ${y}`, i % 2 ? '#8fb07f' : '#a9c795', 6)).join('') + Array.from({ length: 34 }, (_, i) => line(`M${12 + i * 26} ${466 - (i % 3) * 9}l-4-13m4 13l5-14`, '#466b52', 2.5)).join('')
      : box(0, 390, 860, 80, c.land) + shape('M392 402H468L560 470H300Z', c.shade, 'opacity=".55"');
    return backdrop(c, id) + bush(130, 384, 1.3) + BUILDINGS[h.scene.building](c) + front +
      palm(104, 402, 168, 1.05) + palm(752, 404, 210, 1.15) + bush(730, 400, 1.1) + (field ? '' : bush(196, 404, .8) + bush(640, 404, .8));
  },
  room(c, h, id) {
    const pattern = Array.from({ length: 24 }, (_, i) => { // headboard pattern
      const x = 334 + (i % 8) * 46, y = 196 + Math.floor(i / 8) * 42;
      return [45, 135, 225, 315].map(a => `<ellipse cx="${x}" cy="${y - 11}" rx="6" ry="10" transform="rotate(${a} ${x} ${y})" fill="${c.shade}" opacity=".85"/>`).join('');
    }).join('');
    return box(0, 0, 860, 470, c.wall) + box(0, 366, 860, 104, '#b98a78') + [388, 414, 444].map(y => line(`M0 ${y}H860`, '#a37364', 2)).join('') +
      `<svg x="46" y="66" width="190" height="230" viewBox="120 20 330 400" preserveAspectRatio="xMidYMid slice">${backdrop(c, id)}</svg>` +
      `<rect x="46" y="66" width="190" height="230" fill="none" stroke="${c.roof}" stroke-width="8"/>` + line('M141 66V296', c.roof, 5) +
      shape('M22 52H78Q86 190 58 318H22Z', '#fff', 'opacity=".9"') + shape('M260 52H204Q196 190 224 318H260Z', '#fff', 'opacity=".9"') + box(14, 46, 254, 7, c.roof) +
      box(306, 170, 378, 152, c.cloth, 'rx="10"') + pattern +
      box(296, 296, 398, 96, '#fff', 'rx="12"') + box(288, 330, 414, 72, c.shade, 'rx="12"') + box(288, 372, 414, 30, c.cloth, 'rx="6"') +
      box(330, 262, 142, 48, '#fff', `rx="14" stroke="${c.shade}" stroke-width="3"`) + box(518, 262, 142, 48, '#fff', `rx="14" stroke="${c.shade}" stroke-width="3"`) + box(440, 280, 110, 38, c.sky[0], 'rx="12"') +
      box(304, 402, 12, 22, '#5b3a4a') + box(674, 402, 12, 22, '#5b3a4a') +
      box(726, 322, 88, 80, '#8a5d52', 'rx="4"') + line('M734 360H806', '#6c463f', 3) + oval(770, 262, 86, 80, GLOW, 'opacity=".3"') + box(766, 268, 8, 54, c.roof) + shape('M736 274L750 226H790L804 274Z', '#ffe9b8') +
      oval(500, 440, 250, 20, c.sky[1], 'opacity=".55"');
  },
  dining(c, h, id) {
    const plate = (x, y, food) => oval(x, y + 4, 76, 23, '#000', 'opacity=".1"') + oval(x, y, 76, 23, '#fff') + oval(x, y - 1, 56, 15, c.shade, 'opacity=".5"') + food;
    const cup = (x, y) => oval(x, y + 32, 38, 9, '#fff') + `<path d="M${x + 22} ${y + 6}q22 0 12 14t-18 6" fill="none" stroke="#fff" stroke-width="6"/>` + shape(`M${x - 25} ${y}H${x + 25}Q${x + 24} ${y + 32} ${x} ${y + 33}Q${x - 24} ${y + 32} ${x - 25} ${y}Z`, '#fff') + oval(x, y, 25, 7, '#6c463f') + line(`M${x - 6} ${y - 14}q-7-10 0-20t0-20M${x + 9} ${y - 14}q-7-10 0-20`, '#fff', 4, 'opacity=".6"');
    return backdrop(c, id) + bush(80, 318, 1.8) + bush(780, 318, 1.8) + bush(560, 322, 1.2) + palm(660, 330, 190, 1.1) +
      box(0, 0, 26, 330, c.roof) + box(834, 0, 26, 330, c.roof) + box(0, 0, 860, 30, c.roof) +
      line('M430 30V104', c.roof, 4) + oval(430, 134, 110, 74, GLOW, 'opacity=".3"') + shape('M374 146Q382 98 430 98T486 146Z', '#a5735f') + oval(430, 146, 56, 9, '#ffe9b8') +
      shape('M40 336H820L890 470H-30Z', '#a5735f') + shape('M40 336H820L826 348H34Z', '#fff', 'opacity=".25"') + shape('M340 336H520L560 470H300Z', c.cloth, 'opacity=".85"') +
      plate(212, 402, shape('M182 400q8-34 30-34t30 34Z', '#fff3d6') + oval(182, 400, 17, 7, '#9a5a3a') + oval(243, 401, 15, 7, LEAF) + oval(212, 408, 14, 5, '#f2b04a')) +
      plate(646, 402, shape('M604 402q42-40 84 0Z', '#e8963e') + shape('M620 400q26-24 52 0Z', '#f6c06a') + oval(680, 403, 11, 6, '#c8405e')) +
      cup(372, 382) + cup(496, 382) + shape('M418 372h30l-5 48h-20Z', c.wall) + line('M433 372q-10-26-22-34M433 372q0-30 4-42M433 372q8-22 22-28', LEAF_DARK, 3) + [[411, 338], [437, 328], [456, 344]].map(([x, y]) => oval(x, y, 9, 9, '#fff1f6') + oval(x, y, 3.5, 3.5, '#f2b04a')).join('');
  },
  bathroom(c, h, id) {
    const tiles = Array.from({ length: 17 }, (_, i) => line(`M${i * 54} 226V372`, '#fff', 3)).join('') + [262, 298, 334].map(y => line(`M0 ${y}H860`, '#fff', 3)).join('');
    return box(0, 0, 860, 470, c.wall) + box(0, 226, 860, 146, c.sky[1]) + tiles + box(0, 218, 860, 9, c.roof) + box(0, 372, 860, 98, c.shade) + [396, 428].map(y => line(`M0 ${y}H860`, '#fff', 2, 'opacity=".7"')).join('') +
      `<svg x="96" y="40" width="250" height="150" viewBox="60 20 460 276" preserveAspectRatio="xMidYMid slice">${backdrop(c, id)}</svg><rect x="96" y="40" width="250" height="150" fill="none" stroke="${c.roof}" stroke-width="8"/>` + line('M221 40V190', c.roof, 5) +
      shape('M66 298H396Q392 396 326 398H136Q70 396 66 298Z', '#fff') + shape('M74 312H388Q380 384 326 386H136Q82 384 74 312Z', c.shade, 'opacity=".35"') + box(54, 288, 354, 14, '#fff', 'rx="7"') + box(120, 396, 16, 18, c.roof) + box(326, 396, 16, 18, c.roof) +
      line('M372 288V244q0-14-16-14t-16 14', c.roof, 7) + shape('M108 288h74v44q-37 10-74 0Z', c.cloth) + box(108, 316, 74, 6, '#fff', 'opacity=".5"') +
      oval(636, 128, 116, 104, GLOW, 'opacity=".35"') + oval(636, 128, 84, 84, c.roof) + oval(636, 128, 76, 76, '#e6e8fa') + shape('M588 172L668 60M612 186L696 76', 'none', 'stroke="#fff" stroke-width="9" opacity=".7"') +
      box(520, 292, 236, 14, c.roof) + box(534, 306, 208, 94, '#a5735f') + line('M638 306V400', '#7d5149', 3) + oval(626, 352, 4, 4, c.roof) + oval(650, 352, 4, 4, c.roof) +
      shape('M584 262H688Q684 292 652 292H620Q588 292 584 262Z', '#fff') + line('M636 254V234h20', c.roof, 6) + box(540, 262, 18, 30, c.cloth, 'rx="4"') + box(716, 254, 20, 38, c.wall, 'rx="3"') + line('M726 254q-12-22-24-26M726 254q2-28 8-38M726 254q10-14 20-16', LEAF_DARK, 4) +
      palm(806, 420, 112, .72) + shape('M784 416h44l-6 36h-32Z', c.cloth);
  }
};

const LOOKS = Object.keys(SKIES);
function drawScene(shot, hotel) {
  // The same hotel always gets the same building and colours.
  const n = [...hotel.id].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 9973, 7);
  const type = stayType(hotel).key;
  const building = { villa: 'villa', resort: 'villa', cottage: 'cottage', hotel: 'tower', apartment: 'tower', residence: 'tower' }[type] || 'colonial';
  const look = { scene: { building } };
  const id = 'sky' + ++sceneCount;
  return `<svg viewBox="0 0 860 470" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${SHOT_DRAWINGS[shot](SKIES[LOOKS[n % LOOKS.length]], look, id)}</svg>`;
}

/* Quiet skyline for the bottom of the home page: many kinds of places to stay. */
function drawSkyline() {
  const block = (x, w, h) => `M${x} 238v-${h}h${w}v${h}Z`;
  const house = (x, w, h) => `M${x} 238v-${h}l${w / 2}-${w * .42} ${w / 2} ${w * .42}v${h}Z`;
  const tree = (x, h) => `M${x - 2} 238v-${h}h4v${h}ZM${x - 15} ${238 - h}a15 19 0 1 1 30 0a15 19 0 1 1-30 0Z`;
  return `<svg viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    <path fill="#d3b8e5" opacity=".5" d="M0 260V176C120 120 230 104 350 150S600 222 760 196S1040 92 1180 112S1370 160 1440 142V260Z"/>
    <path fill="#bf9add" opacity=".5" d="${block(96, 44, 118)}${block(300, 38, 146)}${block(344, 52, 92)}${block(1010, 46, 104)}${block(1130, 40, 168)}${block(1176, 54, 122)}${block(1330, 44, 96)}M319 92v-26h2v26ZM1149 70v-30h2v30Z"/>
    <path fill="#a678d2" opacity=".55" d="${house(40, 62, 40)}${block(150, 58, 78)}${house(222, 74, 46)}${tree(320, 30)}${house(404, 58, 34)}${tree(490, 26)}${tree(950, 28)}${house(972, 66, 42)}${block(1064, 56, 88)}${house(1238, 80, 48)}${tree(1344, 32)}${house(1374, 60, 36)}"/>
    <path fill="#a678d2" opacity=".5" d="M0 260V238H1440V260Z"/></svg>`;
}
