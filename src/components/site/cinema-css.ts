/* Les styles : ajoutés à la feuille du site seulement quand l'option est allumée. */
export const CINEMA_CSS = `
.site .s-cine{position:relative;color:#fff;background:#060606;--cine-h:var(--cine-vh,100svh);--cine-b:clamp(64px,9svh,110px)}
.site .s-cine-stage{position:relative;height:max(560px,var(--cine-h));overflow:hidden;isolation:isolate;contain:paint}
.site .s-cine.is-live{height:calc(var(--cine-h) * (1 + var(--steps) * var(--cine-k,1.05)))}
.site .s-cine.is-live .s-cine-stage{position:sticky;top:0;height:var(--cine-h);min-height:0}
.site .s-cine-layer{position:absolute;inset:0;overflow:hidden;background:#060606}
.site .s-cine:not(.is-live) .s-cine-layer:not(:first-child){display:none}
.site .s-cine-layer img,.site .s-cine-layer>video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.06);transform-origin:50% 50%;will-change:transform;user-select:none;-webkit-user-drag:none}
.site .s-cine:not(.is-live) .s-cine-layer>video{display:none}
.site .s-cine-cut{position:absolute;top:0;height:2px;margin-top:-1px;z-index:3;opacity:0;pointer-events:none;background:linear-gradient(90deg,transparent,rgba(255,255,255,.95),transparent);box-shadow:0 0 18px 4px color-mix(in srgb,var(--accent,#fff) 70%,transparent)}
.site .s-cine:not(.is-live) .s-cine-layer img{animation:s-cine-in 2.4s cubic-bezier(.2,.7,.2,1) both}
@keyframes s-cine-in{from{transform:scale(1.16);opacity:.4}to{transform:scale(1.04);opacity:1}}
.site .s-cine.is-live .s-cine-layer:first-child{animation:s-cine-open 2s cubic-bezier(.2,.7,.2,1) both}
@keyframes s-cine-open{from{opacity:0;transform:scale(1.1)}to{opacity:1;transform:none}}
.site .s-cine-layer.is-picks img{filter:saturate(1.1) brightness(.92);height:62%;bottom:auto}
.site .s-cine-shade{position:absolute;inset:0;pointer-events:none;background:
  linear-gradient(180deg,rgba(0,0,0,.5) 0%,rgba(0,0,0,0) 26%,rgba(0,0,0,0) 46%,rgba(0,0,0,.78) 100%);
  box-shadow:inset 0 0 0 100vmax rgba(0,0,0,calc(var(--x,0) * .62))}
.site .s-cine-layer.is-picks .s-cine-shade{background:linear-gradient(180deg,rgba(0,0,0,.25) 0%,rgba(0,0,0,.05) 22%,rgba(0,0,0,.55) 42%,#070707 61%,#070707 100%)}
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
.site .s-cine-txt.is-picks{max-width:none}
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
.site .s-cine-skip{position:absolute;z-index:60;right:var(--pad);bottom:22px;display:inline-flex;align-items:center;gap:8px;padding:9px 14px 9px 16px;border-radius:99px;cursor:pointer;
  font:600 11px/1 inherit;font-family:inherit;letter-spacing:.14em;text-transform:uppercase;color:#fff;background:rgba(0,0,0,.38);border:1px solid rgba(255,255,255,.35);
  backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);transition:background .3s,transform .3s}
.site .s-cine-skip:hover{background:rgba(0,0,0,.6)}
.site .s-cine-skip i{font-style:normal;font-size:13px;animation:s-cine-bob 1.6s ease-in-out infinite}
@keyframes s-cine-bob{50%{transform:translateY(3px)}}
.site .s-cine-skip{transition:opacity .4s,background .3s}
.site .s-cine.is-end .s-cine-skip{opacity:0;pointer-events:none}
.site .s-cine-end{display:flex;flex-wrap:wrap;align-items:center;gap:12px 22px;margin-top:26px}
.site .s-cine-end .s-cine-cta{margin-top:0}
.site .s-cine-more{display:inline-flex;align-items:center;gap:8px;padding:10px 2px;cursor:pointer;background:none;border:0;border-bottom:1px solid currentColor;color:inherit;font:inherit;font-size:14px;font-weight:600;
  opacity:0;transform:translateY(14px);transition:opacity .8s ease .8s,transform .9s cubic-bezier(.2,.75,.15,1) .8s}
.site .s-cine-more i{font-style:normal;animation:s-cine-bob 1.6s ease-in-out infinite}
.site .s-cine-txt.on .s-cine-more{opacity:1;transform:none}
.site .s-cine:not(.is-live) .s-cine-skip{display:none}
.site .s-cine-magazine .s-cine-skip{color:var(--pink);background:rgba(255,255,255,.6);border-color:rgba(0,0,0,.15)}

.site .s-cine-txt.is-open .s-cine-title{max-width:12ch}
@container (max-width:859px){.site .s-cine{--cine-b:calc(96px + 4svh)}.site .s-cine-energie .s-cine-hud .tl{display:none}.site .s-cine-skip{bottom:auto;right:auto;left:var(--pad);top:calc(70px + 3svh);padding:7px 11px 7px 13px;font-size:10px}.site .s-cine-picks li{padding:12px 0}.site .s-cine-picks b{font-size:clamp(19px,5.4cqi,26px)}.site .s-cine-cue{bottom:76px}.site .s-cine-rail{top:calc(70px + 3svh);translate:none}.site .s-cine-ticks{display:none}.site .s-cine-txt.is-picks{right:var(--pad)}}

/* Style Élégance : centré, lumineux, passage en rond */
.site .s-cine-elegance .s-cine-txt.is-open{left:50%;right:auto;translate:-50% 0;width:min(100% - 2 * var(--pad),980px);max-width:none;text-align:center}
.site .s-cine-elegance .s-cine-txt.is-open .s-cine-title{margin:0 auto;max-width:13ch}
.site .s-cine-elegance .s-cine-txt.is-open .s-cine-text{margin-left:auto;margin-right:auto}
.site .s-cine-elegance .s-cine-kicker{display:inline-flex;align-items:center;gap:14px}
.site .s-cine-elegance .s-cine-kicker::before{content:"";width:28px;height:1px;background:currentColor;opacity:.7}
.site .s-cine-elegance .s-cine-txt.is-open .s-cine-kicker::after{content:"";width:28px;height:1px;background:currentColor;opacity:.7}
.site .s-cine-elegance .s-cine-txt.on .s-cine-kicker{letter-spacing:.32em}
.site .s-cine-elegance .s-cine-kicker{letter-spacing:.6em;transition:opacity 1s ease,transform 1s ease,letter-spacing 1.6s cubic-bezier(.2,.75,.15,1)}

.site .s-cw.is-it{padding-right:.14em;margin-right:-.14em}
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

/* Style Magazine : page claire, grand mot avec la photo glissée entre les lettres, petites photos dans la phrase */
.site .s-cine-magazine{--paper:#f2eee6;--pink:#17140f;--mag-hl:color-mix(in srgb,color-mix(in srgb,var(--accent) 35%,#ffd23f) 70%,transparent)}
.site .s-cine-magazine .s-cine-txt.is-open{transition:opacity .45s ease}
.site .s-cine-magazine.is-moving .s-cine-txt.is-open{opacity:0}
.site.is-cine-mag .s-nav{color:var(--pink);border-bottom-color:rgba(0,0,0,.1)}
.site.is-cine-mag .s-nav .s-links{color:rgba(0,0,0,.62)}
.site.is-cine-mag .s-nav .s-btn-line{color:var(--pink);border-color:rgba(0,0,0,.3)}
.site .s-cine-magazine .s-cine-layer.is-paper,.site .s-cine-magazine .s-cine-layer.is-picks{background:var(--paper)}
.site .s-cine-magazine .s-cine-layer.is-paper>img,.site .s-cine-magazine .s-cine-layer.is-paper>.s-cine-shade,
.site .s-cine-magazine .s-cine-layer.is-picks>img,.site .s-cine-magazine .s-cine-layer.is-picks>.s-cine-shade{display:none}
.site .s-cine-magazine .s-cine-layer.is-paper::after{content:"";position:absolute;inset:0;pointer-events:none;background:rgba(10,8,6,calc(var(--x,0) * .55))}
.site .s-cine.is-live.s-cine-magazine .s-cine-layer:first-child{animation:none}
.site .s-cine-magazine .s-cine-vignette{opacity:.45}
.site .s-cine-magazine .s-cine-grain{opacity:.07;mix-blend-mode:multiply}
.site .s-mag-mast{position:absolute;left:0;right:0;top:calc(72px + 5svh);display:flex;flex-direction:column;align-items:center;
  font-size:min(calc(122cqi / max(var(--len,6),4)),19svh,240px)}
.site .s-mag-word{display:block;font-size:1em;line-height:.86;letter-spacing:-.045em;color:var(--pink);white-space:nowrap;font-weight:var(--dw);
  animation:s-mag-word 1.4s cubic-bezier(.2,.75,.15,1) both}
@keyframes s-mag-word{from{opacity:0;letter-spacing:.06em;filter:blur(8px)}to{opacity:1;letter-spacing:-.045em;filter:none}}
.site .s-mag-card{position:relative;z-index:2;margin:-.56em 0 0;width:min(40cqi,27svh,300px);aspect-ratio:4/5;border-radius:14px;overflow:hidden;rotate:-4deg;
  box-shadow:0 30px 60px -18px rgba(30,20,10,.45),0 2px 6px rgba(0,0,0,.12);animation:s-mag-card 1.5s .25s cubic-bezier(.2,.75,.15,1) both}
.site .s-mag-card img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.04)}
@keyframes s-mag-card{from{opacity:0;translate:0 40px;rotate:-14deg;scale:.86}to{opacity:1;translate:0 0;rotate:-4deg;scale:1}}
.site .s-mag-mast.no-word{top:calc(80px + 6svh)}
.site .s-mag-mast.no-word .s-mag-card{margin:0;width:min(52cqi,34svh,380px)}
.site .s-mag-star{position:absolute;left:9%;top:1.2em;font-size:clamp(30px,7cqi,56px);line-height:1;color:var(--pink);opacity:.85;animation:s-mag-spin 14s linear infinite}
.site .s-mag-star::before{content:"✳";font-style:normal}
@keyframes s-mag-spin{to{rotate:360deg}}
.site .s-cine-magazine .s-cine-txt.is-open{color:var(--pink);max-width:min(100%,720px)}
.site .s-cine-magazine .s-cine-txt.is-open .s-cine-title{color:var(--pink);text-shadow:none;font-size:clamp(26px,6.9cqi,58px);line-height:1.14;max-width:21ch;letter-spacing:-.015em;text-wrap:pretty}
.site .s-cine-magazine .s-cine-txt.is-open .s-cine-kicker{color:rgba(0,0,0,.55)}
.site .s-cine-magazine .s-cine-txt.is-open .s-cine-text{color:var(--pink)}
.site .s-cine-magazine .s-cine-txt.on .s-cine-text{opacity:.72}
.site .s-cine-magazine .s-cine-kicker{display:inline-flex;align-items:center;gap:12px;letter-spacing:.22em}
.site .s-cine-magazine .s-cine-roman{font-family:inherit;font-size:11.5px;letter-spacing:.12em;color:inherit;padding:4px 8px;border:1px solid currentColor;border-radius:99px}
.site .s-cine-magazine .s-cw.is-it>span{font-style:italic}
.site .s-mag-chip{display:inline-block;width:1.55em;height:.92em;border-radius:99px;overflow:hidden;vertical-align:-.06em;position:relative;
  box-shadow:0 0 0 2px var(--paper),0 6px 14px -6px rgba(0,0,0,.35);transform:scale(0);transition:transform .8s cubic-bezier(.3,1.5,.4,1);transition-delay:calc(var(--w) * 70ms + 450ms)}
.site .s-mag-chip img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.site .s-cine-txt.on .s-mag-chip{transform:none}
.site .s-cine:not(.is-live) .s-mag-chip{transform:none}
.site .s-cine-magazine .s-cw.is-hl>span{background:linear-gradient(var(--mag-hl),var(--mag-hl)) no-repeat 0 86%/0% 42%;padding:0 .06em;margin:0 -.06em}
.site .s-cine-magazine .s-cine-txt.on .s-cw.is-hl>span{background-size:100% 42%;transition:transform .9s cubic-bezier(.2,.75,.15,1) calc(var(--w) * 70ms + 80ms),background-size 1.1s cubic-bezier(.6,0,.2,1) 1.3s}
.site .s-cine:not(.is-live).s-cine-magazine .s-cw.is-hl>span{background-size:100% 42%}
.site .s-cine-magazine .s-cine-rail,.site .s-cine-magazine .s-cine-cue,.site .s-cine-magazine .s-cine-bar{mix-blend-mode:difference}
.site .s-cine-magazine .s-cine-txt.is-picks{color:var(--pink)}
.site .s-cine-magazine .s-cine-txt.is-picks .s-cine-kicker{color:rgba(0,0,0,.55)}
.site .s-cine-magazine .s-cine-picks li{border-bottom-color:rgba(0,0,0,.14)}
.site .s-cine-magazine .s-cine-picks em{color:var(--pink);font-style:italic}
@container (min-width:860px){
  .site .s-mag-mast{top:calc(84px + 4svh)}
  .site .s-cine-magazine .s-cine-picks li{background:#fff;border-color:rgba(0,0,0,.08);backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:0 20px 40px -24px rgba(0,0,0,.25)}
  .site .s-cine-magazine .s-cine-txt.is-open{left:var(--pad);right:auto;bottom:calc(var(--cine-b) - 10px)}
}

/* Clarté (07/12) : une seule invitation bien visible à faire défiler, moins de décor sur téléphone */
.site .s-cine-cue{flex-direction:row;gap:10px;padding:11px 18px 11px 14px;border-radius:99px;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.3);
  backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);font-size:12px;font-weight:600;letter-spacing:.12em;color:#fff;box-shadow:0 10px 30px -10px rgba(0,0,0,.6);
  animation:s-cine-cue-in .8s 1.6s cubic-bezier(.2,.75,.15,1) backwards}
@keyframes s-cine-cue-in{from{opacity:0;translate:-50% 12px}to{opacity:1;translate:-50% 0}}
.site .s-cine-cue b{font-size:16px;line-height:1;animation:s-cine-bob 1.2s ease-in-out infinite}
.site .s-cine-cue .s-cine-hand{width:16px;height:24px;border:2px solid #fff;border-radius:10px;position:relative;background:none;animation:none;transform:none}
.site .s-cine-cue .s-cine-hand::after{content:"";position:absolute;left:50%;top:4px;width:3px;height:6px;margin-left:-1.5px;border-radius:2px;background:#fff;animation:s-cine-wheel 1.4s ease-in-out infinite}
@keyframes s-cine-wheel{0%{opacity:0;transform:translateY(-2px)}30%{opacity:1}100%{opacity:0;transform:translateY(8px)}}
.site .s-cine-skip{font-size:10px;padding:7px 12px;letter-spacing:.12em;background:rgba(0,0,0,.3);border-color:rgba(255,255,255,.22);opacity:.85}
.site .s-cine-skip i{animation:none}
.site .s-cine-magazine .s-cine-cue{mix-blend-mode:normal;color:var(--pink);background:rgba(255,255,255,.75);border-color:rgba(0,0,0,.12)}
.site .s-cine-magazine .s-cine-cue .s-cine-hand{border-color:var(--pink)}.site .s-cine-magazine .s-cine-cue .s-cine-hand::after{background:var(--pink)}
@container (max-width:859px){
  .site .s-cine-cue{bottom:calc(var(--cine-b) - 74px)}
  .site .s-cine{--cine-b:calc(150px + 3svh)}
  .site .s-cine-txt.is-picks{bottom:calc(96px + 4svh)}
  .site .s-cine-text{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;font-size:14px}
  .site .s-cine-energie .s-cine-text{font-size:12.5px;line-height:1.6}
  .site .s-cine-giants span{-webkit-text-stroke-color:rgba(255,255,255,.28)!important;font-size:clamp(80px,24cqi,200px)}
  .site .s-cine-energie .s-cine-giants span{-webkit-text-stroke:1px color-mix(in srgb,var(--accent) 45%,rgba(255,255,255,.3))!important}
  .site .s-cine-txt.is-open .s-cine-title{font-size:clamp(34px,10cqi,64px)}
}

/* Ça bouge même sans toucher : la photo respire doucement, le grand mot glisse, comme une vidéo */
.site .s-cine.is-live .s-cine-layer:not(.is-paper):not(.is-picks)>img{animation:s-cine-breathe 7s ease-in-out infinite alternate}
@keyframes s-cine-breathe{from{scale:1}to{scale:1.07}}
.site .s-cine.is-live .s-cine-giants span{animation:s-cine-drift 9s ease-in-out infinite alternate}
@keyframes s-cine-drift{from{translate:0 0}to{translate:-9% 0}}
.site .s-cine.is-live .s-cine-txt.is-open.on .s-cine-title{animation:s-cine-float 6s 2s ease-in-out infinite alternate}
@keyframes s-cine-float{to{translate:0 -6px}}

/* Intro vidéo du métier : avance image par image au défilement, puis laisse place aux photos */
.site .s-cine-video{position:absolute;inset:0;z-index:30;background:#000;will-change:opacity}
.site .s-cine-video video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.site .s-cine-video .s-cine-video-bg{display:none}
.site .s-cine.is-wide .s-cine-video .s-cine-video-main{object-fit:contain;filter:drop-shadow(0 30px 80px rgba(0,0,0,.6))}
.site .s-cine.is-wide .s-cine-video .s-cine-video-bg{display:block;filter:blur(40px) brightness(.45) saturate(1.2);transform:scale(1.2)}
.site .s-cine-video .s-cine-shade{background:linear-gradient(180deg,rgba(0,0,0,.45) 0%,rgba(0,0,0,0) 30%,rgba(0,0,0,0) 62%,rgba(0,0,0,.7) 100%)}
.site .s-cine-introtitle{position:absolute;left:var(--pad);right:var(--pad);bottom:calc(var(--cine-b) + 10px);margin:0;text-align:center;color:#fff;
  font-size:clamp(40px,11cqi,120px);line-height:.95;letter-spacing:-.02em;text-shadow:0 4px 40px rgba(0,0,0,.4);animation:s-cine-open 1.6s cubic-bezier(.2,.7,.2,1) both}
.site .s-cine-energie .s-cine-introtitle{text-transform:uppercase;font-weight:800}
.site .s-cine-words{position:absolute;left:var(--pad);right:var(--pad);bottom:calc(var(--cine-b) + 10px);height:clamp(70px,22cqi,170px);pointer-events:none}
.site .s-cine-word{position:absolute;inset:auto 0 0 0;margin:0;opacity:0;text-align:center;color:#fff;will-change:opacity,transform}
.site .s-cine-word small{display:block;margin-bottom:8px;font-size:11px;letter-spacing:.3em;opacity:.75;font-variant-numeric:tabular-nums}
.site .s-cine-word small::before,.site .s-cine-word small::after{content:"";display:inline-block;vertical-align:middle;width:22px;height:1px;margin:0 10px;background:var(--accent,#ff5b1f)}
.site .s-cine-word span{display:block;font-size:clamp(34px,10cqi,104px);line-height:.95;letter-spacing:-.02em;text-shadow:0 4px 40px rgba(0,0,0,.5)}
.site .s-cine-energie .s-cine-word span{text-transform:uppercase;font-weight:800}
.site .s-cine-texts,.site .s-cine-giants{transition:opacity .5s ease}
.site .s-cine.is-intro .s-cine-texts,.site .s-cine.is-intro .s-cine-giants{opacity:0;pointer-events:none}
.site .s-cine:not(.is-live) .s-cine-video{display:none}
@media (prefers-reduced-motion:reduce){.site .s-cine-door{position:absolute;top:-5%;bottom:-5%;left:50%;width:1px;translate:-50% 0;opacity:0;pointer-events:none;background:rgba(255,255,255,.9);
  box-shadow:0 0 24px 6px rgba(255,255,255,.25),0 0 90px 30px rgba(0,0,0,.45)}
.site .s-cine-grain{animation:none}}
`;
