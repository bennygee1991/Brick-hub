/** Drawn pictures for Bible Quest's doors and cards (no emoji, no copied art). */

const INK = '#2F3B52';

/** Coloured pencils lying on a half-coloured picture of a sheep in a meadow. */
export const PENCILS_ART = `<svg viewBox="0 0 200 220" class="door-art" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <rect x="22" y="20" width="156" height="128" rx="10" fill="#fff" stroke="${INK}" stroke-width="5"/>
  <path d="M27 104Q70 86 110 100T173 96V143H27z" fill="#9BDB6F" stroke="${INK}" stroke-width="4"/>
  <circle cx="148" cy="48" r="14" fill="#FFD84D" stroke="${INK}" stroke-width="4"/>
  <path d="M60 92a14 10 0 0 1 8-16a12 9 0 0 1 20-2a12 9 0 0 1 18 6a10 10 0 0 1-4 16z" fill="#fff" stroke="${INK}" stroke-width="4"/>
  <ellipse cx="108" cy="80" rx="8" ry="10" fill="#fff" stroke="${INK}" stroke-width="4"/>
  <path d="M72 96v12M96 96v12" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
  <g transform="rotate(-28 100 178)">
    <rect x="30" y="160" width="110" height="18" rx="3" fill="#E5484D" stroke="${INK}" stroke-width="4"/>
    <path d="M140 160l22 9-22 9z" fill="#F6D2B0" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M155 166l7 3-7 3z" fill="#E5484D"/>
  </g>
  <g transform="rotate(-12 100 196)">
    <rect x="40" y="186" width="110" height="18" rx="3" fill="#3B6FE0" stroke="${INK}" stroke-width="4"/>
    <path d="M150 186l22 9-22 9z" fill="#F6D2B0" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M165 192l7 3-7 3z" fill="#3B6FE0"/>
  </g>
  <g transform="rotate(8 100 206)">
    <rect x="44" y="198" width="104" height="17" rx="3" fill="#FFD84D" stroke="${INK}" stroke-width="4"/>
    <path d="M148 198l21 8.5-21 8.5z" fill="#F6D2B0" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  </g>
</svg>`;

/** The Bible Quest door on the home screen: an open book with a picture and pencils. */
export const BIBLE_QUEST_ART = `<svg viewBox="0 0 200 220" class="door-art" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <path d="M14 58Q56 40 100 60Q144 40 186 58V176Q144 160 100 178Q56 160 14 176z" fill="#8B5CF6" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M22 54Q60 38 100 56V168Q60 152 22 166z" fill="#FFF9EE" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M178 54Q140 38 100 56V168Q140 152 178 166z" fill="#FFF9EE" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
  <circle cx="58" cy="82" r="11" fill="#FFD84D" stroke="${INK}" stroke-width="4"/>
  <path d="M28 140Q48 116 66 128T96 122V156Q60 146 28 156z" fill="#9BDB6F" stroke="${INK}" stroke-width="4"/>
  <path d="M40 122a8 6 0 0 1 6-10a8 6 0 0 1 14 0a7 6 0 0 1 4 10z" fill="#fff" stroke="${INK}" stroke-width="3.5"/>
  <path d="M112 74Q140 64 166 72M112 92Q140 82 166 90M112 110Q140 100 166 108" fill="none" stroke="#B7C3D6" stroke-width="5" stroke-linecap="round"/>
  <path d="M132 150c0-10 14-10 14 0 0-10 14-10 14 0 0 10-14 18-14 18s-14-8-14-18z" fill="#F2729B" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  <g transform="rotate(-30 120 196)">
    <rect x="60" y="186" width="96" height="16" rx="3" fill="#E5484D" stroke="${INK}" stroke-width="4"/>
    <path d="M156 186l20 8-20 8z" fill="#F6D2B0" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  </g>
  <g transform="rotate(-6 110 206)">
    <rect x="50" y="198" width="96" height="16" rx="3" fill="#3B6FE0" stroke="${INK}" stroke-width="4"/>
    <path d="M146 198l20 8-20 8z" fill="#F6D2B0" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  </g>
</svg>`;

/** A frame of finished pictures, for My pictures. */
export const GALLERY_ART = `<svg viewBox="0 0 200 220" class="door-art" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <rect x="18" y="30" width="110" height="90" rx="8" fill="#C9A26B" stroke="${INK}" stroke-width="5"/>
  <rect x="30" y="42" width="86" height="66" fill="#BFE6FF" stroke="${INK}" stroke-width="4"/>
  <path d="M30 92Q60 78 84 90T116 86V108H30z" fill="#7BC74D" stroke="${INK}" stroke-width="3.5"/>
  <circle cx="98" cy="58" r="8" fill="#FFD84D" stroke="${INK}" stroke-width="3.5"/>
  <rect x="74" y="104" width="110" height="90" rx="8" fill="#C9A26B" stroke="${INK}" stroke-width="5"/>
  <rect x="86" y="116" width="86" height="66" fill="#FFF3D6" stroke="${INK}" stroke-width="4"/>
  <path d="M120 170c-10-8-18-14-18-22a9 9 0 0 1 18-2a9 9 0 0 1 18 2c0 8-8 14-18 22z" fill="#F2729B" stroke="${INK}" stroke-width="3.5"/>
  <path d="M146 126l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#FFD84D" stroke="${INK}" stroke-width="3"/>
</svg>`;
