const paths = {
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10M9 20v-6h6v6"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5z"/>',
  chart: '<path d="M4 20V10m6 10V4m6 10v6m4-12v12"/><path d="M2 20h20"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 10h18M8 14h.01m4 0h.01m4 0h.01M8 17h.01m4 0h.01"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  flame: '<path d="M12 22c4 0 7-2.8 7-7 0-3.4-2-6.3-5.7-10.8.1 3-1.3 4.7-2.5 5.5.2-3.8-2-6.1-3.1-7.7.2 4-2.7 6.8-2.7 11.5C5 18.5 8 22 12 22Z"/><path d="M9.5 17.5c0 2 1.2 3.5 2.7 3.5s2.8-1.3 2.8-3.2c0-1.6-1-2.7-2.2-4.3-.2 1.5-1 2.2-1.6 2.7-.2-1-.7-1.7-1-2.1-.2 1.4-.7 2.1-.7 3.4Z"/>',
  arrowRight: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
  arrowUpRight: '<path d="M7 17 17 7M7 7h10v10"/>',
  chevronLeft: '<path d="m15 18-6-6 6-6"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  xCircle: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',
  bookmark: '<path d="M6 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18l-6-4-6 4z"/>',
  sparkles: '<path d="m12 3 1.4 4.2L18 9l-4.6 1.8L12 15l-1.4-4.2L6 9l4.6-1.8zM19 15l.7 2.3L22 18.5l-2.3 1.2L19 22l-.7-2.3-2.3-1.2 2.3-1.2zM5 2l.7 2.3L8 5.5 5.7 6.7 5 9l-.7-2.3L2 5.5l2.3-1.2z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  send: '<path d="m22 2-7 20-4-9-9-4zM22 2 11 13"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  brain: '<path d="M9.5 4.5A3 3 0 0 0 4 6a3 3 0 0 0 .4 1.5A3.5 3.5 0 0 0 3 14a4 4 0 0 0 4 5c.5 1.2 1.5 2 2.5 2V4.5ZM14.5 4.5A3 3 0 0 1 20 6a3 3 0 0 1-.4 1.5A3.5 3.5 0 0 1 21 14a4 4 0 0 1-4 5c-.5 1.2-1.5 2-2.5 2V4.5Z"/><path d="M7 9a3 3 0 0 0 2.5 1.4M17 9a3 3 0 0 1-2.5 1.4M7 16a3 3 0 0 1 2.5-1.5M17 16a3 3 0 0 0-2.5-1.5"/>',
  trend: '<path d="m3 17 6-6 4 4 8-9"/><path d="M15 6h6v6"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="m8.5 13-1.5 9 5-3 5 3-1.5-9"/>',
  play: '<path d="m8 5 11 7-11 7z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6"/>',
  bulb: '<path d="M9 18h6m-5 3h4M8.5 15.5A7 7 0 1 1 15.5 15.5c-.7.5-.5 1.5-.5 1.5H9s.2-1-.5-1.5Z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-5"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  rotate: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 8A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 11.9-2"/>',
  more: '<circle cx="5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none"/>',
  filter: '<path d="M4 5h16l-6 7v6l-4 2v-8z"/>',
  source: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8m-8 4h5"/>',
  minus: '<path d="M5 12h14"/>',
};

export function icon(name, size = 20, className = '') {
  return `<svg class="icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.sparkles}</svg>`;
}

export function teacherAvatar(id = 'default') {
  return `<svg class="teacher-avatar" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="小津老师虚拟形象">
    <defs>
      <linearGradient id="bg-${id}" x1="12" y1="5" x2="107" y2="117" gradientUnits="userSpaceOnUse"><stop stop-color="#DDF8F0"/><stop offset=".55" stop-color="#D8ECFF"/><stop offset="1" stop-color="#FFE8D4"/></linearGradient>
      <linearGradient id="coat-${id}" x1="41" y1="74" x2="81" y2="117" gradientUnits="userSpaceOnUse"><stop stop-color="#2C9187"/><stop offset="1" stop-color="#17655F"/></linearGradient>
      <linearGradient id="hair-${id}" x1="36" y1="22" x2="82" y2="84" gradientUnits="userSpaceOnUse"><stop stop-color="#294B50"/><stop offset="1" stop-color="#173238"/></linearGradient>
    </defs>
    <circle cx="60" cy="60" r="57" fill="url(#bg-${id})"/>
    <circle cx="19" cy="34" r="8" fill="white" fill-opacity=".55"/><circle cx="101" cy="26" r="4" fill="white" fill-opacity=".8"/>
    <path d="M28 119c2-25 14-39 32-39s31 14 33 39H28Z" fill="url(#coat-${id})"/>
    <path d="m48 79 12 13 12-13-4-9H52l-4 9Z" fill="#FFF9F3"/>
    <path d="M52 69h16v15c-4 5-12 5-16 0V69Z" fill="#F2C5A9"/>
    <path d="M31 55c0-25 11-39 30-39 20 0 31 15 31 39v20c-1 8-8 12-13 11H42c-8 0-12-6-12-13V55Z" fill="url(#hair-${id})"/>
    <path d="M38 48c0-17 9-25 23-25 16 0 24 10 24 26v14c0 16-11 25-24 25-14 0-24-10-24-25V48Z" fill="#F8D4BA"/>
    <path d="M36 51c5-3 9-10 11-20 7 10 20 15 38 14-1-17-10-26-25-26-16 0-25 11-25 29l1 3Z" fill="url(#hair-${id})"/>
    <path d="M39 49c-5-2-8 1-7 7 1 5 4 8 8 7M83 49c5-2 8 1 7 7-1 5-4 8-8 7" fill="#F8D4BA"/>
    <g class="avatar-eyes" stroke="#263F44" stroke-width="2.4" stroke-linecap="round"><path d="M47 54h5M69 54h5"/></g>
    <path d="M56 63c3 3 7 3 10 0" stroke="#C27F70" stroke-width="2" stroke-linecap="round"/>
    <path d="M45 47c2-1 5-1 7 0M68 47c2-1 5-1 7 0" stroke="#385158" stroke-width="1.7" stroke-linecap="round"/>
    <circle cx="43" cy="61" r="4" fill="#F2AFA2" fill-opacity=".35"/><circle cx="79" cy="61" r="4" fill="#F2AFA2" fill-opacity=".35"/>
    <path d="M50 83 60 93 49 101l-5-19M70 83 60 93l11 8 5-19" fill="#F9FFFD"/>
    <path d="M60 94v24" stroke="#D1F0E7" stroke-width="2"/>
    <path d="M73 99h22v17H73c-3 0-5-2-5-5v-7c0-3 2-5 5-5Z" fill="#FFFDF8"/><path d="M76 104h13m-13 4h10" stroke="#E1B58C" stroke-width="1.5" stroke-linecap="round"/>
    <path d="m92 82 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" fill="#FFF5B8"/>
  </svg>`;
}
