/** Flat pictures of the hats, for the shop's buttons. */
const L = 'stroke="#23324A" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
const PICS: Record<string, string> = {
  propeller: `<path d="M12 46a20 20 0 0 1 40 0z" fill="#E5484D" ${L}/><path d="M25 46a7 20 0 0 1 14 0z" fill="#FFD84D" ${L}/><path d="M12 46h-2q0 5 6 5h32q6 0 6-5z" fill="#E5484D" ${L}/><path d="M32 26v-9" ${L}/><path d="M32 17q-18-9-20 0 2 7 20 0z" fill="#7BC74D" ${L}/><path d="M32 17q18-9 20 0-2 7-20 0z" fill="#3BA7E8" ${L}/>`,
  straw: `<ellipse cx="32" cy="42" rx="27" ry="9" fill="#FFF1A8" ${L}/><path d="M17 40q0-24 15-24t15 24q-15 6-30 0z" fill="#FFF1A8" ${L}/><path d="M17 40q0-4 .6-8 14 5 28.800 0 .6 4 .6 8-15 6-30 0z" fill="#E5484D" ${L}/>`,
  chef: `<path d="M18 34a11 11 0 0 1 3-20 13 13 0 0 1 22 0 11 11 0 0 1 3 20v16H18z" fill="#FFFFFF" ${L}/><path d="M18 42h28" ${L}/>`,
  flowers: `<path d="M8 38q24 16 48 0" fill="none" stroke="#5DB143" stroke-width="7" stroke-linecap="round"/>${[[12, 38, '#F2729B'], [25, 44, '#FFD84D'], [39, 44, '#C9A7FF'], [52, 38, '#E5484D']].map(([x, y, c]) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-6" r="4.600" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="3.600" fill="#FFF8EC"/></g>`).join('')}`,
  explorer: `<ellipse cx="32" cy="44" rx="28" ry="8" fill="#A86B3C" ${L}/><path d="M17 42l4-22q11-7 22 0l4 22q-15 6-30 0z" fill="#D9A066" ${L}/><path d="M17 42l1.400-8q13 5 27.200 0L47 42q-15 6-30 0z" fill="#2EC4B6" ${L}/>`,
  bobble: `<path d="M13 44q0-26 19-26t19 26z" fill="#E5484D" ${L}/><path d="M15 34q17 6 34 0" stroke="#FFF8EC" stroke-width="5" fill="none"/><rect x="9" y="42" width="46" height="11" rx="5" fill="#FFF8EC" ${L}/><circle cx="32" cy="14" r="7.500" fill="#FFF8EC" ${L}/>`,
  crown: `<path d="M12 48V22l10 10 10-16 10 16 10-10v26z" fill="#FFD84D" ${L}/><circle cx="12" cy="20" r="4" fill="#E5484D" ${L}/><circle cx="32" cy="14" r="4" fill="#2EC4B6" ${L}/><circle cx="52" cy="20" r="4" fill="#F2729B" ${L}/>`,
  cone: `<path d="M27 8h10l11 40H16z" fill="#F5A524" ${L}/><path d="M23.500 21h17l3 10h-23z" fill="#FFFFFF" ${L}/><rect x="8" y="46" width="48" height="9" rx="4" fill="#F5A524" ${L}/>`,
  none: `<rect x="12" y="20" width="40" height="32" rx="12" fill="#3BA7E8" ${L}/><rect x="18" y="27" width="28" height="18" rx="8" fill="#23324A"/><ellipse cx="26" cy="36" rx="3" ry="4" fill="#7DD3FC"/><ellipse cx="38" cy="36" rx="3" ry="4" fill="#7DD3FC"/><path d="M32 20v-7" ${L}/><circle cx="32" cy="11" r="4" fill="#FFD84D" ${L}/>`,
};
export const hatIcon = (id: string) => `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg">${PICS[id] ?? PICS.none}</svg>`;
