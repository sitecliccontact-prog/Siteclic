/* Les styles : ajoutés à la feuille du site seulement quand l'option est allumée. */
export const CINEMA_CSS = `
.site .s-cine{position:relative;color:#fff;background:#060606;--cine-h:var(--cine-vh,100svh);--cine-b:clamp(64px,9svh,110px)}
.site .s-cine-stage{position:relative;height:max(560px,var(--cine-h));overflow:hidden;isolation:isolate;contain:paint}
.site .s-cine.is-live{height:calc(var(--cine-h) * (1 + var(--steps) * var(--cine-k,1.05)))}
.site .s-cine.is-live .s-cine-stage{position:sticky;top:0;height:var(--cine-h);min-height:0}
.site .s-cine-layer{position:absolute;inset:0;overflow:hidden;background:#060606}
.site .s-cine:not(.is-live) .s-cine-layer:not(:first-child){display:none}
.site .s-cine-layer img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.06);transform-origin:50% 50%;will-change:transform;user-select:none;-webkit-user-drag:none}
.site .s-cine:not(.is-live) .s-cine-layer img{animation:s-cine-in 2.4s cubic-bezier(.2,.7,.2,1) both}
@keyframes s-cine-in{from{transform:scale(1.16);opacity:.4}to{transform:scale(1.04);opacity:1}}
.site .s-cine.is-live .s-cine-layer:first-child{animation:s-cine-open 2s cubic-bezier(.2,.7,.2,1) both}
@keyframes s-cine-open{from{opacity:0;transform:scale(1.1)}to{opacity:1;transform:none}}
.site .s-cine-layer.is-picks img{filter:blur(14px) saturate(1.1);transform:scale(1.15)!important}
.site .s-cine-shade{position:absolute;inset:0;pointer-events:none;background:
  linear-gradient(180deg,rgba(0,0,0,.5) 0%,rgba(0,0,0,0) 26%,rgba(0,0,0,0) 46%,rgba(0,0,0,.78) 100%);
  box-shadow:inset 0 0 0 100vmax rgba(0,0,0,calc(var(--x,0) * .62))}
.site .s-cine-layer.is-picks .s-cine-shade{background:rgba(0,0,0,.55)}
.site .s-cine-ring{position:absolute;left:50%;top:50%;width:0;height:0;border-radius:50%;translate:-50% -50%;pointer-events:none;opacity:0;
  border:1px solid rgba(255,255,255,.75);box-shadow:0 0 0 1px rgba(255,255,255,.08),0 0 60px rgba(255,255,255,.18),inset 0 0 50px rgba(255,255,255,.14)}
.site .s-cine-streak{position:absolute;left:-10%;right:-10%;top:100%;height:2px;translate:0 -1px;opacity:0;pointer-events:none;
  background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--accent) 60%,#fff) 20%,#fff 50%,color-mix(in srgb,var(--accent) 60%,#fff) 80%,transparent);
  box-shadow:0 0 18px 4px color-mix(in srgb,var(--accent) 70%,transparent),0 0 80px 18px color-mix(in srgb,var(--accent) 35%,transparent)}
.site .s-cine-door{position:absolute;top:-5%;bottom:-5%;left:50%;width:1px;translate:-50% 0;opacity:0;pointer-events:none;background:rgba(255,255,255,.9);
  box-shadow:0 0 24px 6px rgba(255,255,255,.25),0 0 90px 30px rgba(0,0,0,.45)}
.site .s-cine-grain{position:absolute;inset:-50%;z-index:40;pointer-events:none;opacity:.09;mix-blend-mode:overlay;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  animation:s-cine-grain 1s steps(5) infinite}
@keyframes s-cine-grain{0%{transform:translate(0,0)}20%{transform:translate(-4%,3%)}40%{transform:translate(3%,-2%)}60%{transform:translate(-2%,-4%)}80%{transform:translate(4%,2%)}}
.site .s-cine-vignette{position:absolute;inset:0;z-index:41;pointer-events:none;background:radial-gradient(120% 90% at 50% 45%,transparent 55%,rgba(0,0,0,.55) 100%)}

/* Mot géant en fond */
.site .s-cine-giants{position:absolute;inset:0;z-index:42;pointer-events:none;overflow:hidden}
.site .s-cine-giants span{position:absolute;left:-2%;top:clamp(90px,16svh,170px);white-space:nowrap;font-size:clamp(90px,26cqi,380px);line-height:.85;letter-spacing:-.03em;color:transparent;
  -webkit-text-stroke:1px rgba(255,255,255,.38);opacity:0;will-change:transform,opacity;mix-blend-mode:overlay}
.site .s-cine:not(.is-live) .s-cine-giants span:first-child{opacity:1}
.site .s-cine-energie .s-cine-giants span{font-weight:900;-webkit-text-stroke:1.5px color-mix(in srgb,var(--accent) 70%,#fff);mix-blend-mode:normal;opacity:0}

/* Textes */
.site .s-cine-texts{position:absolute;inset:0;z-index:50;pointer-events:none}
.site .s-cine-txt{position:absolute;left:var(--pad);right:var(--pad);bottom:var(--cine-b);max-width:min(100%,760px);visibility:hidden}
.site .s-cine-txt.on{visibility:visible;pointer-events:auto}
.site .s-cine-txt.is-open{bottom:calc(var(--cine-b) + 14px)}
.site .s-cine-title{margin:0;color:#fff;font-size:clamp(40px,10.5cqi,132px);line-height:.98;text-wrap:balance;max-width:13ch;text-shadow:0 2px 40px rgba(0,0,0,.25)}
.site .s-cine-txt:not(.is-open) .s-cine-title{font-size:clamp(34px,8.4cqi,104px)}
.site .s-cw{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.08em;margin-bottom:-.08em}
.site .s-cw>span{display:inline-block;transform:translateY(105%);transition:transform .9s cubic-bezier(.2,.75,.15,1);transition-delay:calc(var(--w) * 70ms + 80ms)}
.site .s-cine-txt.on .s-cw>span{transform:none}
.site .s-cine-txt:not(.on) .s-cw>span{transition-duration:.35s;transition-delay:0s}
.site .s-cine-kicker,.site .s-cine-label,.site .s-cine-text,.site .s-cine-cta,.site .s-cine-picks li{opacity:0;transform:translateY(14px);transition:opacity .8s ease,transform .9s cubic-bezier(.2,.75,.15,1)}
.site .s-cine-txt.on .s-cine-kicker,.site .s-cine-txt.on .s-cine-label{opacity:1;transform:none;transition-delay:.05s}
.site .s-cine-txt.on .s-cine-text{opacity:.86;transform:none;transition-delay:.45s}
.site .s-cine-txt.on .s-cine-cta{opacity:1;transform:none;transition-delay:.65s}
.site .s-cine-txt:not(.on) *{transition-delay:0s!important;transition-duration:.3s!important}
.site .s-cine-kicker{margin:0 0 18px;font-size:11.5px;letter-spacing:.32em;text-transform:uppercase;font-weight:600;color:rgba(255,255,255,.82)}
.site .s-cine-text{margin:20px 0 0;max-width:40ch;font-size:clamp(15px,1.6cqi,18px);line-height:1.6;color:#fff}
.site .s-cine-cta{margin-top:28px}
.site .s-cine:not(.is-live) .s-cine-txt.is-open{visibility:visible}
.site .s-cine:not(.is-live) .s-cine-txt.is-open *{opacity:1;transform:none}
.site .s-cine:not(.is-live) .s-cw>span{transform:none}
.site .s-cine:not(.is-live) .s-cine-rail,.site .s-cine:not(.is-live) .s-cine-bar,.site .s-cine:not(.is-live) .s-cine-cue{display:none}

/* Sélection (la carte) */
.site .s-cine-txt.is-picks{bottom:auto;top:50%;translate:0 -50%;max-width:none}
.site .s-cine-picks{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:0}
.site .s-cine-picks li{display:grid;grid-template-columns:auto 1fr auto;align-items:baseline;column-gap:14px;padding:16px 0;border-bottom:1px solid rgba(255,255,255,.2)}
.site .s-cine-txt.on .s-cine-picks li{opacity:1;transform:none;transition-delay:calc(.25s + var(--k) * .12s)}
.site .s-cine-pick-no{font-size:11px;letter-spacing:.14em;opacity:.55;font-variant-numeric:tabular-nums}
.site .s-cine-picks b{font-size:clamp(22px,4.6cqi,40px);line-height:1.1;font-weight:var(--dw)}
.site .s-cine-picks small{grid-column:2;font-size:13px;opacity:.7;margin-top:4px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.site .s-cine-picks em{grid-column:3;grid-row:1;font-style:normal;font-size:clamp(16px,2.4cqi,22px);font-variant-numeric:tabular-nums;color:color-mix(in srgb,var(--accent) 55%,#fff)}
@container (min-width:860px){
  .site .s-cine-txt.is-right{left:auto;text-align:right}
  .site .s-cine-txt.is-right .s-cine-title,.site .s-cine-txt.is-right .s-cine-text{margin-left:auto}
  .site .s-cine-txt.is-picks{left:var(--pad);right:var(--pad)}
  .site .s-cine-picks{grid-template-columns:repeat(var(--cols,4),1fr);gap:clamp(14px,2cqi,28px);margin-top:18px}
  .site .s-cine-picks li{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:clamp(20px,2.4cqi,30px);min-height:clamp(200px,22cqi,280px);border:1px solid rgba(255,255,255,.22);border-radius:var(--radius);
    background:linear-gradient(160deg,rgba(255,255,255,.14),rgba(255,255,255,.03));backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
  .site .s-cine-picks em{margin-top:auto}
}

/* Repères */
.site .s-cine-rail{position:absolute;z-index:55;right:var(--pad);top:50%;translate:0 -50%;display:flex;flex-direction:column;align-items:flex-end;gap:14px;pointer-events:none}
.site .s-cine-count{font-size:11px;letter-spacing:.18em;font-variant-numeric:tabular-nums;color:rgba(255,255,255,.6)}
.site .s-cine-count b{color:#fff;font-weight:600}
.site .s-cine-ticks{display:flex;flex-direction:column;gap:7px}
.site .s-cine-ticks i{display:block;width:14px;height:1px;background:rgba(255,255,255,.4);transition:width .5s cubic-bezier(.2,.75,.15,1),background .4s;margin-left:auto}
.site .s-cine-ticks i.on{width:34px;background:var(--accent)}
.site .s-cine-bar{position:absolute;z-index:55;left:0;right:0;bottom:0;height:2px;background:rgba(255,255,255,.12)}
.site .s-cine-bar i{position:absolute;inset:0;transform-origin:0 50%;transform:scaleX(0);background:var(--btn-bg,var(--accent))}
.site .s-cine-cue{position:absolute;z-index:55;left:50%;bottom:22px;translate:-50% 0;display:flex;flex-direction:column;align-items:center;gap:10px;font-size:10px;letter-spacing:.3em;text-transform:uppercase;color:rgba(255,255,255,.75);transition:opacity .5s}
.site .s-cine-cue i{width:1px;height:38px;background:linear-gradient(rgba(255,255,255,.9),rgba(255,255,255,0));animation:s-cine-cue 2.2s cubic-bezier(.6,0,.3,1) infinite;transform-origin:top}
@keyframes s-cine-cue{0%{transform:scaleY(0)}45%{transform:scaleY(1);opacity:1}100%{transform:scaleY(1);opacity:0}}
.site .s-cine.is-moving .s-cine-cue{opacity:0}
.site .s-cine-rail{transition:opacity .4s}.site .s-cine.is-end .s-cine-rail{opacity:0}
.site .s-cine-txt.is-open .s-cine-title{max-width:12ch}
@container (max-width:859px){.site .s-cine{--cine-b:calc(96px + 4svh)}.site .s-cine-cue{bottom:76px}.site .s-cine-rail{top:calc(70px + 3svh);translate:none}.site .s-cine-ticks{display:none}.site .s-cine-txt.is-picks{right:var(--pad)}}

/* Style Élégance : centré, lumineux, passage en rond */
.site .s-cine-elegance .s-cine-txt.is-open{left:50%;right:auto;translate:-50% 0;width:min(100% - 2 * var(--pad),980px);max-width:none;text-align:center}
.site .s-cine-elegance .s-cine-txt.is-open .s-cine-title{margin:0 auto;max-width:13ch}
.site .s-cine-elegance .s-cine-txt.is-open .s-cine-text{margin-left:auto;margin-right:auto}
.site .s-cine-elegance .s-cine-kicker{display:inline-flex;align-items:center;gap:14px}
.site .s-cine-elegance .s-cine-kicker::before{content:"";width:28px;height:1px;background:currentColor;opacity:.7}
.site .s-cine-elegance .s-cine-txt.is-open .s-cine-kicker::after{content:"";width:28px;height:1px;background:currentColor;opacity:.7}
.site .s-cine-elegance .s-cine-txt.on .s-cine-kicker{letter-spacing:.32em}
.site .s-cine-elegance .s-cine-kicker{letter-spacing:.6em;transition:opacity 1s ease,transform 1s ease,letter-spacing 1.6s cubic-bezier(.2,.75,.15,1)}

.site .s-cine-elegance .s-cw.is-it>span{font-style:italic;color:color-mix(in srgb,var(--accent) 55%,#fff)}
.site .s-cine-roman{font-family:var(--display),Georgia,serif;font-size:15px;letter-spacing:.08em;color:color-mix(in srgb,var(--accent) 70%,#fff);margin-right:4px}

/* Style Énergie : repères d'écran, gros titres en capitales, rideau de lumière */
.site .s-cine-energie .s-cine-title{text-transform:uppercase;letter-spacing:-.01em;font-weight:800;line-height:.92;max-width:11ch}
.site .s-cine-energie .s-cine-label{margin:0 0 14px;font:600 12px/1.2 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.16em;text-transform:uppercase;color:#fff;clip-path:inset(0 100% 0 0);transition:clip-path .7s steps(18),opacity .2s!important;opacity:1;transform:none}
.site .s-cine-energie .s-cine-label i{font-style:normal;color:var(--accent)}
.site .s-cine-energie .s-cine-txt.on .s-cine-label{clip-path:inset(0 0 0 0)}
.site .s-cine-energie .s-cine-text{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13px;letter-spacing:.02em;line-height:1.7;max-width:46ch;text-transform:none}
.site .s-cine-energie .s-cine-hud{position:absolute;inset:0;z-index:54;pointer-events:none}
.site .s-cine-energie .s-cine-hud>i{position:absolute;width:22px;height:22px;border:0 solid rgba(255,255,255,.75)}
.site .s-cine-energie .s-cine-hud .tl{left:12px;top:calc(12px + 62px);border-left-width:1.5px;border-top-width:1.5px}
.site .s-cine-energie .s-cine-hud .tr{right:12px;top:calc(12px + 62px);border-right-width:1.5px;border-top-width:1.5px}
.site .s-cine-energie .s-cine-hud .bl{left:12px;bottom:14px;border-left-width:1.5px;border-bottom-width:1.5px}
.site .s-cine-energie .s-cine-hud .br{right:12px;bottom:14px;border-right-width:1.5px;border-bottom-width:1.5px}
.site .s-cine-energie .s-cine-clock{position:absolute;left:40px;bottom:16px;font:500 10px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.18em;color:rgba(255,255,255,.7)}
.site .s-cine-energie .s-cine-clock::before{content:"";display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--accent);margin-right:8px;vertical-align:1px;animation:s-cine-blink 1.2s steps(2) infinite}
@keyframes s-cine-blink{50%{opacity:0}}
.site .s-cine-energie .s-cine-count{font:700 clamp(28px,5cqi,54px)/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:-.02em;color:rgba(255,255,255,.35)}
.site .s-cine-energie .s-cine-count b{color:var(--accent);font-weight:700}
.site .s-cine-energie .s-cine-bar{height:3px}
.site .s-cine-energie .s-cine-picks li{border-radius:2px}
.site .s-cine-energie .s-cine-picks b{text-transform:uppercase;font-weight:800;letter-spacing:-.01em}
.site .s-cine-energie .s-cine-picks em{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--accent);font-weight:700}
.site .s-cine-energie .s-cine-pick-no{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--accent);opacity:1}
.site .s-cine-energie .s-cine-cue{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
@container (max-width:859px){.site .s-cine-energie .s-cine-clock,.site .s-cine-energie .s-cine-hud .bl,.site .s-cine-energie .s-cine-hud .br{display:none}}
@media (prefers-reduced-motion:reduce){.site .s-cine-door{position:absolute;top:-5%;bottom:-5%;left:50%;width:1px;translate:-50% 0;opacity:0;pointer-events:none;background:rgba(255,255,255,.9);
  box-shadow:0 0 24px 6px rgba(255,255,255,.25),0 0 90px 30px rgba(0,0,0,.45)}
.site .s-cine-grain{animation:none}}
`;
