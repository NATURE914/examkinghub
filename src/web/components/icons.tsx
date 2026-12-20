import { raw } from 'hono/html'

// Ported from the client's index.html so the server matches his design.
export const uiIcons = {
waec:'<path d="M4 4h12a4 4 0 014 4v12H8a4 4 0 01-4-4z"/><path d="M8 9h8M8 13h5"/>',
neco:'<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11.500V16c0 1.500 2.200 3 5 3s5-1.500 5-3v-4.500"/>',
jamb:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
reg:'<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h9"/>',
book:'<path d="M4 5c4-2 8-2 8 0v14c0-2-4-2-8 0zM20 5c-4-2-8-2-8 0v14c0-2 4-2 8 0z"/>',
bell:'<path d="M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 004 0"/>',
shield:'<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
heart:'<path d="M12 21s-8-5-8-11a4.500 4.500 0 018-2.500A4.500 4.500 0 0120 10c0 6-8 11-8 11z"/>',
key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
midnight:'<path d="M20 14.500A8 8 0 019.500 4a8 8 0 1010.500 10.500z"/>',
bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 00-4 10.500c.700.700 1 1.500 1 2.500h6c0-1 .3-1.800 1-2.500A6 6 0 0012 3z"/>'} as const

export const subjectIcons: Record<string, string> = {
Mathematics:'<path d="M5 12h14M12 5v14"/><path d="M6 19l12-14" opacity=".4"/>',
'English Language':'<path d="M4 19V6a2 2 0 012-2h9l5 5v10a2 2 0 01-2 2H6a2 2 0 01-2-2z"/><path d="M8 13h8M8 17h5"/>',
Biology:'<path d="M8 3c0 6 8 6 8 12s-8 6-8 6M16 3c0 6-8 6-8 12"/><path d="M9 8h6M9 16h6"/>',
Chemistry:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3"/>',
Physics:'<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="9" ry="4"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(60 12 12)"/>',
Government:'<path d="M4 10l8-6 8 6M5 10v9M19 10v9M9 10v9M15 10v9M3 19h18"/>',
Economics:'<path d="M4 18l5-6 4 4 7-9"/><path d="M14 7h6v6"/>',
Literature:'<path d="M4 5c4-2 8-2 8 0v14c0-2-4-2-8 0zM20 5c-4-2-8-2-8 0v14c0-2 4-2 8 0z"/>',
'Further Mathematics':'<path d="M5 6h14L10 12l9 6H5"/>',
'Agricultural Science':'<path d="M12 21V9M12 9c0-3 2-5 6-5 0 4-2 6-6 5zM12 13c0-3-2-5-6-5 0 4 2 6 6 5z"/>',
'Civic Education':'<circle cx="12" cy="8" r="3"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/>',
Commerce:'<path d="M4 7h16l-1.5 11a2 2 0 01-2 2h-9a2 2 0 01-2-2zM9 7a3 3 0 016 0"/>',
'Financial Accounting':'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M8 16h2M12 16h2"/>',
Geography:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
History:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
'Christian Religious Studies':'<path d="M12 3v18M7 8h10"/>',
'Islamic Studies':'<path d="M16 4a8 8 0 100 16 6.5 6.5 0 010-16z"/>',
'Computer Studies':'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
'Data Processing':'<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3 3 7 3s7-1.3 7-3v-6"/>',
'Nigerian Languages':'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8"/>',
'Technical Drawing':'<path d="M3 21l4-1L20 7a2.8 2.8 0 00-4-4L3 16z"/>',
'Food and Nutrition':'<path d="M7 3v8a3 3 0 006 0V3M10 3v18M17 3c-2 2-2 8 0 10v8"/>',
'Visual Art':'<path d="M12 3a9 9 0 000 18c1.5 0 2-1 2-2s-1-1.5 0-2.5 2-.5 4-1A9 9 0 0012 3z"/><circle cx="8" cy="11" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16" cy="11" r="1"/>',
Marketing:'<path d="M3 11v2l13 5V6zM16 9a3 3 0 010 6"/>'}

export function Icon({ paths, class: className = 'ico' }: { paths: string; class?: string }) {
  return <span class={className}><svg viewBox="0 0 24 24" aria-hidden="true">{raw(paths)}</svg></span>
}
