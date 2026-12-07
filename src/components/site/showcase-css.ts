/* Styles de la Vitrine (réalisations / biens). Reprend les couleurs et polices du site (variables --bg, --ink, --accent…). */

export const SHOWCASE_CSS = `
.site .sc{overflow:hidden;position:relative}
.site .sc-head{display:grid;gap:22px;align-items:end}
@container (min-width:900px){.site .sc-head{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:72px}}
.site .sc .s-eyebrow{display:flex;align-items:center;gap:14px}
.site .sc-total{font-variant-numeric:tabular-nums;letter-spacing:.08em;color:var(--muted);font-weight:500;display:inline-flex;align-items:center;gap:14px}
.site .sc-total::before{content:"";width:28px;height:1px;background:currentColor;opacity:.6}
.site .sc-h{max-width:15ch}
.site .sc-w{display:inline-block;overflow:hidden;vertical-align:top;padding:0 .02em .12em;margin:0 -.02em -.12em}
.site .sc-w>span{display:inline-block}
.site.motion .sc-head .sc-w>span{transform:translateY(108%) rotate(2deg);transition:transform 1.15s cubic-bezier(.16,.84,.24,1) calc(var(--i,0) * 75ms + 120ms)}
.site.motion .sc-head.in .sc-w>span{transform:none}
.site .sc-h em{font-style:italic;font-weight:calc(var(--dw) - 100);color:var(--accent);padding-right:.04em}
.site.has-grad .sc-h em{background:linear-gradient(100deg,var(--accent),var(--accent2));-webkit-background-clip:text;background-clip:text;color:transparent}
.site .sc-intro{margin:0;color:var(--muted);font-size:clamp(16px,1.45cqi,18.5px);line-height:1.7;max-width:46ch}

.site .sc-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));margin:clamp(44px,6cqi,76px) 0 0;padding:0;border-top:1px solid var(--line)}
@container (min-width:760px){.site .sc-stats.n3{grid-template-columns:repeat(3,minmax(0,1fr))}.site .sc-stats.n4{grid-template-columns:repeat(4,minmax(0,1fr))}}
.site .sc-stats.n1{grid-template-columns:minmax(0,1fr)}
.site .sc-stats.n3{grid-template-columns:repeat(3,minmax(0,1fr))}
.site .sc-stats>div{min-width:0;padding:26px 14px 4px 0;border-bottom:1px solid var(--line)}
.site .sc-stats>div+div{padding-left:14px;border-left:1px solid var(--line)}
.site .sc-stats.n4>div:nth-child(3){padding-left:0;border-left:0}
@container (min-width:760px){.site .sc-stats.n4>div:nth-child(3){padding-left:22px;border-left:1px solid var(--line)}.site .sc-stats>div{border-bottom:0}}
.site .sc-stats dt{font-size:clamp(22px,6.6cqi,84px);line-height:1.02;font-variant-numeric:tabular-nums;white-space:nowrap}
@container (min-width:760px){.site .sc-stats dt{font-size:clamp(40px,6cqi,84px)}}
.site .sc-stats dd{margin:12px 0 22px;font-size:13px;letter-spacing:.04em;color:var(--muted);line-height:1.45}

.site .sc-bar{display:flex;align-items:center;justify-content:space-between;gap:18px;margin-top:clamp(40px,5.5cqi,64px)}
.site .sc-filters{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:0 calc(var(--pad) * -1);padding:2px var(--pad);flex:1;min-width:0}
.site .sc-filters::-webkit-scrollbar{display:none}
@container (min-width:760px){.site .sc-filters{margin:0;padding:2px 0;flex-wrap:wrap}}
.site .sc-filters button{flex:none;font:inherit;font-size:14px;color:var(--ink);background:transparent;border:1px solid color-mix(in srgb,var(--ink) 22%,transparent);border-radius:999px;padding:10px 18px;cursor:pointer;transition:background .3s,color .3s,border-color .3s;display:inline-flex;align-items:flex-start;gap:5px}
.site .sc-filters button sup{font-size:9.5px;letter-spacing:.06em;opacity:.55;line-height:1;margin-top:1px;font-variant-numeric:tabular-nums}
.site .sc-filters button:hover{border-color:var(--ink)}
.site .sc-filters button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.site .sc-nav{display:none;align-items:center;gap:10px;flex:none}
@container (min-width:760px){.site .sc-nav{display:flex}}
.site .sc-pos{font-size:12.5px;letter-spacing:.12em;color:var(--muted);font-variant-numeric:tabular-nums;margin-right:10px}
.site .sc-pos b{color:var(--ink);font-weight:600}
.site .sc-nav button{width:50px;height:50px;border-radius:50%;border:1px solid color-mix(in srgb,var(--ink) 25%,transparent);background:transparent;color:var(--ink);font-size:18px;cursor:pointer;transition:background .3s,color .3s,opacity .3s}
.site .sc-nav button:hover:not(:disabled){background:var(--ink);color:var(--bg)}
.site .sc-nav button:disabled{opacity:.3;cursor:default}

.site .sc-track{--side:max(var(--pad),calc((100cqi - 1240px) / 2 + var(--pad)));display:flex;gap:clamp(12px,1.6cqi,22px);overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding-inline:var(--side);padding:clamp(26px,3cqi,36px) var(--side) 6px;scrollbar-width:none;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}
.site .sc-track::-webkit-scrollbar{display:none}
.site .sc-track::after{content:"";flex:0 0 1px}
.site .sc-track.is-drag{scroll-snap-type:none;cursor:grabbing}
.site .sc-track.is-drag .sc-hit{pointer-events:none}
.site .sc-cursor{display:none}
@media (hover:hover) and (pointer:fine){
  .site .sc-track{cursor:none}
  .site .sc-cursor{display:block;position:absolute;left:0;top:0;z-index:5;pointer-events:none;width:0;height:0}
  .site .sc-cursor span{position:absolute;left:-48px;top:-48px;width:96px;height:96px;border-radius:50%;display:grid;place-items:center;background:var(--accent);color:var(--on-accent);font-size:12px;letter-spacing:.2em;text-transform:uppercase;font-weight:600;transform:scale(0);transition:transform .45s cubic-bezier(.16,.84,.24,1)}
  .site .sc-stage:hover .sc-cursor span{transform:scale(1)}
  .site .sc-track.is-drag~.sc-cursor span{transform:scale(.7)}
  .site .sc-go{display:none}
}
.site .sc-stage{position:relative}
.site .sc-card{flex:0 0 min(82cqi,440px);scroll-snap-align:start}
.site .sc-live:not(.sc-seen) .sc-card{opacity:0}
.site .sc-seen .sc-card{animation:sc-in 1.2s cubic-bezier(.16,.84,.24,1) both;animation-delay:var(--d,0ms)}
.site .sc-seen .sc-card .sc-img{animation:sc-unveil 1.5s cubic-bezier(.16,.84,.24,1) both;animation-delay:var(--d,0ms)}
@container (min-width:760px){.site .sc-card{flex-basis:42cqi}}
@container (min-width:1100px){
  .site .sc-card{flex-basis:min(30cqi,410px)}
  .site .sc-card.is-big{flex-basis:min(50cqi,690px)}
  .site .sc-track .sc-hit{aspect-ratio:auto;height:clamp(460px,40cqi,580px)}
  .site .sc-track .sc-card.is-big .sc-title{font-size:clamp(34px,3.4cqi,48px);max-width:16ch}
}
@keyframes sc-in{from{opacity:0;transform:translateX(70px)}}
@keyframes sc-unveil{from{clip-path:inset(0 0 0 100%)}to{clip-path:inset(0 0 0 0)}}
.site .sc-hit{position:relative;display:block;aspect-ratio:4/5;border-radius:var(--radius);overflow:hidden;color:#fff;background:var(--surface);isolation:isolate;-webkit-tap-highlight-color:transparent}
.site .sc-img,.site .sc-img img{position:absolute;inset:0;width:100%;height:100%}
.site .sc-img{overflow:hidden}
.site .sc-hit .sc-img img{object-fit:cover;left:-9%;width:118%;max-width:none;transform:translateX(calc(var(--px,0) * -7%)) scale(1.02);transition:transform .9s cubic-bezier(.16,.84,.24,1),filter .6s;will-change:transform}
.site .sc-hit:hover .sc-img img,.site .sc-hit:focus-visible .sc-img img{transform:translateX(calc(var(--px,0) * -7%)) scale(1.07)}
.site .sc-hit::after{content:"";position:absolute;inset:10px;border:1px solid rgba(255,255,255,.2);border-radius:max(0px,calc(var(--radius) - 6px));z-index:2;pointer-events:none;transition:inset .6s cubic-bezier(.16,.84,.24,1),border-color .6s}
.site .sc-hit:hover::after{inset:14px;border-color:rgba(255,255,255,.38)}
.site .sc-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.4) 0%,rgba(0,0,0,0) 22%,rgba(0,0,0,0) 38%,rgba(0,0,0,.55) 62%,rgba(0,0,0,.85) 100%);z-index:1}
.site .sc-top{position:absolute;top:20px;left:20px;right:76px;display:flex;align-items:center;gap:10px;z-index:2;font-size:11px;letter-spacing:.2em;text-transform:uppercase;font-weight:600}
.site .sc-num{font-variant-numeric:tabular-nums;opacity:.9}
.site .sc-cat{display:inline-flex;align-items:center;gap:10px;opacity:.9}
.site .sc-cat::before{content:"";width:16px;height:1px;background:currentColor;opacity:.7}
.site .sc-tag{align-self:flex-start;margin-bottom:6px;font-size:10px;letter-spacing:.16em;text-transform:uppercase;font-weight:600;padding:7px 12px;border-radius:999px;background:rgba(255,255,255,.16);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.28);white-space:nowrap}
.site .sc-card.is-sold .sc-tag{background:#fff;color:#111;border-color:#fff}
.site .sc-card.is-sold .sc-img img{filter:saturate(.55) brightness(.92)}
.site .sc-bottom{position:absolute;left:20px;right:20px;bottom:20px;z-index:2;display:flex;flex-direction:column;gap:8px}
.site .sc-place{font-size:12.5px;padding-right:60px;letter-spacing:.06em;opacity:.82}
.site .sc-title{font-size:clamp(26px,3.1cqi,36px);line-height:1.04;color:#fff;max-width:14ch;text-wrap:balance}
.site .sc-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;margin-top:6px;padding-top:12px;border-top:1px solid rgba(255,255,255,.28);font-size:13.5px;color:rgba(255,255,255,.86)}
.site .sc-meta b{font-weight:600;color:#fff;font-size:15px;letter-spacing:.01em}
.site .sc-homes .sc-meta b{font-family:var(--display),Georgia,serif;font-weight:var(--dw);font-size:22px;letter-spacing:var(--dt);line-height:1}
.site .sc-meta span{white-space:pre-wrap}
.site .sc-go{position:absolute;right:14px;top:12px;z-index:2}
.site .sc-go i{font-style:normal;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.95);color:#111;font-size:17px;transition:transform .5s cubic-bezier(.2,.7,.2,1),background .3s}
.site .sc-pics{position:absolute;right:30px;top:66px;z-index:2;display:flex;gap:4px}
.site .sc-pics i{width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,.55)}
.site .sc-pics i:first-child{background:#fff;width:14px;border-radius:9px}
.site .sc-hit:hover .sc-go i{transform:rotate(45deg);background:var(--accent);color:var(--on-accent)}
.site .sc-progress{height:2px;background:var(--line);margin-top:clamp(22px,3cqi,34px);overflow:hidden;border-radius:2px}
.site .sc-progress i{display:block;height:100%;background:var(--ink);transform-origin:left;transition:transform .35s ease-out}

/* Fiche détaillée */
.site .sc-sheet{position:fixed;inset:0;z-index:210;background:rgba(8,8,8,.72);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);display:flex;align-items:stretch;justify-content:center;animation:s-fade .3s ease}
@media (min-width:900px){.site .sc-sheet{align-items:center;padding:3vh 3vw}}
.site .sc-panel{position:relative;width:100%;max-width:1280px;background:var(--bg);color:var(--ink);overflow:auto;display:flex;flex-direction:column;animation:sc-up .75s cubic-bezier(.16,.84,.24,1);overscroll-behavior:contain}
@media (min-width:900px){.site .sc-panel{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(360px,1fr);height:min(860px,94dvh);border-radius:calc(var(--radius) + 6px);overflow:hidden}}
@keyframes sc-up{from{clip-path:inset(12% 6% 0 6% round 28px);transform:translateY(40px);opacity:.4}to{clip-path:inset(0 0 0 0 round 0)}}
@keyframes sc-kb{from{transform:scale(1.12)}to{transform:scale(1)}}
@keyframes sc-fade-up{from{opacity:0;transform:translateY(18px)}}
.site .sc-strip img:first-child{animation:sc-kb 1.8s cubic-bezier(.16,.84,.24,1) both}
.site .sc-info>*{animation:sc-fade-up .8s cubic-bezier(.16,.84,.24,1) both}
.site .sc-info>*:nth-child(2){animation-delay:.08s}.site .sc-info>*:nth-child(3){animation-delay:.14s}.site .sc-info>*:nth-child(4){animation-delay:.2s}.site .sc-info>*:nth-child(5){animation-delay:.26s}.site .sc-info>*:nth-child(6){animation-delay:.32s}.site .sc-info>*:nth-child(7){animation-delay:.38s}
.site .sc-photos{position:relative;flex:none;aspect-ratio:4/5;max-height:62dvh;width:100%;background:#000}
@media (min-width:900px){.site .sc-photos{aspect-ratio:auto;max-height:none;height:100%}}
.site .sc-strip{display:flex;width:100%;height:100%;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.site .sc-strip::-webkit-scrollbar{display:none}
.site .sc-strip img{flex:0 0 100%;width:100%;height:100%;object-fit:cover;scroll-snap-align:start}
.site .sc-arrow{position:absolute;top:50%;translate:0 -50%;width:46px;height:46px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(0,0,0,.28);backdrop-filter:blur(8px);color:#fff;font-size:18px;cursor:pointer;transition:opacity .3s;display:none}
.site .sc-arrow.l{left:18px}.site .sc-arrow.r{right:18px}
.site .sc-arrow:disabled{opacity:0;pointer-events:none}
@media (min-width:900px){.site .sc-arrow{display:block}}
.site .sc-dots{position:absolute;left:0;right:0;bottom:18px;display:flex;justify-content:center;gap:6px;pointer-events:none}
.site .sc-dots i{width:6px;height:6px;border-radius:999px;background:rgba(255,255,255,.5);transition:width .35s,background .35s}
.site .sc-dots i.on{width:22px;background:#fff}
.site .sc-count{position:absolute;left:18px;top:18px;font-size:11px;letter-spacing:.2em;color:#fff;background:rgba(0,0,0,.32);backdrop-filter:blur(8px);padding:7px 11px;border-radius:999px;font-variant-numeric:tabular-nums}
.site .sc-info{padding:22px clamp(22px,3vw,44px) 34px;display:flex;flex-direction:column}
@media (min-width:900px){.site .sc-info{overflow:auto;padding-top:28px}}
.site .sc-info-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:clamp(22px,4vh,48px)}
.site .sc-info .sc-num{font-size:11.5px;letter-spacing:.2em;color:var(--muted)}
.site .sc-move{display:flex;gap:8px}
.site .sc-move button{width:42px;height:42px;border-radius:50%;border:1px solid var(--line);background:transparent;color:var(--ink);font-size:16px;cursor:pointer;transition:background .3s,color .3s}
.site .sc-move button:hover{background:var(--ink);color:var(--bg)}
.site .sc-move .sc-x{font-size:22px;line-height:1}
.site .sc-x-photo{position:fixed;z-index:4;top:14px;right:14px;width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(0,0,0,.35);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);color:#fff;font-size:22px;line-height:1;cursor:pointer}
@media (min-width:900px){.site .sc-x-photo{display:none}}
@media (max-width:899px){.site .sc-move .sc-x{display:none}}
.site .sc-info .s-eyebrow{margin-bottom:14px}
.site .sc-sheet-title{font-size:clamp(32px,4.4vw,52px);margin:0;text-wrap:balance}
.site .sc-price{font-size:clamp(28px,3.4vw,40px);color:var(--accent);margin:14px 0 0}
.site .sc-specs{margin:28px 0 0;padding:0;border-top:1px solid var(--line)}
.site .sc-specs div{display:flex;justify-content:space-between;gap:20px;padding:14px 0;border-bottom:1px solid var(--line);font-size:15px}
.site .sc-specs dt{color:var(--muted);font-size:12px;letter-spacing:.16em;text-transform:uppercase;padding-top:2px}
.site .sc-specs dd{margin:0;text-align:right;font-weight:500;min-width:0}
.site .sc-specs dt{flex:none}
.site .sc-text{margin:24px 0 0;color:var(--muted);line-height:1.75;font-size:16px;white-space:pre-line}
.site .sc-cta{display:flex;flex-wrap:wrap;align-items:center;gap:16px 26px;margin-top:auto;padding-top:30px}
.site .sc-cta .s-btn{width:100%}
@media (min-width:520px){.site .sc-cta .s-btn{width:auto}}
@media (prefers-reduced-motion:reduce){.site .sc-card,.site .sc-panel,.site .sc-img,.site .sc-strip img,.site .sc-info>*{animation:none!important}.site .sc-img img{transition:none;transform:none}.site.motion .sc-head .sc-w>span{transform:none}}
`;
