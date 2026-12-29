/* Raqib tier medallions — one generator, used by the dashboard and the site. */
(function () {

const TIERS = [
  { key:'watcher', name:'Watcher', price:'Free', perk:'1× coins · 1 server · 7-day logs',
    metal:['#C9CDD6','#8E94A0','#5C626D','#3A3F49'], stone:['#9AA0AB','#5A606B','#2B2F37'], glow:'rgba(160,168,180,.35)',
    ring:'bead', beads:12, ticks:48, rays:0, laurel:false, rivets:false },
  { key:'lamp', name:'Lamp', price:'Pro · $4.99', perk:'1.5× coins · 3 servers · 30-day logs',
    metal:['#FFE3A8','#F2A93B','#B9762A','#6B4315'], stone:['#FFD98A','#F2A93B','#8A5314'], glow:'rgba(242,169,59,.45)',
    ring:'bead', beads:16, ticks:60, rays:0, laurel:false, rivets:true },
  { key:'glacier', name:'Glacier', price:'RaqibX · $14.99', perk:'2× coins · 10 servers · 10M tokens',
    metal:['#D8FFF5','#5FE3C0','#2E9C82','#155449'], stone:['#C8FFF2','#5FE3C0','#187A67'], glow:'rgba(95,227,192,.45)',
    ring:'scallop', beads:20, ticks:72, rays:8, laurel:false, rivets:true },
  { key:'nightwatch', name:'Nightwatch', price:'RaqibX+ · $24.99', perk:'3× coins · 25 servers · 30M tokens',
    metal:['#8A8F99','#3A3F49','#1B1E24','#0B0D10'], stone:['#FFC08A','#FF7A2F','#8A2F0C'], glow:'rgba(255,122,47,.5)',
    ring:'gear', beads:24, ticks:84, rays:12, laurel:true, rivets:true },
];

let uid = 0;
function medallion(t, size = 200) {
  const id = `m${uid++}`;
  const R = 96, rim = 13;
  const ticks = [];
  for (let i = 0; i < t.ticks; i += 1) {
    const a = (i / t.ticks) * Math.PI * 2;
    const r1 = R - 6, r2 = R - 10;
    ticks.push(`<line x1="${100 + Math.cos(a) * r1}" y1="${100 + Math.sin(a) * r1}" x2="${100 + Math.cos(a) * r2}" y2="${100 + Math.sin(a) * r2}" stroke="rgba(0,0,0,.45)" stroke-width="1.4"/>`);
  }
  const beads = [];
  for (let i = 0; i < t.beads; i += 1) {
    const a = (i / t.beads) * Math.PI * 2 - Math.PI / 2;
    beads.push(`<circle cx="${100 + Math.cos(a) * (R - 20)}" cy="${100 + Math.sin(a) * (R - 20)}" r="2.6" fill="url(#${id}-hi)" opacity=".9"/><circle cx="${100 + Math.cos(a) * (R - 20)}" cy="${100 + Math.sin(a) * (R - 20) + .9}" r="2.6" fill="rgba(0,0,0,.35)" opacity=".5"/>`);
  }
  const rays = [];
  for (let i = 0; i < t.rays; i += 1) {
    const a = (i / t.rays) * Math.PI * 2;
    rays.push(`<line x1="${100 + Math.cos(a) * 34}" y1="${100 + Math.sin(a) * 34}" x2="${100 + Math.cos(a) * 46}" y2="${100 + Math.sin(a) * 46}" stroke="rgba(255,255,255,.28)" stroke-width="1.6" stroke-linecap="round"/>`);
  }
  const rivets = t.rivets ? [45, 135, 225, 315].map((deg) => {
    const a = (deg * Math.PI) / 180;
    const x = 100 + Math.cos(a) * (R - 22), y = 100 + Math.sin(a) * (R - 22);
    return `<circle cx="${x}" cy="${y}" r="4.6" fill="url(#${id}-rim)"/><circle cx="${x - .8}" cy="${y - .8}" r="2.2" fill="rgba(255,255,255,.55)"/>`;
  }).join('') : '';

  const scallop = t.ring === 'scallop' ? Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    return `<circle cx="${100 + Math.cos(a) * (R + 4)}" cy="${100 + Math.sin(a) * (R + 4)}" r="4" fill="url(#${id}-rim)" stroke="rgba(0,0,0,.35)" stroke-width=".8"/>`;
  }).join('') : '';
  const gear = t.ring === 'gear' ? Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return `<rect x="${100 + Math.cos(a) * (R + 5) - 3.4}" y="${100 + Math.sin(a) * (R + 5) - 3.4}" width="6.8" height="6.8" fill="url(#${id}-rim)" transform="rotate(${(a * 180) / Math.PI} ${100 + Math.cos(a) * (R + 5)} ${100 + Math.sin(a) * (R + 5)})" stroke="rgba(0,0,0,.35)" stroke-width=".7"/>`;
  }).join('') : '';
  const laurel = t.laurel ? `<path d="M62 132c8 12 20 20 38 20s30-8 38-20" fill="none" stroke="url(#${id}-rim)" stroke-width="3" stroke-linecap="round" opacity=".95"/>
    <path d="M66 128c10 14 22 21 34 21s24-7 34-21" fill="none" stroke="rgba(0,0,0,.4)" stroke-width="1.2"/>` : '';

  return `<svg viewBox="0 0 200 200" width="${size}" height="${size}">
  <defs>
    <linearGradient id="${id}-rim" x1="0.1" y1="0" x2="0.9" y2="1">
      <stop offset="0" stop-color="${t.metal[0]}"/><stop offset=".34" stop-color="${t.metal[1]}"/>
      <stop offset=".62" stop-color="${t.metal[2]}"/><stop offset="1" stop-color="${t.metal[3]}"/>
    </linearGradient>
    <linearGradient id="${id}-hi" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity=".85"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="${id}-face" cx=".38" cy=".3" r=".85">
      <stop offset="0" stop-color="${t.metal[1]}" stop-opacity=".55"/>
      <stop offset=".55" stop-color="${t.metal[3]}" stop-opacity=".9"/>
      <stop offset="1" stop-color="#05070A"/>
    </radialGradient>
    <radialGradient id="${id}-stone" cx=".35" cy=".28" r=".8">
      <stop offset="0" stop-color="${t.stone[0]}"/><stop offset=".55" stop-color="${t.stone[1]}"/><stop offset="1" stop-color="${t.stone[2]}"/>
    </radialGradient>
    <filter id="${id}-sh" x="-40%" y="-40%" width="180%" height="180%">
      <feDropShadow dx="0" dy="7" stdDeviation="7" flood-color="#000" flood-opacity=".55"/>
    </filter>
    <filter id="${id}-glow" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>

  <g filter="url(#${id}-sh)">
    <circle cx="100" cy="100" r="${R + 2}" fill="${t.glow}" filter="url(#${id}-glow)" opacity=".5"/>
    ${scallop}${gear}
    <!-- rim -->
    <circle cx="100" cy="100" r="${R}" fill="none" stroke="url(#${id}-rim)" stroke-width="${rim}"/>
    <circle cx="100" cy="100" r="${R + rim / 2 - 1}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1"/>
    <circle cx="100" cy="100" r="${R - rim / 2 + 1}" fill="none" stroke="rgba(0,0,0,.5)" stroke-width="1.4"/>
    ${ticks.join('')}
    <!-- inner recess -->
    <circle cx="100" cy="100" r="${R - rim}" fill="url(#${id}-face)"/>
    <circle cx="100" cy="100" r="${R - rim}" fill="none" stroke="rgba(0,0,0,.6)" stroke-width="3"/>
    <circle cx="100" cy="100" r="${R - rim - 2}" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="1"/>
    ${beads.join('')}
    ${rivets}
    <!-- stone -->
    <circle cx="100" cy="100" r="46" fill="url(#${id}-stone)" stroke="rgba(0,0,0,.55)" stroke-width="2.5"/>
    <circle cx="100" cy="100" r="46" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="1.2"/>
    <ellipse cx="86" cy="82" rx="20" ry="13" fill="rgba(255,255,255,.22)" transform="rotate(-24 86 82)"/>
    ${rays.join('')}
    <!-- owl eye core -->
    <path d="M70 100c7-9.5 16.5-14.5 30-14.5S123 90.5 130 100c-7 9.5-16.5 14.5-30 14.5S77 109.5 70 100Z"
      fill="none" stroke="rgba(8,10,14,.85)" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M70 100c7-9.5 16.5-14.5 30-14.5S123 90.5 130 100c-7 9.5-16.5 14.5-30 14.5S77 109.5 70 100Z"
      fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1.2" stroke-linejoin="round"/>
    <circle cx="100" cy="100" r="11.5" fill="rgba(8,10,14,.92)"/>
    <circle cx="100" cy="100" r="11.5" fill="none" stroke="${t.metal[0]}" stroke-width="1.6" opacity=".7"/>
    <circle cx="100" cy="100" r="5" fill="${t.stone[0]}"/>
    <circle cx="103.4" cy="96.6" r="2.2" fill="#FFFFFF" opacity=".85"/>
    ${laurel}
  </g>
</svg>`;
}


  const BY_PLAN = { free: 0, pro: 1, raqibx: 2, raqibx_plus: 3 };
  window.medallionFor = (planKey, size = 88) => medallion(TIERS[BY_PLAN[planKey] ?? 0], size);
  window.medallionForTier = (tier, size = 88) => medallion(TIERS.find((t) => t.key === tier) || TIERS[0], size);
})();
