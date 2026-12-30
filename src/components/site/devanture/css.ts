/* Styles de la mise en page « devanture ». Chargés après SITE_CSS, et seulement quand elle est active. */
export const DEVANTURE_CSS = `
.dv{font-size:17px}
.dv.site{--pad:max(clamp(22px,5cqi,72px),calc((100cqi - 1440px) / 2));--gap:clamp(60px,7cqi,108px);font-variant-numeric:lining-nums}
.dv.site .s-wrap{max-width:none}
.dv.site .s-section{padding:var(--gap) 0}
.dv.site .s-display{line-height:1.08}
.dv.site .s-h2{font-size:clamp(36px,4.6cqi,64px);line-height:1.05}
.dv.site .s-eyebrow{font-size:16px;letter-spacing:0;text-transform:none;font-weight:600}
.dv.site .s-link::after{content:none}
.dv.site .s-head{text-align:left;margin-left:0}
.dv.site .s-btn{font-size:17px;font-weight:700;padding:15px 26px}
.dv ul,.dv ol,.dv dl{list-style:none;margin:0;padding:0}
.dv a:focus-visible{outline:3px solid currentColor;outline-offset:3px}

/* Enseigne */
.dv .d-sign{position:relative;background:var(--band);color:var(--on-band);padding:0 var(--pad)}
.dv .d-nav{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:4px 28px;padding:16px 0 0;font-size:17px;font-weight:500}
.dv .d-nav a{padding:10px 0}
.dv .d-nav a:hover{text-decoration:underline;text-underline-offset:5px}
.dv .d-nav .d-nav-cta{font-weight:700;border:2px solid currentColor;border-radius:var(--btn-radius);padding:8px 18px;margin-left:8px}
.dv .d-nav .d-nav-cta:hover{background:var(--on-band);color:var(--band);text-decoration:none}
.dv .d-name{margin:0;font-size:min(216px,calc((100cqi - 2 * var(--pad)) / (var(--m) * var(--g))));line-height:.95!important;text-wrap:balance;animation:d-name .7s cubic-bezier(.2,.8,.2,1) both}
@container (min-width:900px){.dv .d-name{font-size:min(216px,calc((100cqi - 2 * var(--pad)) / (var(--n) * var(--g))))}}
@keyframes d-name{from{transform:translateY(38%);opacity:0}}
@container (max-width:699px){
  .dv .d-nav{justify-content:flex-start;gap:0 20px;padding-top:8px;font-size:16px}
  .dv .d-nav .d-nav-cta{display:none}
}

/* Repères : ouvert ou fermé, adresse, téléphone */
.dv .d-now{display:grid;gap:8px;font-size:17px}
.dv .d-now a:hover{text-decoration:underline;text-underline-offset:4px}
.dv.site .s-open{font-size:17px;padding:0;background:none;gap:10px}
.dv .d-pitch>p{font-size:clamp(18px,1.6cqi,21px);line-height:1.55;margin:0;max-width:44ch;text-wrap:pretty}

/* L'offre */
.dv .d-offer{padding:var(--gap) 0}
.dv .d-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 40px;margin-bottom:clamp(28px,4cqi,56px)}
.dv .d-head p{margin:0;color:var(--muted);max-width:52ch}
.dv .d-cat h3{font-size:clamp(24px,2.3cqi,31px);font-weight:var(--dw);margin:0}
.dv .d-line{display:flex;justify-content:space-between;align-items:baseline;gap:20px;font-weight:700;font-size:19px;line-height:1.3}
.dv .d-line b{white-space:nowrap;font-variant-numeric:tabular-nums}
.dv .d-list p,.dv .d-shelf p{margin:4px 0 0;color:var(--muted);font-size:16px;line-height:1.45;max-width:38ch}
.dv .d-list p.d-small,.dv .d-shelf p.d-small{font-size:14.5px}
.dv .is-out .d-item{text-decoration:line-through}
.dv .s-order-cta{justify-content:flex-start}

/* La maison */
.dv .d-house{display:grid;background:var(--surface)}
.dv .d-house>img{width:100%;height:100%;object-fit:cover;aspect-ratio:5/4}
.dv .d-house-text{padding:clamp(44px,6cqi,96px) var(--pad)}
.dv .d-house-text>p{max-width:58ch;margin:20px 0 0;line-height:1.6;text-wrap:pretty}
.dv .d-house dl{margin-top:36px;display:grid;gap:18px;max-width:58ch}
.dv .d-house dt{font-weight:700}
.dv .d-house dd{margin:2px 0 0;color:var(--muted)}
@container (min-width:900px){
  .dv .d-house{grid-template-columns:5fr 7fr}
  .dv .d-house>img{aspect-ratio:auto;position:absolute;inset:0}
  .dv .d-house:has(>img){position:relative}
  .dv .d-house>img{width:41.666%}
  .dv .d-house>img~.d-house-text{grid-column:2}
  .dv .d-house:not(:has(>img)) .d-house-text{grid-column:1/-1}
  .dv .d-house-text{padding-left:clamp(48px,7cqi,112px)}
}

/* Photos */
.dv .d-gallery{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.dv .d-gallery img{flex:0 0 82%;height:min(96cqi,420px);object-fit:cover;scroll-snap-align:center}
@container (min-width:900px){
  .dv .d-gallery{display:grid;grid-auto-flow:column;grid-auto-columns:1fr}
  .dv .d-gallery.n3{grid-auto-columns:auto;grid-template-columns:4fr 5fr 3fr}
  .dv .d-gallery img{width:100%;height:clamp(300px,34cqi,500px)}
}

/* Venir */
.dv .d-visit{padding:var(--gap) 0}
.dv .d-visit-grid{display:grid;gap:44px;margin-top:clamp(28px,3.5cqi,48px)}
.dv .d-week li{display:grid;grid-template-columns:auto 1fr;gap:5px 16px;padding:9px 0;align-items:baseline}
.dv .d-week li>div{grid-area:2/1/3/3;position:relative;height:8px;background:var(--surface)}
.dv .d-week li i{position:absolute;inset-block:0;background:var(--accent)}
.dv .d-week li b{font-weight:500;display:flex;flex-wrap:wrap;gap:0 14px;justify-content:flex-end}
.dv .d-week li b span{white-space:nowrap}
.dv .d-week .is-closed{color:var(--muted)}
.dv .d-week .is-today>span,.dv .d-week .is-today>b{font-weight:800}
.dv .d-week dl div{display:flex;justify-content:space-between;gap:20px;padding:10px 0}
.dv .d-week dd{margin:0}
.dv address{font-style:normal}
.dv address p>span{display:block}
.dv address p{margin:0 0 14px;font-size:clamp(24px,2.3cqi,32px)}
.dv address .s-btn{margin-top:10px}
@container (min-width:900px){
  .dv .d-visit-grid{grid-template-columns:7fr 4fr;gap:clamp(56px,8cqi,120px)}
  .dv .d-week li{grid-template-columns:6em 1fr 15.5em;padding:7px 0;align-items:center}
  .dv .d-week li>div{grid-area:auto;height:20px}
  .dv .d-week li b{justify-content:flex-start}
}

/* Fin de page : on referme sur la couleur de l'enseigne */
.dv.site .s-band{text-align:left;padding:var(--gap) 0 clamp(40px,5cqi,64px)}
.dv.site .s-band-inner{align-items:flex-start}
.dv.site .s-band p{text-wrap:balance;opacity:1;margin:18px 0 28px;font-size:18px}
.dv.site .s-band .s-h2{max-width:18ch}
.dv.site .s-footer{background:var(--band);color:var(--on-band);padding:0 0 clamp(104px,10cqi,40px);font-size:16px}
.dv.site .s-footer-row{border-top:1px solid color-mix(in srgb,var(--on-band) 35%,transparent)}
.dv.site .s-copy{opacity:1;font-size:15px}
.dv.site .s-legal-links a{color:inherit;font-size:15px}
@container (max-width:859px){.dv.site .s-footer:has(+ .s-dock){margin-bottom:-78px}}

/* Questions : le titre à gauche, les réponses à droite */
.dv.site .s-faq .s-head{margin-bottom:28px}
.dv.site .s-faq-list{max-width:none;margin:0;width:100%}
@container (min-width:900px){.dv.site .s-faq .s-wrap{display:grid;grid-template-columns:4fr 8fr;gap:48px}.dv.site .s-faq .s-head{margin:0}}
.dv.site .s-faq + .d-visit{padding-top:0}

/* ---------- Restaurant : l'ardoise sur le trottoir ---------- */
.dv-resto{font-size:19px}
.dv-resto .d-nav,.dv-resto .d-now,.dv-resto.site .s-open,.dv-resto .d-list p{font-size:18px}
.dv-resto .d-pitch>p{font-size:clamp(20px,1.7cqi,24px);line-height:1.45}
.dv-resto .d-line{font-size:21px}
.dv-resto.site .s-btn{font-size:19px}
.dv-resto .d-front{position:relative;display:grid;padding-bottom:8px}
.dv-resto .d-window{width:100%;height:clamp(250px,64cqi,420px);object-fit:cover;object-position:62% 50%}
.dv-resto .d-slate{position:relative;margin:-64px 18px 0;background:#22282a;color:#f3f4f0;border:9px solid #6d4526;padding:26px 24px 28px;box-shadow:0 18px 30px -14px rgba(20,8,6,.55);transform-origin:50% 0;animation:d-slate .8s .25s cubic-bezier(.3,1.5,.5,1) both}
@keyframes d-slate{from{transform:rotate(-1.8deg) translateY(-14px);opacity:0}}
.dv-resto .d-slate h1{margin:0;font-size:clamp(33px,3.1cqi,44px);text-wrap:balance}
.dv-resto .d-slate ul{margin:20px 0 26px;display:grid;gap:11px;font-size:20px;line-height:1.3}
.dv-resto .d-slate li{display:flex;justify-content:space-between;align-items:baseline;gap:18px}
.dv-resto .d-slate li b{white-space:nowrap;font-variant-numeric:tabular-nums}
.dv-resto .d-slate .s-btn{width:100%}
.dv-resto .d-pitch{display:grid;gap:24px;padding:36px var(--pad) 0}
.dv-resto .d-name{padding:.02em 0 .1em}
.dv-resto .d-cats{display:grid;gap:44px}
.dv-resto .d-cat h3{color:var(--accent);margin-bottom:16px}
.dv-resto .d-list{display:grid;gap:20px}
@container (min-width:900px){
  .dv-resto .d-window{grid-area:1/1/2/3;height:clamp(400px,34cqi,540px);object-position:50% 62%}
  .dv-resto .d-slate{grid-area:1/2/3/3;align-self:start;margin:clamp(90px,10.6cqi,170px) var(--pad) 0 0;padding:34px 34px 36px}
  .dv-resto .d-front{grid-template-rows:auto auto;grid-template-columns:minmax(0,1fr) calc(clamp(380px,33cqi,480px) + var(--pad))}
  .dv-resto .d-pitch{grid-area:2/1/3/2;grid-template-columns:minmax(0,6fr) minmax(0,5fr);gap:48px;padding:40px 56px 0 var(--pad)}
  .dv-resto .d-cats{grid-template-columns:repeat(var(--cats),minmax(0,1fr));gap:56px clamp(36px,5cqi,72px)}
}

/* ---------- Boulangerie : le torchon rayé et les étiquettes ---------- */
.dv-boulange .d-name{padding:.04em 0 .22em}
.dv-boulange .d-sign{padding-bottom:30px}
.dv-boulange .d-sign::after{content:"";position:absolute;inset:auto 0 0;height:30px;background:linear-gradient(#fff 0 4px,transparent 4px 9px,#b6c8d4 9px 21px,transparent 21px 26px,#fff 26px)}
.dv-boulange .d-front{display:grid}
.dv-boulange .d-pitch{display:grid;gap:22px;align-content:center;justify-items:start;padding:20px var(--pad) 8px}
.dv-boulange .d-pitch h1{margin:0;font-size:clamp(35px,3.4cqi,56px);font-weight:400;text-wrap:balance}
.dv-boulange .d-pitch .d-now{margin-top:10px}
.dv-boulange .d-case{position:relative;order:-1;padding-bottom:44px}
.dv-commerce .d-sign{padding-bottom:0}.dv-commerce .d-sign::after{content:none}
.dv-boulange .d-window{width:100%;height:clamp(270px,70cqi,440px);object-fit:cover;object-position:70% 50%}
.dv .d-tags{display:flex;align-items:flex-end;gap:12px}
.dv .d-tag{position:relative;display:grid;gap:2px;justify-items:center;text-align:center;background:#1d2021;color:#fff;border-radius:22px 22px 5px 5px;padding:24px 18px 13px;min-width:104px;max-width:190px;font-size:16px;line-height:1.2;box-shadow:0 10px 16px -8px rgba(10,20,28,.55)}
.dv .d-tag::before{content:"";position:absolute;top:9px;width:9px;height:9px;border-radius:50%;background:var(--bg)}
.dv .d-tag b{font-weight:400;font-size:27px;white-space:nowrap}
.dv .d-tag.is-out{opacity:.55}
.dv .d-case .d-tags{position:absolute;inset:auto var(--pad) 18px;justify-content:center;gap:10px}
.dv .d-case .d-tag{animation:d-tag .5s calc(.35s + var(--k) * .12s) cubic-bezier(.3,1.5,.5,1) both}
@keyframes d-tag{from{transform:translateY(30px);opacity:0}}
@container (max-width:699px){.dv .d-case .d-tag{flex:1 1 0;min-width:0;padding-inline:8px;font-size:14.5px}.dv .d-case .d-tag b{font-size:22px}}
.dv-boulange .d-front{position:relative}
.dv-boulange .d-cats{display:grid;gap:44px}
.dv-boulange .d-shelf{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr));margin-top:18px;row-gap:26px}
.dv-boulange .d-shelf-item{display:grid;grid-template-rows:subgrid;grid-row:span 2;align-content:start;row-gap:0}
.dv-boulange .d-shelf{overflow-x:clip}
.dv-boulange .d-shelf-item .d-tags{position:relative;border-bottom:7px solid #b6c8d4;padding-right:12px}
.dv-boulange .d-shelf-item:last-child .d-tags::after{content:"";position:absolute;left:100%;bottom:-7px;width:100cqi;height:7px;background:#b6c8d4}
.dv-boulange .d-shelf-item .d-tag{box-shadow:none;width:100%;max-width:230px}
.dv-boulange .d-shelf p{margin-top:12px;padding-right:16px}
@container (min-width:900px){
  .dv-boulange .d-front{grid-template-columns:5fr 7fr}
  .dv-boulange .d-pitch{padding:36px clamp(32px,4cqi,64px) 40px var(--pad)}
  .dv-boulange .d-case{order:0;padding:0;min-height:clamp(460px,41cqi,680px)}
  .dv-boulange .d-window{position:absolute;inset:0;height:100%}
  .dv .d-case .d-tags{inset:auto 32px 28px;gap:16px}
  .dv .d-case .d-tag{min-width:150px;font-size:17px;padding:28px 22px 15px}
  .dv .d-case .d-tag b{font-size:34px}
  .dv-boulange .d-cat{display:grid;grid-template-columns:3fr 9fr;gap:32px;align-items:start}
  .dv-boulange .d-shelf{margin-top:0;grid-template-columns:repeat(var(--shelf),minmax(0,1fr))}
  .dv-boulange .d-shelf-item .d-tag{font-size:18px;padding:28px 20px 16px}
  .dv-boulange .d-shelf-item .d-tag b{font-size:36px}
}

/* ---------- Coiffeur : le miroir et le nuancier ---------- */
.dv-salon .d-name{padding:0 0 .12em}
.dv-salon .d-front{display:grid;background:var(--band);color:var(--on-band)}
.dv-salon .d-pitch{display:grid;gap:22px;align-content:center;justify-items:start;padding:8px var(--pad) 36px}
.dv-salon .d-pitch h1{margin:0;font-size:clamp(33px,3.7cqi,54px);font-weight:400;text-wrap:balance}
.dv-salon .d-pitch .d-now{margin-top:10px}
.dv-salon .d-case{display:flex;align-items:center;justify-content:center;gap:clamp(18px,3cqi,44px);order:-1;padding:30px var(--pad) 34px}
.dv-salon .d-mirror{flex:none;border-radius:50%;overflow:hidden;aspect-ratio:5/7;border:clamp(7px,.9cqi,13px) solid #fff;background:#fff;animation:d-light 1s .3s ease-out both}
.dv-salon .d-mirror img{width:100%;height:100%;object-fit:cover}
.dv-salon .d-mirror:nth-child(1){width:min(46cqi,340px)}
.dv-salon .d-mirror:nth-child(1) img{object-position:8% 50%}
.dv-salon .d-mirror:nth-child(2){width:min(25cqi,190px);animation-delay:.6s}
@keyframes d-light{from{box-shadow:0 0 0 0 rgba(255,255,255,0)}}
.dv-salon .d-mirror{box-shadow:0 0 clamp(26px,4cqi,56px) clamp(4px,.8cqi,12px) rgba(255,255,255,.85)}
.dv-salon .d-cats{display:grid;gap:40px}
.dv-salon .d-list{display:grid;gap:22px;margin-top:16px}
.dv-salon .d-strand{display:flex;align-items:center;gap:12px;margin-top:9px;min-height:28px}
.dv-salon .d-strand i{display:block;height:22px;flex:0 0 auto;max-width:calc(100% - 5.2em);border-radius:3px 20px 20px 3px;background:repeating-linear-gradient(1deg,rgba(255,255,255,.2) 0 1px,transparent 1px 3px,rgba(0,0,0,.13) 3px 4px,transparent 4px 6px),var(--hair);transition:filter .2s}
.dv-salon .d-strand:hover i{filter:brightness(1.15)}
.dv-salon .d-strand em{font-style:normal;font-size:16px;font-variant-numeric:tabular-nums;white-space:nowrap}
.dv-salon .t0{--hair:#3a2418}.dv-salon .t1{--hair:#6e3f22}.dv-salon .t2{--hair:#a8481f}.dv-salon .t3{--hair:#d9a441}.dv-salon .t4{--hair:#8a6a4c}
@container (min-width:900px){
  .dv-salon .d-front{grid-template-columns:6fr 6fr}
  .dv-salon .d-pitch{padding:24px 24px 72px var(--pad)}
  .dv-salon .d-case{order:0;padding:20px calc(var(--pad) + 12px) 72px 0;justify-content:flex-end;align-items:flex-end}
  .dv-salon .d-mirror:nth-child(1){width:clamp(260px,25cqi,370px)}
  .dv-salon .d-mirror:nth-child(2){width:clamp(130px,12.5cqi,190px)}
  .dv-salon .d-cat{display:grid;grid-template-columns:3fr 11fr;gap:32px;align-items:start}
  .dv-salon .d-cat h3{line-height:1.3!important}
  .dv-salon .d-list{margin-top:0}
  .dv-salon .d-list li{display:grid;grid-template-columns:15em minmax(0,1fr) 4.5em;column-gap:28px;align-items:center}
  .dv-salon .d-line{display:contents}
  .dv-salon .d-line span,.dv-salon .d-line b{font-weight:700;font-size:18px}
  .dv-salon .d-line b{grid-area:1/3;text-align:right}
  .dv-salon .d-list p{grid-column:1;grid-row:2;margin:0}
  .dv-salon .d-strand{grid-area:1/2/3/3;margin:0}
  .dv-salon .d-strand i{height:26px}
}
/* la lumière du miroir déborde sur l'enseigne, sans passer sur les lettres */
.dv-salon .d-sign{position:static}
.dv-salon .d-front{position:relative}
.dv-salon .d-name,.dv-salon .d-nav{position:relative;z-index:1}
/* Sans photo : la couleur de l'enseigne descend et porte l'objet du métier */
.dv-resto .d-bare{background:linear-gradient(var(--band) 0 210px,transparent 210px)}
.dv-resto .d-bare .d-slate{margin-top:6px}
.dv-boulange .d-bare .d-case{padding:34px var(--pad) 0;background:var(--surface)}
.dv-boulange .d-bare .d-tags{position:static;border-bottom:9px solid #b6c8d4}
@container (min-width:900px){
  .dv-resto .d-bare{background:var(--band);color:var(--on-band);padding-bottom:56px}
  .dv-resto .d-bare .d-slate{grid-area:1/2;margin-top:0;z-index:1}
  .dv-resto .d-bare .d-pitch{grid-area:1/1;align-content:center;padding-top:0}
  .dv-boulange .d-bare .d-case{display:grid;align-content:end;min-height:380px;padding:0 var(--pad) 48px 48px}
  .dv-salon .d-bare{grid-template-columns:1fr}
}

/* Les sections d'options gardent le même ton : pas d'apparition au défilement, pas de petites capitales espacées */
.dv.site.motion [data-r]{opacity:1;transform:none;clip-path:none;transition:none}
.dv.site *{text-transform:none!important}
.dv.site :not(.s-display):not(.s-display *){letter-spacing:0!important}
.dv.site .s-field>span{font-size:15px}

@media (prefers-reduced-motion:reduce){.dv *{animation:none!important}}
`;
