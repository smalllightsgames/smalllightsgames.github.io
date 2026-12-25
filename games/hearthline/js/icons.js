/* Small drawings: goods, buttons and faces. All of them are plain SVG written by hand. */
const I={
  /* goods */
  food:'<path d="M3 11h18c0 5-3.6 8.5-9 8.500S3 16 3 11z" fill="#b5442f"/><path d="M3 11h18v1.900H3z" fill="#7f2b20"/><path d="M8 8.600c-1.2-1.5 1.2-2.2 0-3.900M12 8.600c-1.2-1.5 1.2-2.2 0-3.900M16 8.600c-1.2-1.5 1.2-2.2 0-3.9" fill="none" stroke="#8d99ab" stroke-width="1.7" stroke-linecap="round"/>',
  wood:'<path d="M5.5 6.5 17 4l3.3 5.800L8.6 13z" fill="#7a4f33"/><ellipse cx="6.3" cy="10" rx="3.3" ry="3.7" fill="#e0b57d"/><ellipse cx="6.3" cy="10" rx="1.5" ry="1.8" fill="none" stroke="#a5713f" stroke-width="1.1"/><path d="M8 13.5 19.5 11l2.5 6-11.3 3.200z" fill="#94623f"/><ellipse cx="9.3" cy="16.8" rx="3.3" ry="3.7" fill="#ecc48e"/><ellipse cx="9.3" cy="16.8" rx="1.5" ry="1.8" fill="none" stroke="#a5713f" stroke-width="1.1"/>',
  coal:'<path d="M3 17.5 6 9.500l6-4.5 7 3 2.5 7-4 5h-11z" fill="var(--coal,#20283a)"/><path d="M6 9.500l6-4.5 1.5 6-4 3.500z" fill="var(--coal2,#46526e)"/><path d="M13.5 11 19 8l2.5 7-5 .500z" fill="var(--coal3,#323d56)"/>',
  scrap:'<path d="M10.3 3.500h3.400l.6 2.3 2 .9 2.1-1.2 2.3 2.4-1.2 2.1.8 2 2.2.5v3.300l-2.2.5-.8 2 1.2 2.1-2.3 2.3-2.1-1.2-2 .9-.6 2.100h-3.400l-.5-2.1-2.1-.9-2 1.2-2.4-2.3 1.2-2.1-.8-2-2.2-.5v-3.300l2.2-.5.8-2-1.2-2.1 2.4-2.4 2 1.2 2.1-.9z" transform="translate(1.5 .8) scale(.87)" fill="#8d6a4c"/><circle cx="12" cy="12.6" r="3.6" fill="var(--hole,#f3e7c9)"/>',
  metal:'<path d="M7 13.500h10l3.5 6h-17z" fill="#7d8ca0"/><path d="M7 13.500h10l1 1.700H6z" fill="#c3cedb"/><path d="M8.5 6h7l3 5.500h-13z" fill="#93a2b5"/><path d="M8.5 6h7l.9 1.600H7.600z" fill="#d7dfe9"/>',
  felt:'<path d="M4 8.500h13v11H4z" fill="#5d7f7a"/><path d="M4 12h13M4 15.700h13" stroke="#466562" stroke-width="1.2"/><circle cx="17" cy="9.5" r="4.7" fill="#7ea39c"/><path d="M17 6.700a2.8 2.8 0 1 1-2.7 3.4 1.7 1.7 0 0 1 3.3-.5" fill="none" stroke="#466562" stroke-width="1.3"/>',
  med:'<path d="M9 3h6v3H9z" fill="#8a6a45"/><path d="M8.5 6h7l2 3.500V20a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V9.500z" fill="#4c8f87"/><path d="M8 11.500h8v6.500H8z" fill="#f6eedb"/><path d="M11.2 12.700h1.600v1.300h1.300v1.600h-1.300v1.300h-1.600v-1.300H9.900V14h1.300z" fill="#c2402c"/>',
  rec:'<path d="M6 3h9l4 4v14H6z" fill="#e9dcbd"/><path d="M15 3l4 4h-4z" fill="#bfae86"/><path d="M8.5 10h8M8.5 13h8M8.5 16h5" stroke="#5b6b8c" stroke-width="1.4"/><path d="M6 3h1.700v18H6z" fill="#c2402c"/>',
  /* one-colour marks */
  heat:'<path d="M12.5 2.500c.7 3.6 5.9 5.6 5.9 11.300A6.4 6.4 0 0 1 12 20.500a6.4 6.4 0 0 1-6.4-6.500c0-2.9 1.7-4.5 2.6-6.1.6 1.3 1.2 2 2.1 2.5 0-3 .5-5.5 2.2-7.900z"/><path d="M12 19a3.1 3.1 0 0 1-3-3.200c0-2 1.9-2.7 2.7-4.8 1.9 1.6 3.3 2.9 3.3 4.900A3 3 0 0 1 12 19z" fill="var(--hole,#f3e7c9)"/>',
  crew:'<circle cx="7.7" cy="8.2" r="2.9"/><circle cx="16.3" cy="8.2" r="2.9"/><path d="M2.5 19c0-4.2 2-6.7 5.2-6.7 1.9 0 3.3.9 4.3 2.4 1-1.5 2.4-2.4 4.3-2.4 3.2 0 5.2 2.5 5.2 6.700z"/>',
  build:'<path d="M13.2 3.5 20.5 8 19 10.600l-2-1.2-1.6 2.7-3.4-2 1.6-2.7-2.3-1.400z"/><path d="m11.6 11 2.7 1.6-5.2 8.7-2.7-1.600z"/>',
  idea:'<path d="M12 2.800a6.5 6.5 0 0 1 3.9 11.700c-.8.6-1.1 1.2-1.1 2.100H9.200c0-.9-.3-1.5-1.1-2.100A6.5 6.5 0 0 1 12 2.800z"/><path d="M9.3 18h5.400v1.500H9.300zM10.2 20.500h3.600V22h-3.600z"/>',
  trail:'<path d="M2 17.200h15.600c2 0 3-1 3-2.700h1.700c0 2.8-1.7 4.5-4.6 4.500H2z"/><path d="M4 12.600h12.500v1.700H4z"/><path d="M5.5 14.300h1.700v3H5.500zM13 14.300h1.700v3H13z"/><path d="M6 6.500h8.500v5H6z"/><path d="M2.7 5.600h1.700l1 7H3.700z"/>',
  diary:'<path d="M5 3.500h12.500A1.5 1.5 0 0 1 19 5v15.500H6.500A2.5 2.5 0 0 1 4 18V4.500z"/><path d="M6.7 17h10.600v2H6.700a1 1 0 0 1 0-2z" fill="var(--hole,#f3e7c9)"/><path d="M8 7h7.500v1.500H8zM8 10h5v1.500H8z" fill="var(--hole,#f3e7c9)"/>',
  pause:'<path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z"/>',play:'<path d="M7 4.5 19 12 7 19.500z"/>',
  close:'<path d="m6 4.3 6 6 6-6L19.7 6l-6 6 6 6-1.7 1.7-6-6-6 6L4.3 18l6-6-6-6z"/>',
  more:'<path d="M4 6h16v2.200H4zM4 11h16v2.200H4zM4 16h16v2.200H4z"/>',
  lock:'<path d="M5.5 10.500h13V20h-13z"/><path d="M8.2 11V8a3.8 3.8 0 0 1 7.6 0v3" fill="none" stroke="currentColor" stroke-width="2.2"/>',
  flake:'<g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 3v18M4.2 7.500l15.6 9M19.8 7.500l-15.6 9"/><path d="m9.5 4.5 2.5 2.3 2.5-2.300M9.5 19.500l2.5-2.3 2.5 2.300M4 11l3.2-1-.8-3.300M20 13l-3.2 1 .8 3.300M20 11l-3.2-1 .8-3.300M4 13l3.2 1-.8 3.3"/></g>',
  storm:'<path d="M7 14.500a4.3 4.3 0 0 1-.3-8.5 5.6 5.6 0 0 1 10.7 1.3 3.7 3.7 0 0 1 .1 7.200z"/><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M7 17v4M5.300 18l3.400 2M8.700 18l-3.400 2M16.500 17v4M14.800 18l3.400 2M18.200 18l-3.400 2M12 19.500v.01"/></g>',
  clock:'<circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 7v5.300l3.5 2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  weight:'<path d="M9.2 7.500a3 3 0 1 1 5.6 0H18l2.5 12.500h-17L6 7.500z"/><circle cx="12" cy="6.3" r="1.2" fill="var(--hole,#f3e7c9)"/>',
  temp:'<path d="M9.5 5a2.5 2.5 0 0 1 5 0v8.300a4.7 4.7 0 1 1-5 0z"/><circle cx="12" cy="17.2" r="2.3" fill="var(--hole,#f3e7c9)"/><path d="M11.2 9h1.600v7h-1.600z" fill="var(--hole,#f3e7c9)"/>',
  home:'<path d="M12 3.5 21 11l-1.5 1.7-1-.8V20h-5v-5h-3v5h-5v-8.100l-1 .8L3 11z"/>',
  pin:'<path d="M12 2.500a6.7 6.7 0 0 1 6.7 6.700c0 4.6-6.7 12.3-6.7 12.300S5.3 13.8 5.3 9.200A6.7 6.7 0 0 1 12 2.500z"/><circle cx="12" cy="9.2" r="2.5" fill="var(--hole,#f3e7c9)"/>',
  plus:'<path d="M10.6 4.500h2.800v6.100h6.100v2.800h-6.100v6.100h-2.800v-6.100H4.500v-2.800h6.100z"/>',minus:'<path d="M4.5 10.600h15v2.800h-15z"/>',
  sound:'<path d="M3.5 9.500H7l5-4.500v14l-5-4.500H3.500z"/><path d="M15 9a4.3 4.3 0 0 1 0 6M17.5 6.500a7.8 7.8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  mute:'<path d="M3.5 9.500H7l5-4.500v14l-5-4.500H3.500z"/><path d="m15.5 9.5 5 5M20.5 9.500l-5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  check:'<path d="m4.5 12.5 5 5 10-11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  back:'<path d="M14.5 5 7.5 12l7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',next:'<path d="m9.5 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  undo:'<path d="M8.5 4.5 4 9l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 9H14a5.3 5.3 0 0 1 0 10.600H8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  hands:'<path d="M12 20.500S3.5 15.5 3.5 9.600A4.4 4.4 0 0 1 12 7.500a4.4 4.4 0 0 1 8.5 2.100c0 5.9-8.5 10.9-8.5 10.900z"/>',
  wind:'<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 9h11a2.8 2.8 0 1 0-2.7-3.500M3 13h15.500a2.6 2.6 0 1 1-2.5 3.300M3 17h8"/></g>',
  smoke:'<circle cx="8" cy="15" r="4"/><circle cx="13" cy="11" r="4.5"/><circle cx="17.5" cy="7" r="3"/>',
  wall:'<path d="M3.5 5h17v4h-17zM3.5 10h7.500v4H3.500zM12 10h8.500v4H12zM3.5 15h17v4h-17z"/>',
  sled:'<path d="M2 17.200h15.600c2 0 3-1 3-2.700h1.700c0 2.8-1.7 4.5-4.6 4.500H2z"/><path d="M4 12.600h12.500v1.700H4z"/><path d="M5.5 14.300h1.700v3H5.500zM13 14.300h1.700v3H13z"/>',
};
const own=new Set(['food','wood','coal','scrap','metal','felt','med','rec']);
export const ic=(n,cls='')=>`<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true"${own.has(n)?'':' fill="currentColor"'}>${(I[n]||'').replace(/(\.\d*?[1-9])0+(?=\D)/g,'$1')}</svg>`;
export const ICONS=Object.keys(I);

/* ---- faces ---- */
const bg=c=>`<rect width="64" height="64" rx="10" fill="${c}"/>`;
const eyes=(y,c='#1d2438',d=7.5,r=1.9)=>`<circle cx="${32-d}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${32+d}" cy="${y}" r="${r}" fill="${c}"/>`;
const smile=(y,w=4,c='#1d2438')=>`<path d="M${32-w} ${y}q${w} ${w*.8} ${w*2} 0" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/>`;
const head=(c,o='')=>`<path d="M18 30c0-9 6-14 14-14s14 5 14 14c0 11-6 18-14 18s-14-7-14-18z" fill="${c}"/>${o}`;
const coat=(c,s)=>`<path d="M6 64c0-10 10-17 26-17s26 7 26 17z" fill="${c}"/><path d="M19 47c4 4 22 4 26 0l2 6c-7 5-23 5-30 0z" fill="${s}"/>`;
const F={
  wren:()=>bg('#27406b')+coat('#3f7f78','#ffce6b')+`<path d="M12 40c-3-20 7-32 20-32s23 12 20 32l-6 6H18z" fill="#2f625d"/>`+head('#e9b98f')+`<path d="M18 28c1-9 7-13 14-13 8 0 13 5 14 12-6-1-9-4-11-7-3 5-9 8-17 8z" fill="#3a2a2a"/>`+eyes(32)+smile(39,3.5)+`<g fill="#c98a62"><circle cx="22" cy="36" r=".9"/><circle cx="25" cy="37.5" r=".9"/><circle cx="42" cy="36" r=".9"/><circle cx="39" cy="37.5" r=".9"/></g>`,
  bram:()=>bg('#4d6a55')+coat('#7a4a2e','#5a3421')+head('#eab68c')+`<path d="M17 33c0 14 5 22 15 22s15-8 15-22c-2 4-5 5-8 5-2-2-5-3-7-3s-5 1-7 3c-3 0-6-1-8-5z" fill="#b5592c"/>`+`<path d="M14 25c0-10 8-16 18-16s18 6 18 16c-6-2-30-2-36 0z" fill="#6b5a48"/><path d="M12 23h40v6H12z" fill="#8d7a64"/>`+eyes(33)+smile(42,3.5,'#5a2a14'),
  ilse:()=>bg('#8a4433')+coat('#34405a','#d8513a')+`<circle cx="32" cy="11" r="6" fill="#b9bdc9"/>`+head('#f0c7a5')+`<path d="M17 31c-1-11 6-17 15-17s16 6 15 17c-3-6-7-10-15-10s-12 4-15 10z" fill="#c9ccd6"/>`+eyes(33,'#1d2438',7.5,1.6)+`<g fill="none" stroke="#c98d35" stroke-width="1.8"><circle cx="24.5" cy="33" r="5"/><circle cx="39.5" cy="33" r="5"/><path d="M29.5 32.500h5"/></g>`+smile(42,3),
  tomas:()=>bg('#2f6a6a')+coat('#6d3f63','#e9dcc0')+head('#7a4c33')+`<path d="M17 27c0-9 7-13 15-13s15 4 15 13c-5-3-9-4-15-4s-10 1-15 4z" fill="#1f1a1f"/>`+eyes(31,'#14121a')+`<path d="M24 39c3-3 6-2 8-1 2-1 5-2 8 1-3 2-6 2-8 1-2 1-5 1-8-1z" fill="#1f1a1f"/>`+smile(43,2.5,'#3a1f16'),
  holt:()=>bg('#5b6f9c')+coat('#f0ead9','#4c8f87')+`<path d="M13 44c-3-20 5-34 19-34s22 14 19 34l-7 3H20z" fill="#232638"/>`+head('#d9a07a')+`<path d="M18 30c0-10 6-15 14-15s14 5 14 15c-4-4-7-8-8-11-4 5-13 8-20 11z" fill="#232638"/><path d="M37 16c2 4 4 8 8 12l1-2c0-5-3-9-6-11z" fill="#d7dbe6"/>`+eyes(33)+smile(41,3),
  edda:()=>bg('#24365f')+coat('#d9782f','#f0c25a')+`<path d="M14 40c-2-18 5-29 18-29s20 11 18 29l-5 4H19z" fill="#e3c06c"/>`+head('#f3cfae')+`<path d="M18 29c1-9 7-13 14-13s13 4 14 13c-8 0-20-1-28 0z" fill="#e3c06c"/><path d="M14 31a18 18 0 0 1 36 0" fill="none" stroke="#2b3550" stroke-width="3"/><rect x="10" y="28" width="7" height="12" rx="3" fill="#c2402c"/><rect x="47" y="28" width="7" height="12" rx="3" fill="#c2402c"/>`+eyes(34)+smile(41,3.5),
  low:()=>bg('#3c5a78')+`<path d="M34 64c0-9 6-15 15-15s15 6 15 15z" fill="#8d5a34"/><path d="M36 46c-2-14 3-23 13-23s15 9 13 23l-4 5H40z" fill="#a86c3e"/><path d="M40 39c0-7 4-10 9-10s9 3 9 10-4 12-9 12-9-5-9-12z" fill="#c98d63"/><circle cx="45" cy="40" r="1.6" fill="#1d2438"/><circle cx="53" cy="40" r="1.6" fill="#1d2438"/>`+`<g transform="translate(-9 3)">${coat('#5d7f7a','#e9dcc0')}<path d="M13 41c-3-19 6-30 19-30s22 11 19 30l-6 6H19z" fill="#466562"/>${head('#f0c7a5')}<path d="M18 28c0-8 6-13 14-13s14 5 14 13c-8-4-20-4-28 0z" fill="#d9d4c7"/>${eyes(33)}${smile(41,3)}</g>`,
  v:(k=0)=>{const c=[['#b5442f','#e9dcc0','#e9b98f'],['#d39a35','#3b4d73','#8a5a3f'],['#6b7fb0','#d39a35','#f0c7a5'],['#7d8a4a','#b5442f','#b67d57']][k%4];return bg('#55658a')+coat(c[0],c[1])+head(c[2])+`<path d="M15 27c0-11 7-17 17-17s17 6 17 17z" fill="${c[1]}"/><path d="M14 25h36v6H14z" fill="${c[0]}"/><circle cx="32" cy="9" r="4" fill="#f6eedb"/>`+eyes(35)+smile(42,3)},
};
export const face=(id,k=0,label='')=>`<svg class="face" viewBox="0 0 64 64" ${label?`role="img" aria-label="${label}"`:'aria-hidden="true"'}>${(F[id]||F.v)(k)}</svg>`;
