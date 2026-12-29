const svg = (body, box = 24) => `<svg class="icon" viewBox="0 0 ${box} ${box}" aria-hidden="true">${body}</svg>`;
const line = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

export const icons = {
  start: svg(`<path d="M21 12H5M11 5l-7 7 7 7" ${line} stroke-width="3"/>`),
  bank: svg('<path d="M12 2l10 6v2H2V8zM4 12h3v6H4zM10.500 12h3v6h-3zM17 12h3v6h-3zM2 20h20v2H2z" fill="currentColor"/>'),
  casino: svg('<path d="M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" fill="currentColor"/><g fill="#fff"><circle cx="8" cy="8" r="1.900"/><circle cx="16" cy="8" r="1.900"/><circle cx="12" cy="12" r="1.900"/><circle cx="8" cy="16" r="1.900"/><circle cx="16" cy="16" r="1.900"/></g>'),
  gocasino: svg(`<path d="M3 17c2-9 10-11 15-6M18 4v7h-7" ${line} stroke-width="3"/>`),
  parking: svg('<path d="M12 2c5 0 8 4 8 8s-3 6-6.500 6.500V22h-3v-5.500C7 16 4 14 4 10s3-8 8-8z" fill="currentColor"/>'),
  station: svg('<path d="M7 2h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3l2 4h-2.500l-1.500-3H9l-1.500 3H5l2-4a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3z" fill="currentColor"/><path d="M7 5h10v6H7z" fill="#fff"/><circle cx="8.500" cy="14.500" r="1.300" fill="#fff"/><circle cx="15.500" cy="14.500" r="1.300" fill="#fff"/>'),
  mill: svg(`<path d="M9.500 22L11 12h2l1.500 10z" fill="currentColor"/><path d="M12 10L5 3M12 10l7-7M12 10l-7 7M12 10l7 7" ${line} stroke-width="2.600"/>`),
  drop: svg('<path d="M12 2c5 6 7 9 7 13a7 7 0 0 1-14 0c0-4 2-7 7-13z" fill="currentColor"/>'),
  tax: svg(`<path d="M5 2h14v20l-3.500-2L12 22l-3.500-2L5 22zM9 8h6M9 12h6" ${line}/>`),
  house: '<svg class="bld" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1l5 4.500V11H1V5.500z" fill="#1f7a45" stroke="#fff" stroke-width=".9"/></svg>',
  hotel: '<svg class="bld hotel" viewBox="0 0 20 12" aria-hidden="true"><path d="M1 11V4l3-3h12l3 3v7z" fill="#c3271f" stroke="#fff" stroke-width=".9"/><path d="M5 6h2M9 6h2M13 6h2" stroke="#fff"/></svg>',
  boat: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.500" fill="#ff6b4a" stroke="#fff" stroke-width="3"/><path d="M19 8v17H9zM22 11l8 14h-8z" fill="#fff"/><path d="M8 27h24c-1 4-4 6-7 6H15c-4 0-6-2-7-6z" fill="#14282d"/></svg>',
};

const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
export const dieFace = (n) => `<svg class="die" viewBox="0 0 40 40" role="img" aria-label="${n}"><rect x="1.500" y="1.500" width="37" height="37" rx="8" fill="#fff" stroke="#14282d" stroke-width="2"/>${
  PIPS[n].map((p) => `<circle cx="${10 + ((p - 1) % 3) * 10}" cy="${10 + Math.floor((p - 1) / 3) * 10}" r="3.600" fill="#14282d"/>`).join('')}</svg>`;
