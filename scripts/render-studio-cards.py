"""Generate MONTEIR's original decorative studio-card illustrations."""
from pathlib import Path
out=Path(__file__).resolve().parents[1]/"assets"/"monteir-studio-cards"
out.mkdir(exist_ok=True,parents=True)
spec={
 "image":("#ffe9bb","#d89557","#452b22",'''
 <g transform="translate(24 9) rotate(-12 66 44)">
 <rect x="14" y="13" width="104" height="70" rx="8" fill="url(#rim)" stroke="url(#edge)" stroke-opacity=".6"/>
 <rect x="5" y="22" width="104" height="70" rx="8" fill="url(#rim)" stroke="url(#edge)" stroke-width="1.5"/>
 <rect x="11" y="28" width="92" height="58" rx="5" fill="#171c23" stroke="url(#edge)" stroke-opacity=".45"/>
 <path d="M12 73L34 50L49 65L63 48L103 74V81Q103 86 98 86H16Q12 86 12 82Z" fill="url(#face)"/>
 <path d="M13 78 34 56 48 69 63 55 95 78" fill="none" stroke="#fff1d2" stroke-opacity=".78" stroke-width="1.15"/>
 <circle cx="82" cy="43" r="7" fill="url(#edge)"/><circle cx="82" cy="43" r="11" fill="none" stroke="url(#edge)" opacity=".37"/>
 </g>'''),
 "video":("#e1f4ff","#609df2","#1d325e",'''
 <g transform="translate(24 22) rotate(-12 65 37)">
 <path d="M14 7H112Q120 7 120 15V70Q120 80 110 80H14Q7 80 7 73V14Q7 7 14 7Z" fill="url(#rim)" stroke="url(#edge)" stroke-opacity=".63"/>
 <rect x="5" y="6" width="105" height="66" rx="8" fill="url(#face)" stroke="url(#edge)" stroke-width="1.45"/>
 <rect x="11" y="23" width="93" height="32" rx="4" fill="#10223d" stroke="#c6e8ff" stroke-opacity=".43"/>
 <path d="M50 29 69 39 50 50Z" fill="url(#edge)" stroke="#d4f4ff" stroke-width=".8" stroke-linejoin="round"/>
 <path d="M14 17H100M14 61H100" fill="none" stroke="#d6edff" stroke-opacity=".87" stroke-width="3" stroke-dasharray="4.3 5.2"/>
 </g>'''),
 "voice":("#d7fff2","#38baa5","#174839",'''
 <g transform="translate(43 15)">
 <path d="M20 45v9a25 25 0 0 0 50 0v-9M45 79v10m-13 0h26" fill="none" stroke="url(#edge)" stroke-width="2.8" stroke-linecap="round"/>
 <rect x="29" y="8" width="32" height="60" rx="15" fill="url(#rim)" stroke="url(#edge)" stroke-width="1.7"/>
 <rect x="34" y="14" width="22" height="30" rx="9" fill="#092624" stroke="#d8fff1" stroke-opacity=".57"/>
 <path d="M39 21h12m-13 5h14m-14 5h14m-13 5h12" stroke="url(#edge)" stroke-width="1.4" stroke-linecap="round"/>
 <path d="M35 53h20m-16 7h12" stroke="#a3e6cf" stroke-opacity=".62" stroke-linecap="round"/>
 <path d="M4 41v13M12 33v29M78 32v30m8-22v14" fill="none" stroke="#7ee1ce" stroke-opacity=".64" stroke-width="1.6" stroke-linecap="round"/>
 </g>'''),
 "music":("#f8e6ff","#aa78ec","#37285b",'''
 <g transform="translate(37 13)">
 <ellipse cx="57" cy="84" rx="49" ry="12" fill="#09091a" opacity=".65"/>
 <circle cx="55" cy="46" r="43" fill="url(#rim)" stroke="url(#edge)" stroke-width="1.5"/>
 <circle cx="55" cy="46" r="37" fill="#211831" stroke="url(#edge)" stroke-opacity=".75"/>
 <g fill="none" stroke="url(#edge)" opacity=".33"><circle cx="55" cy="46" r="33"/><circle cx="55" cy="46" r="30"/><circle cx="55" cy="46" r="26"/><circle cx="55" cy="46" r="21"/></g>
 <path d="M29 70a35 35 0 0 0 52-2m-50-47a35 35 0 0 1 32-9" fill="none" stroke="#fff3ff" stroke-opacity=".75" stroke-linecap="round"/>
 <circle cx="55" cy="46" r="12" fill="url(#face)" stroke="url(#edge)" stroke-opacity=".7"/>
 <path d="M53 51V32L73 27V45C73 52 63 54 63 48C63 44 68 42 70 42V32L56 35V53C56 60 46 62 46 56C46 53 50 51 53 51Z" fill="url(#edge)" stroke="#fbecff" stroke-width=".6"/>
 </g>'''),
 "tools":("#fff0bc","#d7a64e","#57401c",'''
 <g transform="translate(33 13)">
 <path d="M16 28 59 9 104 29 60 52Z" fill="url(#face)" stroke="url(#edge)" stroke-width="1.45"/>
 <path d="M16 28 60 52V93L16 70Z" fill="url(#rim)" stroke="url(#edge)" stroke-width="1.45"/>
 <path d="M60 52 104 29V71L60 93Z" fill="#503813" stroke="url(#edge)" stroke-width="1.45"/>
 <path d="M33 21 78 42V56L87 52V38L42 17Z" fill="#f3cd81" opacity=".52" stroke="url(#edge)"/>
 <path d="M23 51 45 63V73L23 61Z" fill="#191a1c" stroke="url(#edge)" stroke-opacity=".8"/>
 <path d="M73 63 96 50m-23 20 17-9M20 32l35 19m6-36 35 15" fill="none" stroke="#fff0bd" stroke-opacity=".52" stroke-linecap="round"/>
 </g>'''),
 "services":("#e9efff","#8c92f1","#2e3466",'''
 <g transform="translate(27 12) rotate(9 73 47)">
 <rect x="27" y="4" width="101" height="66" rx="9" fill="url(#rim)" stroke="url(#edge)" stroke-opacity=".59"/>
 <rect x="15" y="14" width="101" height="66" rx="9" fill="url(#rim)" stroke="url(#edge)" stroke-opacity=".76"/>
 <rect x="4" y="24" width="101" height="66" rx="9" fill="url(#face)" stroke="url(#edge)" stroke-width="1.4"/>
 <rect x="9" y="29" width="91" height="56" rx="6" fill="#202c4c" stroke="#e9eaff" stroke-opacity=".48"/>
 <path d="M21 45h34m-34 7h27m-27 7h36m-36 7h17" fill="none" stroke="#cdd4ff" stroke-width="1.4" stroke-linecap="round" stroke-opacity=".84"/>
 <path d="M79 40c0 12 4 16 15 16-11 0-15 4-15 16 0-12-4-16-15-16 11 0 15-4 15-16Z" fill="url(#edge)"/>
 <circle cx="87" cy="41" r="2" fill="#eeefff"/><circle cx="70" cy="73" r="1.5" fill="#eeefff"/>
 </g>'''),
}
for name,(light,color,dark,glyph) in spec.items():
    text=f'''<svg xmlns="http://www.w3.org/2000/svg" width="176" height="116" viewBox="0 0 176 116">
<defs>
<linearGradient id="edge" x1="0" x2="1" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="{light}"/><stop offset=".35" stop-color="{color}"/><stop offset=".55" stop-color="{light}"/><stop offset="1" stop-color="{color}"/></linearGradient>
<linearGradient id="face" x1="0" x2="1" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="{color}"/><stop offset="1" stop-color="{dark}"/></linearGradient>
<linearGradient id="rim" x1="0" x2="1" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="{dark}"/><stop offset=".2" stop-color="{color}"/><stop offset=".33" stop-color="{dark}"/><stop offset="1" stop-color="#161b26"/></linearGradient>
<radialGradient id="light"><stop stop-color="{color}" stop-opacity=".36"/><stop offset="1" stop-color="{color}" stop-opacity="0"/></radialGradient>
</defs>
<ellipse cx="94" cy="55" rx="71" ry="56" fill="url(#light)"/><ellipse cx="88" cy="98" rx="49" ry="9" fill="#05090a" opacity=".44"/>
<g fill="none" stroke="{color}" stroke-width=".6" opacity=".37"><path d="M29 37V22h15m94 12h14v14m-21 56h18V91M34 79H22v-8"/><path d="M18 61H40m94-4h30" stroke-dasharray="1 3"/></g>
{glyph}
</svg>'''
    (out/(name+".svg")).write_text(text)
