/**
 * More rangoli motifs, drawn as outlined, filled shapes like motifs.mjs:
 * cow and calf (Mattu Pongal), parrot, swan, marigold, floating flower,
 * urli (a wide brass bowl of water with floating flowers), mango-leaf toran,
 * kalash, and a pookalam (flower-petal carpet) renderer.
 * Each returns SVG markup in its own coordinates, documented per motif.
 */
const n = (value) => Number(value.toFixed(2));
const pt = ([x, y]) => `${n(x)} ${n(y)}`;
const polar = (r, deg) => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];
const stroke = (outline, width = 2.5) => `stroke="${outline}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;

/**
 * A zebu cow facing right, standing on y = 0, about 230 units long and 150
 * tall: hump, painted horns, garland of flowers and a bell. Origin under
 * the middle of the body.
 */
export function cowShape({ body, belly = null, horn, hornTip, garland, bell, outline, spots = null }) {
  const s = stroke(outline);
  const legs = [-78, -52, 48, 72]
    .map((x, i) => `<path fill="${body}" ${s} d="M${x - 9} -62L${x - 8} -6Q${x - 8} 0 ${x - 2} 0L${x + 6} 0Q${x + 10} 0 ${x + 9} -6L${x + 10} -62Z"/>${i ? "" : ""}`)
    .join("");
  const hooves = [-78, -52, 48, 72].map((x) => `<path fill="${outline}" d="M${x - 8} -8L${x + 9} -8L${x + 9} 0L${x - 8} 0Z"/>`).join("");
  const torso = `<path fill="${body}" ${s} d="M-112 -96C-118 -76 -112 -60 -96 -56L80 -56C100 -58 108 -74 106 -96C104 -112 92 -120 70 -120L44 -122C36 -140 14 -142 6 -124L-80 -124C-100 -122 -110 -112 -112 -96Z"/>`;
  const tail = `<path fill="none" ${s} d="M-112 -100C-128 -90 -132 -60 -126 -36"/><path fill="${outline}" d="M-126 -40C-134 -30 -132 -18 -124 -16C-118 -22 -118 -34 -126 -40Z"/>`;
  const underside = belly ? `<path fill="${belly}" d="M-96 -58C-60 -50 40 -50 78 -58L76 -66C40 -60 -60 -60 -94 -66Z"/>` : "";
  const patches = spots ? `<path fill="${spots}" d="M-60 -112C-40 -118 -20 -112 -24 -96C-30 -82 -56 -84 -64 -96C-66 -104 -64 -110 -60 -112Z"/><path fill="${spots}" d="M30 -100C42 -104 56 -96 52 -84C46 -74 30 -78 28 -88Z"/>` : "";
  const neck = `<path fill="${body}" ${s} d="M80 -118C96 -126 114 -128 128 -124L140 -84C128 -74 112 -70 96 -72C90 -88 86 -104 80 -118Z"/>`;
  const dewlap = `<path fill="${body}" ${s} d="M98 -74C104 -60 118 -54 126 -62C130 -70 132 -78 132 -82"/>`;
  const head = `<path fill="${body}" ${s} d="M124 -132C134 -140 150 -138 158 -128L176 -98C180 -88 174 -80 164 -82L146 -88C136 -96 126 -112 124 -132Z"/>`;
  const muzzle = `<path fill="${belly ?? body}" ${s} d="M162 -98C172 -100 180 -94 178 -86C174 -80 164 -80 158 -86Z"/><circle cx="170" cy="-90" r="1.6" fill="${outline}"/>`;
  const eye = `<path fill="${outline}" d="M146 -122C150 -124 154 -122 154 -119C150 -117 147 -118 146 -122Z"/>`;
  const ear = `<path fill="${body}" ${s} d="M130 -128C118 -128 106 -122 104 -116C114 -112 126 -116 134 -122Z"/>`;
  const horns = `<path fill="${horn}" ${s} d="M136 -136C130 -152 132 -168 144 -178C142 -164 144 -150 146 -138Z"/><path fill="${horn}" ${s} d="M148 -136C150 -154 160 -166 174 -170C166 -158 160 -146 156 -134Z"/><path fill="${hornTip}" d="M140 -172C142 -176 143 -177 144 -178C143 -173 143 -169 143 -166Z"/><path fill="${hornTip}" d="M168 -168L174 -170C170 -166 168 -163 166 -160Z"/><path fill="none" stroke="${hornTip}" stroke-width="3" d="M134 -150L144 -152M136 -160L144 -162M152 -150L160 -156M158 -158L166 -164"/>`;
  const flowers = Array.from({ length: 7 }, (_, i) => {
    const t = i / 6;
    const x = 92 + t * 44;
    const y = -112 + Math.sin(t * Math.PI) * 30;
    return `<circle cx="${n(x)}" cy="${n(y)}" r="6.5" fill="${garland[i % garland.length]}" ${stroke(outline, 1.8)}/>`;
  }).join("");
  const bellShape = `<path fill="${bell}" ${s} d="M112 -78C106 -78 104 -70 104 -64L102 -58L122 -58L120 -64C120 -70 118 -78 112 -78Z"/><circle cx="112" cy="-55" r="2.5" fill="${outline}"/>`;
  return `<g>${tail}${legs}${hooves}${torso}${underside}${patches}${neck}${dewlap}${ear}${horns}${head}${muzzle}${eye}${flowers}${bellShape}</g>`;
}

/**
 * A calf facing left (towards a cow facing right), standing on y = 0, about
 * 120 units long, origin under the middle. No horns.
 */
export function calfShape({ body, belly = null, collar, outline }) {
  const s = stroke(outline);
  const legs = [-40, -26, 26, 40].map((x) => `<path fill="${body}" ${s} d="M${x - 5} -36L${x - 5} -4Q${x - 5} 0 ${x - 1} 0L${x + 3} 0Q${x + 6} 0 ${x + 6} -4L${x + 6} -36Z"/>`).join("");
  const torso = `<path fill="${body}" ${s} d="M54 -58C60 -48 56 -36 46 -34L-40 -34C-52 -36 -56 -46 -54 -58C-52 -68 -44 -72 -34 -72L40 -72C48 -72 52 -66 54 -58Z"/>`;
  const underside = belly ? `<path fill="${belly}" d="M-42 -36C-14 -32 22 -32 44 -36L42 -42C20 -38 -14 -38 -40 -42Z"/>` : "";
  const tail = `<path fill="none" ${s} d="M54 -62C64 -54 66 -40 62 -28"/>`;
  const neck = `<path fill="${body}" ${s} d="M-40 -70C-50 -80 -60 -88 -70 -88L-76 -64C-66 -56 -54 -52 -46 -50Z"/>`;
  const head = `<path fill="${body}" ${s} d="M-66 -96C-74 -100 -86 -98 -90 -90L-100 -68C-102 -60 -96 -56 -90 -58L-76 -62C-68 -68 -64 -82 -66 -96Z"/>`;
  const muzzle = `<path fill="${belly ?? body}" ${s} d="M-92 -70C-100 -70 -104 -64 -100 -60C-96 -56 -90 -58 -88 -64Z"/>`;
  const ear = `<path fill="${body}" ${s} d="M-70 -94C-60 -96 -52 -92 -50 -88C-58 -84 -66 -86 -72 -90Z"/>`;
  const eye = `<circle cx="-80" cy="-86" r="2.2" fill="${outline}"/>`;
  const collarShape = `<path fill="none" stroke="${collar}" stroke-width="5" stroke-linecap="round" d="M-66 -86C-62 -76 -56 -66 -50 -60"/>`;
  return `<g>${tail}${legs}${torso}${underside}${neck}${ear}${head}${muzzle}${eye}${collarShape}</g>`;
}

/** A parrot perched facing right, about 120 units tall, feet at the origin. */
export function parrotShape({ body, wing, tail, beak, ring, outline }) {
  const s = stroke(outline);
  return `<g>
<path fill="${tail}" ${s} d="M-12 -30C-30 0 -44 40 -52 78C-40 76 -30 60 -24 40C-18 60 -14 72 -6 80C-2 50 -2 10 0 -24Z"/>
<path fill="${body}" ${s} d="M6 -110C26 -112 36 -96 34 -78C32 -52 20 -26 0 -14C-16 -6 -26 -24 -22 -46C-18 -70 -14 -100 6 -110Z"/>
<path fill="${wing}" ${s} d="M-4 -78C14 -74 20 -50 12 -28C6 -14 -8 -10 -18 -16C-24 -36 -20 -62 -4 -78Z"/>
<path fill="none" ${stroke(outline, 1.6)} d="M-12 -56C-4 -50 4 -40 6 -28M-16 -40C-10 -34 -4 -26 -2 -18"/>
<path fill="${beak}" ${s} d="M30 -98C42 -100 48 -90 44 -80C40 -84 36 -86 30 -86Z"/>
<path fill="none" stroke="${ring}" stroke-width="4" stroke-linecap="round" d="M14 -84C20 -78 28 -76 34 -78"/>
<circle cx="22" cy="-96" r="3.2" fill="${outline}"/><circle cx="22" cy="-96" r="1.2" fill="${body}"/>
<path fill="none" ${stroke(outline, 3)} d="M-4 -12L-6 0M6 -14L6 0M-14 0L16 0"/>
</g>`;
}

/** A swan (hamsa) floating, facing right, about 170 units long, waterline at y = 0. */
export function swanShape({ body, wing, beak, outline }) {
  const s = stroke(outline);
  return `<g>
<path fill="${body}" ${s} d="M-84 -10C-96 -40 -80 -62 -60 -54C-40 -46 -10 -30 30 -32C42 -34 44 -50 40 -70C36 -96 44 -122 66 -124C82 -124 90 -112 86 -100L74 -98C70 -108 62 -110 58 -102C54 -90 60 -66 62 -46C64 -20 44 0 10 0L-60 0C-72 0 -80 -4 -84 -10Z"/>
<path fill="${beak}" ${s} d="M84 -110C96 -110 104 -104 106 -100C98 -98 90 -98 84 -100Z"/>
<circle cx="74" cy="-112" r="2.6" fill="${outline}"/>
<path fill="${wing}" ${s} d="M-66 -24C-50 -60 -14 -64 18 -44C4 -40 -10 -36 -24 -30C-14 -28 -2 -26 8 -22C-12 -12 -40 -10 -66 -24Z"/>
<path fill="none" ${stroke(outline, 1.6)} d="M-48 -34C-36 -44 -20 -48 -4 -46M-52 -24C-38 -30 -24 -32 -10 -30"/>
</g>`;
}

/**
 * A marigold seen from above: rings of ruffled petals, radius r, origin at
 * the centre. colours: [outer, inner].
 */
export function marigoldShape({ r, colours, centre, outline }) {
  const rings = [
    { radius: r, petals: 14, colour: colours[0] },
    { radius: r * 0.74, petals: 11, colour: colours[1] ?? colours[0], offset: 0.5 },
    { radius: r * 0.48, petals: 8, colour: colours[0] },
  ];
  const out = rings.map(({ radius, petals, colour, offset = 0 }) => {
    const points = [];
    for (let i = 0; i < petals; i += 1) {
      const a0 = ((i + offset) / petals) * 360;
      const a1 = ((i + offset + 0.5) / petals) * 360;
      const a2 = ((i + offset + 1) / petals) * 360;
      points.push(`Q${pt(polar(radius * 1.08, a1))} ${pt(polar(radius * 0.86, a2))}`);
      if (i === 0) points.unshift(`M${pt(polar(radius * 0.86, a0))}`);
    }
    return `<path fill="${colour}" ${stroke(outline, 1.6)} d="${points.join("")}Z"/>`;
  });
  return `<g>${out.join("")}<circle r="${n(r * 0.2)}" fill="${centre}" ${stroke(outline, 1.4)}/></g>`;
}

/** A flower floating on water: a ring of rounded petals and a small ripple. Radius r. */
export function floatingFlowerShape({ r, petal, centre, ripple, outline, petals = 8 }) {
  const ellipses = Array.from({ length: petals }, (_, i) => `<ellipse cy="${n(-r * 0.55)}" rx="${n(r * 0.28)}" ry="${n(r * 0.5)}" transform="rotate(${n((i * 360) / petals)})" fill="${petal}" ${stroke(outline, 1.6)}/>`).join("");
  return `<g><circle r="${n(r * 1.35)}" fill="none" stroke="${ripple}" stroke-width="2" opacity="0.8"/>${ellipses}<circle r="${n(r * 0.26)}" fill="${centre}" ${stroke(outline, 1.4)}/></g>`;
}

/**
 * An urli seen from above at a slight angle: a wide brass bowl (rx by ry,
 * origin at the centre of the water) with a patterned rim. Contents are
 * drawn by the caller inside the water ellipse (rx * 0.86 by ry * 0.82).
 */
export function urliShape({ rx, ry, brass, rim, water, outline, contents = "" }) {
  const s = stroke(outline);
  const notches = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return `<circle cx="${n(Math.cos(a) * rx * 0.93)}" cy="${n(Math.sin(a) * ry * 0.93)}" r="${n(rx * 0.018)}" fill="${rim}"/>`;
  }).join("");
  return `<g>
<path fill="${brass}" ${s} d="M${-rx} 0C${-rx} ${n(ry * 1.7)} ${rx} ${n(ry * 1.7)} ${rx} 0Z"/>
<ellipse rx="${rx}" ry="${ry}" fill="${brass}" ${s}/>
${notches}
<ellipse rx="${n(rx * 0.86)}" ry="${n(ry * 0.82)}" fill="${water}" ${s}/>
<clipPath id="urli-water-${rx}-${ry}"><ellipse rx="${n(rx * 0.86)}" ry="${n(ry * 0.82)}"/></clipPath>
<g clip-path="url(#urli-water-${rx}-${ry})">${contents}</g>
<path fill="none" stroke="${rim}" stroke-width="4" d="M${n(-rx * 0.62)} ${n(ry * 0.98)}C${n(-rx * 0.3)} ${n(ry * 1.12)} ${n(rx * 0.3)} ${n(ry * 1.12)} ${n(rx * 0.62)} ${n(ry * 0.98)}"/>
</g>`;
}

/**
 * A toran: mango leaves hanging from a cord between x0 and x1 at y = 0,
 * with a marigold between each pair. leaves: count.
 */
export function toranShape({ x0, x1, leaves, leaf, vein, flower, flowerInner, cord, outline, length = 70 }) {
  const step = (x1 - x0) / leaves;
  const items = Array.from({ length: leaves }, (_, i) => {
    const x = x0 + step * (i + 0.5);
    return `<g transform="translate(${n(x)} 6)"><path fill="${leaf}" ${stroke(outline, 2)} d="M0 0C${n(step * 0.42)} ${n(length * 0.3)} ${n(step * 0.3)} ${n(length * 0.8)} 0 ${length}C${n(-step * 0.3)} ${n(length * 0.8)} ${n(-step * 0.42)} ${n(length * 0.3)} 0 0Z"/><path fill="none" stroke="${vein}" stroke-width="1.6" d="M0 6L0 ${length - 8}"/></g>`;
  }).join("");
  const flowers = Array.from({ length: leaves + 1 }, (_, i) => `<g transform="translate(${n(x0 + step * i)} 2)">${marigoldShape({ r: Math.min(step * 0.32, 24), colours: [flower, flowerInner], centre: flowerInner, outline })}</g>`).join("");
  return `<g><path d="M${x0} 0L${x1} 0" stroke="${cord}" stroke-width="5"/>${items}${flowers}</g>`;
}

/**
 * A kalash: a round pot with mango leaves and a coconut, base on y = 0,
 * about 190 units tall.
 */
export function kalashShape({ pot, band, leaf, coconut, outline }) {
  const s = stroke(outline);
  const leaves = [-62, -36, -12, 12, 36, 62]
    .map((deg) => `<g transform="translate(0 -122) rotate(${deg})"><path fill="${leaf}" ${s} d="M0 0C10 -14 10 -40 0 -58C-10 -40 -10 -14 0 0Z"/></g>`)
    .join("");
  return `<g>
<path fill="${pot}" ${s} d="M-34 -2C-70 -18 -78 -70 -50 -98C-42 -106 -32 -110 -24 -112L24 -112C32 -110 42 -106 50 -98C78 -70 70 -18 34 -2Z"/>
<path fill="${band}" ${s} d="M-66 -62C-30 -52 30 -52 66 -62L64 -48C30 -38 -30 -38 -64 -48Z"/>
<path fill="${pot}" ${s} d="M-28 -112L28 -112L32 -124L-32 -124Z"/>
${leaves}
<path fill="${coconut}" ${s} d="M0 -128C-20 -128 -28 -150 -20 -168C-12 -184 12 -184 20 -168C28 -150 20 -128 0 -128Z"/>
<path fill="none" ${stroke(outline, 1.6)} d="M-12 -170C-6 -160 6 -160 12 -170"/>
<path fill="${band}" ${s} d="M-26 -2L26 -2L22 6L-22 6Z"/>
</g>`;
}

/**
 * A pookalam: concentric bands of flower petals. Each band is
 * { r0, r1, sectors, colours, petal } where colours repeat around the band;
 * petal adds a petal texture in a lighter or darker tone. Optional `centre`
 * draws a flower at the middle, and `twist` turns sector edges into a swirl.
 */
export function pookalamShape({ bands, outline, centre = null }) {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const out = [];
  for (const band of bands) {
    const { r0, r1, sectors, colours, texture = null, twist = 0 } = band;
    for (let i = 0; i < sectors; i += 1) {
      const a0 = (i / sectors) * 360;
      const a1 = ((i + 1) / sectors) * 360;
      const outerA0 = a0 + twist;
      const outerA1 = a1 + twist;
      const large = a1 - a0 > 180 ? 1 : 0;
      const d =
        sectors === 1
          ? `M${r1} 0A${r1} ${r1} 0 1 1 ${-r1} 0A${r1} ${r1} 0 1 1 ${r1} 0Z${r0 > 0 ? `M${r0} 0A${r0} ${r0} 0 1 0 ${-r0} 0A${r0} ${r0} 0 1 0 ${r0} 0Z` : ""}`
          : `M${pt(polar(r0, a0))}L${pt(polar(r1, outerA0))}A${r1} ${r1} 0 ${large} 1 ${pt(polar(r1, outerA1))}L${pt(polar(r0, a1))}${r0 > 0 ? `A${r0} ${r0} 0 ${large} 0 ${pt(polar(r0, a0))}` : ""}Z`;
      out.push(`<path fill="${colours[i % colours.length]}" fill-rule="evenodd" ${stroke(outline, 1.8)} d="${d}"/>`);
    }
    if (texture) {
      // Petal texture: small petal strokes scattered through the band.
      const count = Math.round(((r1 * r1 - r0 * r0) / 900) * 1.1);
      const marks = [];
      for (let k = 0; k < count; k += 1) {
        const r = Math.sqrt(r0 * r0 + random() * (r1 * r1 - r0 * r0));
        const a = random() * 360;
        const [x, y] = polar(r, a);
        if (r < r0 + 4 || r > r1 - 4) continue;
        marks.push(`<ellipse cx="${n(x)}" cy="${n(y)}" rx="2.2" ry="5" transform="rotate(${n(a + 90 + (random() - 0.5) * 60)} ${n(x)} ${n(y)})"/>`);
      }
      out.push(`<g fill="${texture}" opacity="0.55">${marks.join("")}</g>`);
    }
  }
  if (centre) out.push(centre);
  return `<g>${out.join("")}</g>`;
}
