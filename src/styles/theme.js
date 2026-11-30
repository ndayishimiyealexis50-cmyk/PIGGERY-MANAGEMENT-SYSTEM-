// src/styles/theme.js
// Replaces: §8 INLINE STYLE CONSTANTS (C = colors, S = style objects) in index.html
//
// Usage in any module:
//   import { C, S } from '../styles/theme';

// ── Color tokens ──────────────────────────────────────────────────
export const C = {
  base:        'var(--background)',
  surface:     'var(--surface)',
  card:        'var(--surface)',
  elevated:    'var(--surface-elevated)',
  border:      'var(--border)',
  borderSoft:  '#eaf0ea',
  accent:      'var(--primary)',
  accentSoft:  'var(--primary-soft)',
  text:        'var(--text)',
  muted:       'var(--text-muted)',
  faint:       'var(--text-muted)',
  red:         '#dc2626',
  amber:       '#d97706',
  blue:        '#2563eb',
  purple:      '#7c3aed',
  pink:        '#db2777',
};

// ── Style object map ──────────────────────────────────────────────
// Functions (nb, btn, tab) accept an active/color argument and
// return a plain object — identical call signature to the original.
export const S = {
  app: {
    fontFamily: "'Plus Jakarta Sans',system-ui,sans-serif",
    background: 'var(--background)',
    minHeight: '100vh',
    display: 'flex',
    color: C.text,
    backgroundImage:
      'radial-gradient(ellipse 90% 50% at 50% -8%,rgba(22,163,74,.07) 0%,transparent 60%),' +
      'radial-gradient(ellipse 50% 30% at 90% 80%,rgba(22,163,74,.03) 0%,transparent 70%)',
  },
  side: {
    width: 238,
    background: 'linear-gradient(175deg,#071510 0%,#0c1f13 40%,#0f2516 100%)',
    borderRight: '1px solid rgba(74,222,128,.08)',
    padding: '0',
    display: 'flex',
    flexDirection: 'column',
    flexShrink: 0,
    boxShadow: '6px 0 32px rgba(0,0,0,.28),1px 0 0 rgba(74,222,128,.07)',
    overflowY: 'auto',
  },
  /** Sidebar nav button style. Pass `true` for the active state. */
  nb: (active) => ({
    display: 'flex', alignItems: 'center', gap: 8,
    width: '100%', textAlign: 'left',
    padding: '9px 16px 9px 20px',
    background: active ? 'rgba(74,222,128,.14)' : 'transparent',
    border: 'none',
    color: active ? '#c8f0d4' : 'rgba(255,255,255,.72)',
    fontSize: 12.5, cursor: 'pointer',
    borderLeft: active ? '3px solid #4ade80' : '3px solid transparent',
    marginBottom: 1,
    transition: 'all .16s cubic-bezier(.22,1,.36,1)',
    fontFamily: 'inherit',
    fontWeight: active ? 650 : 420,
    letterSpacing: active ? 0.1 : 0,
    borderRadius: '0 10px 10px 0',
  }),
  main: {
    flex: 1, padding: '22px 22px 22px 24px',
    overflowY: 'auto', background: 'transparent',
    minWidth: 0, maxWidth: 900,
  },
  card: {
    background: C.surface,
    border: '1px solid ' + C.border,
    borderRadius: 16, padding: 20, marginBottom: 14,
    boxShadow: '0 1px 3px rgba(0,0,0,.04),0 4px 16px rgba(0,0,0,.05)',
    transition: 'box-shadow .2s,border-color .2s',
  },
  aiCard: {
    background: 'linear-gradient(135deg,#f0fdf4 0%,#fafffe 100%)',
    border: '1px solid rgba(22,163,74,.22)',
    borderRadius: 14, padding: 18, marginBottom: 14,
    boxShadow: '0 2px 12px rgba(22,163,74,.07)',
  },
  h1: { fontSize: 22, fontWeight: 800, color: C.text, marginBottom: 4, letterSpacing: -0.4 },
  sub: { fontSize: 13, color: C.muted, marginBottom: 18, lineHeight: 1.5 },
  g4: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 18 },
  g3: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginBottom: 18 },
  g2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 },
  stat: {
    background: C.surface, border: '1px solid ' + C.border,
    borderRadius: 13, padding: '16px 16px 14px',
    boxShadow: '0 1px 4px rgba(0,0,0,.05),0 2px 8px rgba(0,0,0,.04)',
  },
  sl: {
    fontSize: 10, color: C.faint, marginBottom: 5,
    textTransform: 'uppercase', letterSpacing: 0.9, fontWeight: 700,
  },
  sv: { fontSize: 22, fontWeight: 800, color: C.accent, letterSpacing: -0.3 },
  /** Primary button. Pass a hex/rgb string to override the background colour. */
  btn: (bg) => ({
    padding: '8px 16px', borderRadius: 9, border: 'none',
    background: bg || C.accent, color: '#fff',
    fontWeight: 700, fontSize: 13, cursor: 'pointer',
    fontFamily: 'inherit',
    transition: 'opacity .15s,transform .12s,box-shadow .15s',
    marginRight: 7,
    boxShadow: '0 2px 6px rgba(0,0,0,.12)',
    letterSpacing: 0.1,
  }),
  inp: {
    background: '#fff', border: '1.5px solid ' + C.border, color: C.text,
    borderRadius: 9, padding: '9px 12px', width: '100%', fontSize: 13,
    fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box',
    transition: 'border-color .2s,box-shadow .2s',
  },
  lbl: {
    fontSize: 10.5, color: C.faint, textTransform: 'uppercase',
    display: 'block', marginBottom: 5, letterSpacing: 0.8, fontWeight: 700,
  },
  row: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '10px 14px', background: C.elevated, borderRadius: 9,
    marginBottom: 5, fontSize: 13,
    border: '1px solid ' + C.border,
    transition: 'background .18s,box-shadow .18s',
  },
  ui: { marginTop: 'auto', padding: '14px 16px', borderTop: '1px solid rgba(255,255,255,.09)' },
  loader: {
    display: 'inline-block', width: 13, height: 13,
    border: '2px solid rgba(22,163,74,.18)',
    borderTop: '2px solid ' + C.accent,
    borderRadius: '50%',
  },
  /** Tab button. Pass `true` for the active state. */
  tab: (active) => ({
    flex: 1, padding: '7px 10px', border: 'none', borderRadius: 8,
    background: active ? C.accent : 'transparent',
    color: active ? '#fff' : C.muted,
    fontWeight: active ? 700 : 500, fontSize: 12,
    cursor: 'pointer', fontFamily: 'inherit',
    textTransform: 'capitalize',
    transition: 'all .18s', letterSpacing: 0.1,
  }),
};
