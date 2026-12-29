/**
 * /profile card — 512×512, drawn as SVG and rasterised to PNG.
 *
 * Layout follows the card the user sent: avatar top-left in a ring, name beside it,
 * a left column of LVL / REP / CREDITS / RANK, a full-width XP bar at the bottom
 * with "current / max" inside it and TOTAL XP underneath.
 *
 * Identity is Raqib's: the tier medallion sits where the reference's badge sits,
 * and the whole card is tinted with that tier's metal.
 */

import { backgroundSvg, byId } from '../cards/backgrounds.js';

const TIER = {
  free: { metal: ['#C9CDD6', '#8E94A0', '#5C626D'], stone: ['#9AA0AB', '#5A606B'], tint: '#8E94A0' },
  pro: { metal: ['#FFE3A8', '#F2A93B', '#B9762A'], stone: ['#FFD98A', '#8A5314'], tint: '#F2A93B' },
  raqibx: { metal: ['#D8FFF5', '#5FE3C0', '#2E9C82'], stone: ['#C8FFF2', '#187A67'], tint: '#5FE3C0' },
  raqibx_plus: { metal: ['#8A8F99', '#3A3F49', '#0B0D10'], stone: ['#FFC08A', '#8A2F0C'], tint: '#FF7A2F' },
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function fmt(n) {
  const v = Number(n) || 0;
  if (v >= 1e9) return `${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(2)}M`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(1)}K`;
  return String(v);
}

/** Small medallion drawn inline so the card is a single self-contained SVG. */
function medallion(tierKey, x, y, r) {
  const t = TIER[tierKey] || TIER.free;
  const ticks = Array.from({ length: 32 }, (_, i) => {
    const a = (i / 32) * Math.PI * 2;
    return `<line x1="${x + Math.cos(a) * (r - 2)}" y1="${y + Math.sin(a) * (r - 2)}" x2="${x + Math.cos(a) * (r - 4)}" y2="${y + Math.sin(a) * (r - 4)}" stroke="rgba(0,0,0,.45)" stroke-width="1"/>`;
  }).join('');
  return `<g>
    <circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="url(#metal)" stroke-width="${r * 0.22}"/>
    ${ticks}
    <circle cx="${x}" cy="${y}" r="${r * 0.74}" fill="url(#face)"/>
    <circle cx="${x}" cy="${y}" r="${r * 0.5}" fill="url(#stone)" stroke="rgba(0,0,0,.5)" stroke-width="1.4"/>
    <path d="M${x - r * 0.34} ${y}c${r * 0.1}-${r * 0.14} ${r * 0.24}-${r * 0.2} ${r * 0.34}-${r * 0.2}s${r * 0.24} ${r * 0.06} ${r * 0.34} ${r * 0.2}c-${r * 0.1} ${r * 0.14}-${r * 0.24} ${r * 0.2}-${r * 0.34} ${r * 0.2}s-${r * 0.24}-${r * 0.06}-${r * 0.34}-${r * 0.2}Z" fill="none" stroke="rgba(8,10,14,.9)" stroke-width="${r * 0.07}"/>
    <circle cx="${x}" cy="${y}" r="${r * 0.13}" fill="rgba(8,10,14,.92)"/>
    <circle cx="${x + r * 0.04}" cy="${y - r * 0.04}" r="${r * 0.04}" fill="#fff" opacity=".8"/>
  </g>`;
}

export function profileCard({ name, avatarUrl, serverIconUrl = '', tier = 'free', level = 1, xp = 0, xpNext = 60, rep = 0, coins = 0, rank = 1, joined = '—', background = 'ink' }) {
  const t = TIER[tier] || TIER.free;
  const pct = Math.max(0.02, Math.min(1, xpNext ? xp / xpNext : 0));
  const barW = 400, barX = 56, barY = 392;
  return `<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${t.metal[0]}"/><stop offset=".5" stop-color="${t.metal[1]}"/><stop offset="1" stop-color="${t.metal[2]}"/>
    </linearGradient>
    <radialGradient id="face" cx=".4" cy=".3" r=".9">
      <stop offset="0" stop-color="${t.metal[1]}" stop-opacity=".55"/><stop offset="1" stop-color="#05070A"/>
    </radialGradient>
    <radialGradient id="stone" cx=".35" cy=".28" r=".8">
      <stop offset="0" stop-color="${t.stone[0]}"/><stop offset="1" stop-color="${t.stone[1]}"/>
    </radialGradient>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0A0C11"/><stop offset="1" stop-color="#05060A"/>
    </linearGradient>
    <linearGradient id="bar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${t.metal[0]}"/><stop offset="1" stop-color="${t.metal[1]}"/>
    </linearGradient>
    <linearGradient id="scrim" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#05060A" stop-opacity=".88"/><stop offset=".7" stop-color="#05060A" stop-opacity=".6"/><stop offset="1" stop-color="#05060A" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="scrimV" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#05060A" stop-opacity="0"/><stop offset=".45" stop-color="#05060A" stop-opacity=".72"/><stop offset="1" stop-color="#05060A" stop-opacity=".92"/>
    </linearGradient>
    <clipPath id="avatar"><circle cx="104" cy="104" r="52"/></clipPath>
    <clipPath id="srv"><circle cx="438" cy="84" r="30"/></clipPath>
    <clipPath id="card"><rect width="512" height="512" rx="0"/></clipPath>
  </defs>

  <g clip-path="url(#card)">
    <rect width="512" height="512" fill="url(#bg)"/>
    ${background === 'ink' ? '' : backgroundSvg(background, t.tint)}

    <!-- scrims: keep text readable on bright art -->
    <rect x="0" y="0" width="512" height="512" fill="#05060A" opacity=".34"/>
    <rect x="0" y="0" width="380" height="512" fill="url(#scrim)"/>
    <rect x="0" y="360" width="512" height="152" fill="url(#scrimV)"/>

    <!-- avatar -->
    <circle cx="104" cy="104" r="58" fill="none" stroke="url(#metal)" stroke-width="4"/>
    <image href="${esc(avatarUrl)}" x="52" y="52" width="104" height="104" clip-path="url(#avatar)" preserveAspectRatio="xMidYMid slice"/>

    <!-- server icon, top right -->
    <circle cx="438" cy="84" r="34" fill="none" stroke="url(#metal)" stroke-width="3"/>
    <circle cx="438" cy="84" r="30" fill="#0B0D12"/>
    ${serverIconUrl ? `<image href="${esc(serverIconUrl)}" x="408" y="54" width="60" height="60" clip-path="url(#srv)" preserveAspectRatio="xMidYMid slice"/>` : `<text x="424" y="96" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="24" fill="${t.tint}">R</text>`}

    <!-- name -->
    <text x="176" y="100" font-family="DejaVu Sans, Inter, sans-serif" font-size="31" font-weight="600" fill="#F6F1E7">${esc(name).slice(0, 13)}</text>
    <text x="178" y="132" font-family="JetBrains Mono, monospace" font-size="11" letter-spacing="2.6" fill="${t.tint}">${esc((TIER[tier] ? tier : 'free').toUpperCase())} · JOINED ${esc(joined)}</text>

    <!-- left column -->
    <text x="56" y="196" font-family="JetBrains Mono, monospace" font-size="13" letter-spacing="2.4" fill="#8B8F9A">LVL</text>
    <text x="56" y="228" font-family="DejaVu Sans, sans-serif" font-size="28" font-weight="600" fill="#F6F1E7">${esc(level)}</text>

    <text x="56" y="262" font-family="JetBrains Mono, monospace" font-size="13" letter-spacing="2.4" fill="#8B8F9A">REP</text>
    <text x="56" y="294" font-family="DejaVu Sans, sans-serif" font-size="28" font-weight="600" fill="#F6F1E7">+${esc(rep)}</text>

    <text x="56" y="328" font-family="JetBrains Mono, monospace" font-size="13" letter-spacing="2.4" fill="#8B8F9A">CREDITS</text>
    <text x="56" y="360" font-family="DejaVu Sans, sans-serif" font-size="28" font-weight="600" fill="#F6F1E7">${fmt(coins)}</text>

    <text x="216" y="196" font-family="JetBrains Mono, monospace" font-size="13" letter-spacing="2.4" fill="#8B8F9A">TIER</text>
    ${medallion(tier, 236, 232, 20)}
    <text x="268" y="240" font-family="DejaVu Sans, sans-serif" font-size="17" font-weight="600" fill="${t.tint}">${esc((TIER[tier] ? tier : 'free').replace('_plus', '+').toUpperCase())}</text>

    <text x="216" y="300" font-family="JetBrains Mono, monospace" font-size="13" letter-spacing="2.4" fill="#8B8F9A">RANK</text>
    <text x="216" y="332" font-family="DejaVu Sans, sans-serif" font-size="28" font-weight="600" fill="#F6F1E7">#${esc(rank)}</text>

    <!-- xp bar -->
    <rect x="${barX}" y="${barY}" width="${barW}" height="26" rx="13" fill="rgba(8,10,14,.75)" stroke="rgba(255,255,255,.18)" stroke-width="1.5"/>
    <rect x="${barX + 2}" y="${barY + 2}" width="${(barW - 4) * pct}" height="22" rx="11" fill="url(#bar)"/>
    <text x="256" y="${barY + 18}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" fill="#0A0C11" opacity=".85" font-weight="600">${esc(xp)} / ${esc(xpNext)}</text>
    <text x="256" y="${barY + 46}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" letter-spacing="2.2" fill="#8B8F9A">TOTAL XP: ${esc(xp)}</text>
    <text x="56" y="486" font-family="JetBrains Mono, monospace" font-size="10" letter-spacing="2.4" fill="#5F6470">RAQIB</text>
  </g>
</svg>`;
}

/** Fetch an avatar and inline it, because the rasteriser does not fetch URLs. */
export async function avatarDataUri(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return '';
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:${res.headers.get('content-type') || 'image/png'};base64,${buf.toString('base64')}`;
  } catch { return ''; }
}

/** Rasterise to PNG. Uses @resvg/resvg-js when it is installed. */
export async function renderProfilePng(model) {
  const svg = profileCard(model);
  try {
    const { Resvg } = await import('@resvg/resvg-js');
    const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: 512 } });
    return resvg.render().asPng();
  } catch {
    return null; // caller falls back to posting the SVG source
  }
}
