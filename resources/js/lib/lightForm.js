// Light-theme classes for the teacher's form pages (Materials, Generate) while they work on an Aurora Business
// course (AuroraBusiness.md §4: white cards, indigo text, one coral accent, no glass). The dark classes stay
// written out in each page, so Lights / Glow / Radiant keep exactly the look they had.
export const LF = {
    title:   'font-display text-3xl font-bold text-ui-ink',
    sub:     'text-ui-muted mt-1 text-sm',
    label:   'text-sm font-medium text-ui-ink',
    hint:    'text-ui-faint font-normal ml-1',
    note:    'text-xs text-ui-faint',
    input:   'w-full bg-white border border-ui-line rounded-xl px-4 py-2.5 text-sm text-ui-ink placeholder-[#8A93A3] focus:outline-none focus:ring-2 focus:ring-[color:var(--tone)]/35 focus:border-[color:var(--tone)] transition-colors',
    card:    'ui-card border rounded-2xl p-6',
    chip:    'bg-white border-ui-line text-ui-ink hover:bg-[#F1F2F5]',
    chipOn:  'bg-[color:var(--tone-soft)] border-[color:var(--tone)] text-[color:var(--tone-ink)] ring-2 ring-[color:var(--tone)]/25',
    fillOn:  'bg-[color:var(--tone-soft)] border-[color:var(--tone)] text-[color:var(--tone-ink)] font-semibold',
    primary: 'bg-[color:var(--tone)] hover:bg-[color:var(--tone-hover)] disabled:bg-[color:var(--tone)]/40 disabled:cursor-not-allowed text-white',
    error:   'rounded-xl bg-ui-danger-bg border border-ui-danger-line px-4 py-3 text-sm text-ui-danger',
    banner:  'bg-[color:var(--tone-soft)] border border-[#F5C4AE] text-[color:var(--tone-ink)]',
    option:  'bg-white text-[#271D62]',
    spin:    'text-[color:var(--tone)]',
    spinText: 'text-ui-muted',
};
