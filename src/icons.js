const paths={
  home:'<path d="m3 10 9-7 9 7M5.5 9v11h5v-6h3v6h5V9"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m2.7-11q6.8 7 0 14"/>',
  mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.6 1.6m10.8 10.8L19 19M5 19l1.6-1.6M17.4 6.6 19 5"/>',
  moon:'<path d="M20.8 15A9.2 9.2 0 0 1 9 3a9.2 9.2 0 1 0 11.8 12Z"/><path d="m17 3 .9 2.5L20.5 6l-2.6.7L17 9l-.8-2.3-2.7-.7 2.7-.5z"/>',
  ornaments:'<circle cx="12" cy="14.8" r="6.6"/><path d="M9.4 8.6V6h5.2v2.6M11 6V3.9a1.4 1.4 0 0 1 2.8 0M7.7 13.1q.4-2 2.2-2.6"/>',
  lights:'<path d="M2 5q10 7 20 0M6 7v3m6-1v5m6-7v3"/><ellipse cx="6" cy="12" rx="1.7" ry="2.6"/><ellipse cx="12" cy="16" rx="1.7" ry="2.6"/><ellipse cx="18" cy="12" rx="1.7" ry="2.6"/>',
  garlands:'<path d="M3 20 21 3M7 16q-6 0-4-6 5 0 4 6Zm4-4q-5-3-3-8 5 3 3 8Zm1-1q1 6 7 3-1-4-7-3Zm4-4q3 3 6-1-2-3-6 1Z"/>',
  snow:'<path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l3.7-.5L7 6m10 12-.7-3.5L20 14M4 14l3.7.5L7 18m10-12-.7 3.5L20 10"/>',
  toppers:'<path d="m12 2 2.9 6.3 6.9 1-5.1 4.9 1.2 6.9-5.9-3.4-6 3.4 1.2-6.9-5-4.9 6.8-1z"/>',
  props:'<path d="M3 9h18v4H3zm2 4v8h14v-8m-7-4v12"/><path d="M12 9C2 10 5 0 10 5zm0 0c10 1 7-9 2-4z"/>',
  paint:'<path d="m8 14 10-11q2-2 3 1L11 16M8 13q-4-1-4 3t-2 4q8 1 9-4z"/>',
  undo:'<path d="m8 5-5 5 5 4M4 10h9a6 6 0 0 1 0 12" transform="translate(0 -2)"/>',
  redo:'<g transform="translate(24 0) scale(-1 1)"><path d="m8 3-5 5 5 4M4 8h9a6 6 0 0 1 0 12"/></g>',
  delete:'<path d="M4 6h16M9 6V3h6v3M6 7l1 14h10l1-14M10 10v7m4-7v7"/>',
  confirm:'<path d="m4 12 5 5L20 6"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>',
  rotate:'<path d="M19 9a8 8 0 1 0 0 7M19 3v6h-6"/>', duplicate:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V3H3v13h5"/>',
  colour:'<path d="M12 2C10 6 5 11 5 15a7 7 0 1 0 14 0c0-4-5-9-7-13Z"/><path d="M8 15q0 3 3 4"/>',
  size:'<path d="M10 4H4v6m10 10h6v-6M4 4l6 6m10 10-6-6"/>',
  enter:'<path d="m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2Z"/><circle cx="12" cy="12" r="1.2"/>',
  skip:'<path d="m5 5 10 7-10 7zm13 0v14"/>'
};
export const icon=id=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">'+paths[id]+'</svg>';
