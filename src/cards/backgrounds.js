/**
 * Card backgrounds for /profile. Each one is a 512×512 SVG layer drawn under the card.
 * Prices are in coins — deliberately low so a few weeks of chatting buys a new look.
 */
const esc = (s) => String(s ?? '');

export const BACKGROUNDS = [
  { id: 'ink', name: 'Night Ink', price: 0, tint: true, note: 'The default. Tinted by your tier.' },
  { id: 'dune', name: 'Dune', price: 250, note: 'Sand bands, low sun.' },
  { id: 'nile', name: 'Nile Glass', price: 400, note: 'Teal glass panels.' },
  { id: 'papyrus', name: 'Papyrus', price: 400, note: 'Paper and amber rules.' },
  { id: 'grid', name: 'Blueprint', price: 600, note: 'A grid and one lamp.' },
  { id: 'nebula', name: 'Nebula', price: 900, note: 'Two clouds of dust.' },
  { id: 'ember', name: 'Ember', price: 900, note: 'Heat under black steel.' },
  { id: 'aurora', name: 'Aurora', price: 1500, note: 'Ribbons over ice.' },
];

export function backgroundSvg(id, tint = '#5FE3C0') {
  const layer = {
    ink: `<rect width="512" height="512" fill="#07080B"/>
      <path d="M512 40c-90 30-150 96-170 190-18 88-70 150-160 180v102h330Z" fill="${tint}" opacity=".20"/>
      <path d="M512 150c-70 20-116 70-132 150-14 74-56 126-128 152v60h260Z" fill="${tint}" opacity=".14"/>
      ${Array.from({ length: 14 }, (_, i) => `<path d="M${-40 + i * 46} 0 L${40 + i * 46} 512" stroke="${tint}" stroke-width="14" opacity=".035"/>`).join('')}
      ${Array.from({ length: 26 }, (_, i) => `<circle cx="${34 + (i * 73) % 470}" cy="${30 + (i * 137) % 460}" r="1.4" fill="${tint}" opacity=".18"/>`).join('')}`,
    dune: `<rect width="512" height="512" fill="#120C06"/>
      <circle cx="392" cy="120" r="64" fill="#F2A93B" opacity=".22"/>
      <path d="M0 330c90-40 160-20 240 20s180 40 272-10v172H0Z" fill="#C98A3A" opacity=".45"/>
      <path d="M0 380c110-40 170 0 250 26s180 26 262-14v120H0Z" fill="#8A5314" opacity=".65"/>
      <path d="M0 436c120-30 190 6 260 24s160 10 252-16v68H0Z" fill="#3A2308"/>`,
    nile: `<rect width="512" height="512" fill="#04100F"/>
      <path d="M0 0h250v512H0Z" fill="#0A2622"/><path d="M250 0h262v512H250Z" fill="#071A18"/>
      <path d="M0 0 L512 512" stroke="#5FE3C0" stroke-width="2" opacity=".35"/>
      <path d="M120 0 L512 392" stroke="#5FE3C0" stroke-width="10" opacity=".07"/>
      <path d="M0 120 L392 512" stroke="#5FE3C0" stroke-width="10" opacity=".07"/>
      <circle cx="128" cy="392" r="120" fill="#5FE3C0" opacity=".10"/>`,
    papyrus: `<rect width="512" height="512" fill="#EFE3C8"/>
      ${Array.from({ length: 18 }, (_, i) => `<path d="M0 ${i * 30} H512" stroke="#B79C71" stroke-width="1" opacity=".35"/>`).join('')}
      <rect x="0" y="0" width="512" height="512" fill="none" stroke="#8A5314" stroke-width="14" opacity=".55"/>
      <circle cx="420" cy="96" r="54" fill="none" stroke="#F2A93B" stroke-width="8" opacity=".6"/>`,
    grid: `<rect width="512" height="512" fill="#06090F"/>
      ${Array.from({ length: 17 }, (_, i) => `<path d="M${i * 32} 0 V512" stroke="#7AA2FF" stroke-width="1" opacity=".12"/>`).join('')}
      ${Array.from({ length: 17 }, (_, i) => `<path d="M0 ${i * 32} H512" stroke="#7AA2FF" stroke-width="1" opacity=".12"/>`).join('')}
      <circle cx="420" cy="110" r="150" fill="#F2A93B" opacity=".16"/>`,
    nebula: `<rect width="512" height="512" fill="#07060F"/>
      <circle cx="150" cy="150" r="220" fill="#6C4DF6" opacity=".28"/>
      <circle cx="400" cy="380" r="200" fill="#5FE3C0" opacity=".16"/>
      <circle cx="330" cy="120" r="90" fill="#FF7A2F" opacity=".12"/>
      ${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 97) % 500}" cy="${(i * 151) % 500}" r="${1 + (i % 3) * .6}" fill="#fff" opacity=".5"/>`).join('')}`,
    ember: `<rect width="512" height="512" fill="#0A0705"/>
      <path d="M0 400c90-60 150-10 220 20s170 30 292-30v122H0Z" fill="#FF7A2F" opacity=".35"/>
      <path d="M0 440c100-40 160 10 230 26s180 10 282-22v68H0Z" fill="#8A2F0C" opacity=".8"/>
      ${Array.from({ length: 9 }, (_, i) => `<path d="M${40 + i * 56} 512 L${90 + i * 56} 300" stroke="#FFC08A" stroke-width="2" opacity=".18"/>`).join('')}`,
    aurora: `<rect width="512" height="512" fill="#050A10"/>
      <path d="M-40 320c120-120 220 40 340-60s180-40 260 20v232H-40Z" fill="#5FE3C0" opacity=".22"/>
      <path d="M-40 400c140-110 240 30 360-70s170-30 240 30v152H-40Z" fill="#6C4DF6" opacity=".22"/>
      <path d="M-40 470c160-90 260 10 380-60s140-20 200 30v72H-40Z" fill="#F2A93B" opacity=".14"/>`,
  }[id] || '';
  return `<g>${layer}</g>`;
}

export const byId = (id) => BACKGROUNDS.find((b) => b.id === id) || BACKGROUNDS[0];
