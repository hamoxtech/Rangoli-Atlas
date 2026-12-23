/**
 * Figurative rangoli motifs, drawn as outlined, filled shapes: lamp (diya),
 * peacock, Pongal pot with sugarcane and sun, vine wreath and paisley.
 * Each returns SVG markup in its own coordinates (documented per motif);
 * compositions place and scale them.
 */

const f = (n) => n.toFixed(2);

/**
 * A clay lamp, about 100 units wide, sitting on y = 0 with the flame above.
 * Origin at the centre of the bowl's rim.
 */
export function diyaShape({ body, flame, outline, inner = "#fbf8f2", accent = null }) {
  const trim = accent ?? inner;
  return `<g stroke="${outline}">
<path fill="${body}" d="M-50 0Q-46 34 0 38Q46 34 50 0Q25 8 0 8Q-25 8 -50 0Z"/>
<path fill="${trim}" d="M-50 0Q-25 -9 0 -9Q25 -9 50 0Q25 8 0 8Q-25 8 -50 0Z"/>
<path fill="${body}" d="M-16 37L-22 50H22L16 37Z"/>
<circle cx="-24" cy="20" r="4" fill="${trim}"/><circle cx="0" cy="25" r="4" fill="${trim}"/><circle cx="24" cy="20" r="4" fill="${trim}"/>
<path fill="${flame}" d="M0 -66C12 -48 20 -30 12 -16C7 -9 -7 -9 -12 -16C-20 -30 -12 -48 0 -66Z"/>
<path fill="#f5c518" d="M0 -44C6 -34 9 -26 5 -19C3 -16 -3 -16 -5 -19C-9 -26 -6 -34 0 -44Z"/>
</g>`;
}

/**
 * A peacock facing right: body around the origin, head near (88, -72),
 * about 110 units tall. Its tail fans from the back of the body: tail.from
 * and tail.to are angles in degrees (0 = right, 90 = down), tail.length its
 * reach, tail.feathers how many.
 */
export function peacockShape({ body, wing, neck, crest, eye, outline, tail }) {
  const feathers = [];
  const origin = [4, 14];
  for (let i = 0; i < tail.feathers; i++) {
    const t = tail.feathers === 1 ? 0.5 : i / (tail.feathers - 1);
    const angle = ((tail.from + (tail.to - tail.from) * t) * Math.PI) / 180;
    // Middle feathers reach furthest.
    const reach = tail.length * (0.82 + 0.18 * Math.sin(Math.PI * t));
    const end = [origin[0] + reach * Math.cos(angle), origin[1] + reach * Math.sin(angle)];
    const deg = (angle * 180) / Math.PI;
    const ctrl = [origin[0] + reach * 0.5 * Math.cos(angle + 0.12), origin[1] + reach * 0.5 * Math.sin(angle + 0.12)];
    feathers.push(
      `<path fill="none" stroke="${eye.stem}" stroke-width="3" d="M${f(origin[0])} ${f(origin[1])}Q${f(ctrl[0])} ${f(ctrl[1])} ${f(end[0])} ${f(end[1])}"/>`,
      `<g transform="translate(${f(end[0])} ${f(end[1])}) rotate(${f(deg + 90)})">
<path fill="${eye.outer}" d="M0 -30C17 -22 19 4 0 18C-19 4 -17 -22 0 -30Z"/>
<ellipse cy="-4" rx="10" ry="14" fill="${eye.middle}"/><ellipse cy="-2" rx="5.5" ry="8" fill="${eye.inner}"/></g>`,
    );
  }
  return `<g stroke="${outline}" stroke-width="2.5" stroke-linejoin="round">
<g>${feathers.join("")}</g>
<path fill="${body}" d="M0 14C6 -14 40 -22 64 -6C74 2 74 26 60 36C38 50 6 40 0 14Z"/>
<path fill="${wing}" d="M14 16C20 -2 42 -6 56 6C48 12 40 26 30 32C22 32 14 26 14 16Z"/>
<path fill="none" d="M22 22Q32 14 44 12M24 28Q34 22 46 20"/>
<path fill="${neck}" d="M54 -2C66 -22 62 -48 80 -70L95 -66C80 -46 86 -16 72 10Z"/>
<circle cx="88" cy="-72" r="10" fill="${neck}"/>
<circle cx="91" cy="-74" r="2.5" fill="#fbf8f2" stroke="none"/>
<path fill="${crest}" d="M97 -76L111 -71L97 -67Z"/>
<path fill="none" d="M86 -82L78 -102M88 -82L88 -106M90 -82L98 -102"/>
<circle cx="78" cy="-102" r="3.5" fill="${crest}"/><circle cx="88" cy="-106" r="3.5" fill="${crest}"/><circle cx="98" cy="-102" r="3.5" fill="${crest}"/>
<path fill="none" stroke-width="3" d="M34 42L30 64M30 64L22 68M30 64L36 69M48 42L50 64M50 64L42 68M50 64L57 69"/>
</g>`;
}

/**
 * A Pongal pot overflowing with rice, about 160 units tall, the base on
 * y = 0. stripes: band colour on the pot.
 */
export function pongalPotShape({ pot, band, rice, leaf, outline }) {
  const bumps = [];
  for (let i = 0; i < 7; i++) bumps.push(`<circle cx="${f(-42 + i * 14)}" cy="${f(-128 - (i % 2) * 8)}" r="13"/>`);
  return `<g stroke="${outline}" stroke-width="2.5" stroke-linejoin="round">
<g fill="${rice}">${bumps.join("")}<path d="M-50 -122Q0 -108 50 -122L44 -110H-44Z"/></g>
<path fill="${pot}" d="M-40 -112H40L36 -96C78 -82 86 -28 60 -8Q40 4 0 4Q-40 4 -60 -8C-86 -28 -78 -82 -36 -96Z"/>
<path fill="${pot}" d="M-46 -118H46V-108H-46Z"/>
<path fill="${band}" d="M-74 -58Q0 -40 74 -58L72 -44Q0 -26 -72 -44Z"/>
<g fill="${rice}" stroke="none">${[-48, -24, 0, 24, 48].map((x) => `<circle cx="${x}" cy="${f(-44 + Math.abs(x) * -0.12)}" r="3.2"/>`).join("")}</g>
<path fill="${leaf}" d="M36 -100C58 -118 76 -116 86 -104C68 -100 54 -96 36 -100Z"/>
<path fill="${leaf}" d="M-36 -100C-58 -118 -76 -116 -86 -104C-68 -100 -54 -96 -36 -100Z"/>
</g>`;
}

/** A sugarcane stalk from (0, 0) up to (0, -length), with leaves at the top. */
export function sugarcaneShape({ cane, node, leaf, outline, length }) {
  const nodes = [];
  for (let y = -30; y > -length + 20; y -= 30) nodes.push(`<path d="M-6 ${y}H6"/>`);
  return `<g stroke="${outline}" stroke-width="2.5">
<path fill="${cane}" d="M-6 0V${-length}H6V0Z"/>
<g stroke="${node}" stroke-width="3">${nodes.join("")}</g>
<path fill="${leaf}" d="M0 ${-length}C-30 ${-length - 30} -52 ${-length - 34} -64 ${-length - 26}C-40 ${-length - 18} -20 ${-length - 10} 0 ${-length}Z"/>
<path fill="${leaf}" d="M0 ${-length}C30 ${-length - 40} 46 ${-length - 50} 60 ${-length - 46}C40 ${-length - 30} 22 ${-length - 14} 0 ${-length}Z"/>
<path fill="${leaf}" d="M0 ${-length}C-4 ${-length - 40} 4 ${-length - 60} 12 ${-length - 70}C14 ${-length - 46} 8 ${-length - 20} 0 ${-length}Z"/>
</g>`;
}

/** A sun: disc with alternating long and short rays, radius r. */
export function sunShape({ disc, ray, outline, r, rays = 16 }) {
  const out = [];
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    const len = i % 2 ? r * 0.45 : r * 0.75;
    const w = 0.13;
    const p = (rad, da) => `${f(rad * Math.cos(a + da))} ${f(rad * Math.sin(a + da))}`;
    out.push(`<path fill="${ray}" d="M${p(r * 1.05, -w)}L${p(r * 1.1 + len, 0)}L${p(r * 1.05, w)}Z"/>`);
  }
  return `<g stroke="${outline}" stroke-width="2.5">${out.join("")}<circle r="${r}" fill="${disc}"/></g>`;
}

/**
 * A wreath: a circular vine of radius r with paired leaves and `flowers`
 * five-petal flowers evenly spaced.
 */
export function wreathShape({ r, vine, leaf, petal, centre, outline, flowers = 6, leavesPerArc = 3 }) {
  const out = [`<circle r="${r}" fill="none" stroke="${vine}" stroke-width="6"/>`];
  const total = flowers * (leavesPerArc + 1);
  for (let i = 0; i < total; i++) {
    const a = (i / total) * Math.PI * 2 - Math.PI / 2;
    const [x, y] = [r * Math.cos(a), r * Math.sin(a)];
    const deg = (a * 180) / Math.PI;
    if (i % (leavesPerArc + 1) === 0) {
      const petals = Array.from({ length: 5 }, (_, k) => `<ellipse cx="0" cy="-15" rx="8" ry="15" transform="rotate(${k * 72})" fill="${petal}"/>`).join("");
      out.push(`<g transform="translate(${f(x)} ${f(y)})">${petals}<circle r="7" fill="${centre}"/></g>`);
    } else {
      out.push(`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(deg)})"><path fill="${leaf}" d="M0 0C10 -10 26 -12 32 -6C24 2 10 4 0 0Z"/><path fill="${leaf}" d="M0 0C10 10 26 12 32 6C24 -2 10 -4 0 0Z"/></g>`);
    }
  }
  return `<g stroke="${outline}" stroke-width="2.2">${out.join("")}</g>`;
}

/** A paisley (mango) motif about 100 units tall, the round end at the origin, curling at the top. */
export function paisleyShape({ fill, inner, dot, outline }) {
  return `<g stroke="${outline}" stroke-width="2.5">
<path fill="${fill}" d="M0 30C-34 30 -40 -10 -24 -36C-12 -56 10 -70 6 -96C26 -78 40 -48 38 -14C36 12 22 30 0 30Z"/>
<path fill="${inner}" d="M0 16C-18 16 -22 -6 -12 -22C-4 -34 8 -42 10 -60C20 -46 26 -28 24 -10C22 6 14 16 0 16Z"/>
<circle cy="0" r="6" fill="${dot}"/>
</g>`;
}
