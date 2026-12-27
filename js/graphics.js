const paths={
  arrow:'M4 12h16m-7-7 7 7-7 7',
  back:'M20 12H4m7-7-7 7 7 7',
  close:'m6 6 12 12M6 18 18 6',
  check:'m4 12 5 5L20 6',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  telegram:'M21.5 3.5 18 20.7l-6.4-4.9-3.1 3.1-.9-6-5.8-2.1L21.5 3.5ZM7.6 12.9l9.1-5.5-7 6.9 1.9 1.5',
  focus:'M12 2v4m0 12v4M2 12h4m12 0h4M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  history:'M3 4v5h5M3.3 9A9 9 0 1 1 4 16M12 7v5l3 2',
  teacher:'M2 9 12 4l10 5-10 5L2 9Zm4 2v6q6 5 12 0v-6m4-2v7',
  mute:'M3 9h4l5-4v14l-5-4H3ZM17 10l5 5m0-5-5 5',
  sound:'M3 9h4l5-4v14l-5-4H3Zm13 0q3 3 0 6m3-9q6 6 0 12',
  settings:'M9.6 3.2 10 2h4l.7 2.5 2 .9L19 4.2l2.8 3.4-1.6 2 .4 2.3 2 1.5-1.4 4.1-2.6.1-1.7 1.6-.4 2.5H7.6l-.4-2.5-1.7-1.6-2.6-.1-1.4-4.1 2-1.5.4-2.3-1.6-2L5 4.2l2.3 1.2 2-.9Z',
  sliders:'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M6 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m8 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m-6 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  stack:'m2 7 10-5 10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5',
  shuffle:'M3 6h2c6 0 8 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3-1 5-4m4-5c1.5-2 2.2-3 4-3h3m-3-3 3 3-3 3',
  help:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M9.5 9a2.5 2.5 0 1 1 4 2c-1 .6-1.5 1-1.5 2m0 3h.01',
  clock:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7v5l3 2',
  plus:'M4 12h16M12 4v16', down:'m6 9 6 6 6-6',
  pause:'M8 5v14m8-14v14',
  info:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 11v5m0-9v.1',
  save:'m5 13 4 4L19 7',
  bulb:'M9 18c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9Zm1 3h4'
};
export const icon=(name,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;

const ticks=count=>Array.from({length:count+1},(_,i)=>{
  const h=i%10===0?17:i%5===0?11:5;
  return 'M'+(i*1400/count)+' '+(32-h)+'v'+2*h;
}).join('');
const disc=Array.from({length:60},(_,i)=>`<path d="M60 6v${i%5===0?7:3}" transform="rotate(${i*6} 60 60)"/>`).join('');
const signals={
  habit:'<path d="M14 32h.01 M26 32h.01 M38 32h.01 M50 32h.01 M62 32h.01 M74 32h.01 M86 32h.01" stroke-linecap="round" stroke-width="9"/>',
  process:'<path d="M36 32H64" stroke-width="8" stroke-linecap="round"/>',
  past:'<path d="M21 32h.1" stroke-width="14" stroke-linecap="round"/>',
  link:'<path d="M21 32Q35 0 50 32" stroke-width="3"/><path d="M21 32h.1M50 32h.1" stroke-width="10" stroke-linecap="round"/>',
  will:'<path d="M50 32H82" stroke-width="3" stroke-dasharray="6 5"/><path d="M80 32h.1" stroke-width="11" stroke-linecap="round"/>',
  plan:'<path d="M50 32H80" stroke-width="3"/><path d="M50 32h.1M80 32h.1" stroke-width="10" stroke-linecap="round"/>'
};
export function timeline(home=false,mode='') {
  const gradient=home?`<defs><linearGradient id="tint"><stop stop-color="#ffb05d"/><stop offset="20%" stop-color="#ffbd72"/><stop offset="48%" stop-color="#64f8e6"/><stop offset="55%" stop-color="#64f8e6"/><stop offset="80%" stop-color="#b2a1ff"/><stop offset="100%" stop-color="#8872f7"/></linearGradient></defs>`:'';
  const stroke=home?'url(#tint)':'#9ab0ca';
  const orbit=`<svg class="orbit" aria-hidden="true" viewBox="0 0 120 120" stroke="currentColor" fill="none"><circle cx="60" cy="60" r="44" opacity=".23"/><circle cx="60" cy="60" r="32" opacity=".55"/><g opacity=".65">${disc}</g><path d="M60 2v18M60 100v18"/></svg>`;
  return `<div class="timeline ${home?'hero-line':'mini-line'} ${mode}" ${home?'role="group" aria-label="Explore the timeline"':'aria-hidden="true"'}>
    <svg class="ruler" viewBox="0 0 1400 64" preserveAspectRatio="none" fill="none" aria-hidden="true">
      ${gradient}<path class="fine" d="${ticks(home?200:100)}" stroke="${stroke}" stroke-opacity=".67" vector-effect="non-scaling-stroke"/>
      <path class="coarse" d="${ticks(home?60:50)}" stroke="${stroke}" stroke-opacity=".67" vector-effect="non-scaling-stroke"/>
      <path d="M0 32H1400" stroke="${stroke}" stroke-width="1.8"/>
    </svg>
    ${['Past','Present','Future'].map((name,i)=>{
      const tag=home?'button':'div';
      return `<${tag} class="node n${i}" ${home?'data-action="era" data-id="'+i+'" aria-label="Explore '+name.toLowerCase()+' forms"':''}>
        <span class="era">${name}</span>${home&&i===1?orbit:''}<span class="pin"></span>
      </${tag}>`;
    }).join('')}
    ${mode?`<svg class="signal" viewBox="0 0 100 64" preserveAspectRatio="none" fill="none" stroke="currentColor">${signals[mode]}</svg>`:''}
  </div>`;
}
