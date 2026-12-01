// src/utils/constants.js
// ── Design tokens & shared style helpers used across all page components ───────

// ── Colour palette ────────────────────────────────────────────────────────────
export const C = {
  accent:      'var(--primary)',
  accentSoft:  'var(--primary-soft)',
  accentBorder:'var(--primary)',
  red:         'var(--danger)',
  redSoft:     'var(--danger-soft)',
  amber:       'var(--warning)',
  amberSoft:   'var(--warning-soft)',
  blue:        'var(--primary)',
  blueSoft:    'var(--primary-soft)',
  pink:        '#ec4899',
  pinkSoft:    'rgba(236,72,153,.08)',
  text:        'var(--text)',
  muted:       'var(--text-muted)',
  faint:       'var(--text-muted)',
  border:      'var(--border)',
  elevated:    'var(--surface-elevated)',
  surface:     'var(--surface)',
  bg:          'var(--background)',
};

// ── Shared style objects & helpers ────────────────────────────────────────────
export const S = {
  // Card container
  card: {
    background: C.surface,
    borderRadius: 14,
    padding: '16px 16px',
    border: '1px solid ' + C.border,
    boxShadow: '0 1px 6px rgba(0,0,0,.06)',
    marginBottom: 14,
  },

  // Section heading
  h1: {
    fontSize: 20,
    fontWeight: 800,
    color: C.text,
    letterSpacing: -0.3,
  },

  // Sub-heading / caption
  sub: {
    fontSize: 12,
    color: C.faint,
    marginTop: 2,
  },

  // Form label
  lbl: {
    display: 'block',
    fontSize: 11,
    fontWeight: 600,
    color: C.muted,
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },

  // Text / select input
  inp: {
    width: '100%',
    padding: '8px 10px',
    borderRadius: 8,
    border: '1px solid ' + C.border,
    fontSize: 13,
    background: C.surface,
    color: C.text,
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  },

  // Button factory — pass an optional background colour (defaults to primary blue)
  btn: (bg = C.accent, color = 'var(--primary-text)') => ({
    padding: '8px 16px',
    borderRadius: 9,
    border: 'none',
    background: bg,
    color,
    fontWeight: 700,
    fontSize: 13,
    cursor: 'pointer',
    fontFamily: 'inherit',
    whiteSpace: 'nowrap',
  }),

  // Small badge / pill
  badge: (bg = C.border, color = C.text) => ({
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: 20,
    fontSize: 11,
    fontWeight: 700,
    background: bg,
    color,
  }),
  tab: (active) => ({ flex: 1, padding: "7px 10px", border: "none", borderRadius: 8, background: active ? C.accent : "transparent", color: active ? "var(--primary-text)" : C.muted, fontWeight: active ? 700 : 500, fontSize: 12, cursor: "pointer", fontFamily: "inherit", textTransform: "capitalize", transition: "all .18s", letterSpacing: 0.1 }),
};
