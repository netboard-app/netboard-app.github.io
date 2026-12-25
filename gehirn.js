/* Personengehirn: Spinnennetz wie in Obsidian. Eigenes Modul.
   Aufruf:  var g = Gehirn(box, D, {kreisVon, oeffnen:function(id){...}, unten:function(){...}});   g.stop() beim Verlassen.
   Personen sind Punkte in der Farbe ihrer Gruppe. Wer zum selben Thema gehört (Immobilien, Bau ...), liegt nah beieinander und ist fein vernetzt.
   Firma, Ort und Event sind kleine Ringe, an denen alle hängen, die das teilen. */
(function(){
"use strict";

var KREISE=[["persoenlich","Persönlich"],["digital","Digital"],["einseitig","Einseitig"],["neu","Neu"]];
var ARTEN=[["thema","Themengruppen"],["kennt","Wer wen kennt"],["firma","Firma"],["ort","Ort"],["event","Event"]];
var DABEI=["ausgewaehlt","eingeladen","zugesagt","erschienen"];
var OHNE="Ohne Thema";

/* Reihenfolge zählt: der erste Treffer gewinnt (Maschinenbau ist Industrie, Wohnungsbau ist Immobilien). */
var THEMEN=[
  ["Gesundheit und Pflege",/gesund|pflege|reha|sanität|arzt|ärzt|apothek|klinik|medizin|fitness|therap|senior/],
  ["Finanzen",/finanz|bank|sparkasse|versicher|invest|kapital|vermögen|kredit/],
  ["Recht und Steuer",/anwalt|anwält|kanzlei|jurist|steuer|notar|wirtschaftsprüf/],
  ["IT",/\bit\b|software|informatik|digital/],
  ["Energie",/energie|solar|photovolt|stadtwerk/],
  ["Industrie",/industrie|maschinenbau|anlagenbau|fertigung|produktion|metall|automobil|fahrzeug/],
  ["Immobilien",/immobil|wohn|makler|projektentw|bauträger|hausverwalt|facility|liegenschaft/],
  ["Bau",/bau|handwerk|architekt|sanier|elektro|dachdeck|sanitär|maler/],
  ["Marketing und Medien",/marketing|medien|werbung|agentur|presse|verlag/],
  ["Handel",/handel|vertrieb/],
  ["Verband und Politik",/verband|politik|kammer|verein|kommun/],
  ["Sport",/sport|fußball|golf/]
];

function themaVon(p,evThema){
  var texte=[p.branche,p.rolle,(p.tags||[]).join(" "),p.firma,evThema];
  for(var i=0;i<texte.length;i++){
    var t=String(texte[i]||"").toLowerCase(); if(!t) continue;
    for(var j=0;j<THEMEN.length;j++) if(THEMEN[j][1].test(t)) return THEMEN[j][0];
  }
  return String(p.branche||"").trim()||OHNE;
}

var CSS=[
 /* :where hat keine Spezifität, die Farben der App gewinnen immer. Glas kommt über die Variablen der App. */
 ':where([data-k="persoenlich"]){--k:#248A3D}:where([data-k="digital"]){--k:#0A6CD6}:where([data-k="einseitig"]){--k:#C28A00}:where([data-k="neu"]){--k:#8E8E93}',
 ':where(:root[data-theme="dunkel"]) :where([data-k="persoenlich"]){--k:#30D158}:where(:root[data-theme="dunkel"]) :where([data-k="digital"]){--k:#409CFF}:where(:root[data-theme="dunkel"]) :where([data-k="einseitig"]){--k:#FFD60A}',
 '.gh{position:relative;height:100vh;height:100dvh;overflow:hidden;color:var(--ink)}',
 '.gh-suche,.gh-chip{font:inherit;color:var(--ink);background:var(--glas-klein,linear-gradient(transparent,transparent)),var(--surface);border:1px solid var(--glas-kante,var(--line));box-shadow:var(--glas-licht,0 0 transparent);border-radius:12px}',
 '.gh-suche{position:absolute;z-index:31;box-sizing:border-box;height:44px;padding:0 14px;font-size:16px;border-radius:22px;-webkit-appearance:none;appearance:none}',
 'body.gehirn-voll header.kopf .marke{display:none}',
 '.gh-reihe{display:flex;flex-wrap:wrap;gap:6px;flex:none}',
 '.gh-chip{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:0 12px;font-size:14px;font-weight:600;cursor:pointer}',
 '.gh-chip[aria-pressed="false"]{opacity:.4}',
 '.gh-chip.an{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}',
 '.gh-oben{display:inline-flex;align-items:center;gap:6px}',
 '.gh-reihe[data-r="kreise"]{display:grid;grid-template-columns:1fr 1fr}.gh-reihe[data-r="kreise"] .gh-chip{justify-content:flex-start}',
 '.gh-titel{margin:6px 0 0;font-size:12px;font-weight:600;color:var(--ink-2)}',
 '.gh-punkt{width:11px;height:11px;border-radius:50%;background:var(--k);flex:none}',
 '.gh-flaeche{position:absolute;inset:0}',
 '.gh-flaeche canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}',
 '.gh-filter,.gh-wahl,.gh-karte{position:absolute;box-sizing:border-box;background:var(--glas,var(--paper));-webkit-backdrop-filter:var(--glas-filter,blur(24px));backdrop-filter:var(--glas-filter,blur(24px));border:1px solid var(--glas-kante,var(--line));box-shadow:0 10px 30px -10px rgba(0,0,0,.35)}',
 '.gh-filter,.gh-liste{position:absolute;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:10px;height:48px;padding:0 8px;white-space:nowrap;font:inherit;font-size:16px;font-weight:600;color:var(--ink);text-align:left;border-radius:24px;cursor:pointer;z-index:3}',
 '.gh-liste{background:var(--glas,var(--paper));-webkit-backdrop-filter:var(--glas-filter,blur(24px));backdrop-filter:var(--glas-filter,blur(24px));border:1px solid var(--glas-kante,var(--line));box-shadow:0 10px 30px -10px rgba(0,0,0,.35)}',
 ':root[data-theme] .gh-liste{background:var(--n-bar,var(--surface))}',
 '.gh-burger{width:18px;height:14px;box-sizing:border-box;border-top:2px solid;border-bottom:2px solid;position:relative}',
 '.gh-burger::after{content:"";position:absolute;left:0;right:0;top:4px;border-top:2px solid}',
 '.gh-wahl{display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:20px;overflow:auto;z-index:3;max-width:440px;animation:gh-auf .22s ease-out;transform-origin:top}',
 '@keyframes gh-auf{from{opacity:0;transform:translateY(-10px) scaleY(.92)}}',
 '@media(prefers-reduced-motion:reduce){.gh-wahl{animation:none}}',
 '.gh-karte{left:8px;right:8px;max-width:420px;max-height:46%;overflow:auto;padding:12px 14px;z-index:2;border-radius:14px}',
 '.gh-karte b{font-size:17px}.gh-karte small{display:block;color:var(--ink-2);font-size:13px}',
 '.gh-kopf{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}',
 '.gh-label{margin:10px 0 4px;font-size:12px;color:var(--ink-2)}',
 '.gh-namen{display:flex;flex-wrap:wrap;gap:6px}',
 '.gh-leer{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;color:var(--ink-2);pointer-events:none}',
 '.gh [hidden]{display:none}'
].join("");

function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }

/* Gleiche Regel wie in der App, falls sie keine eigene mitgibt */
function kreisStandard(p,D){
  if(KREISE.some(function(k){ return k[0]===p.kreis; })) return p.kreis;
  return (D.einladungen||[]).some(function(x){ return x.personId===p.id && x.status==="erschienen"; }) ? "persoenlich" : "neu";
}

/* Aus den Daten der App Knoten und Kanten bauen */
function netz(D,kreisVon,arten,kreise){
  var knoten=[], kanten=[], nach=new Map(), schon=new Map(), hubs=new Map(), events={}, evThema={};
  (D.events||[]).forEach(function(e){ events[e.id]=e; });
  (D.einladungen||[]).forEach(function(x){ var e=events[x.eventId]; if(e&&e.thema&&!evThema[x.personId]) evThema[x.personId]=e.thema; });
  (D.personen||[]).forEach(function(p){
    var k=kreisVon(p,D); if(!kreise[k]) return;
    var n={id:p.id, p:p, k:k, name:p.name||"?", thema:themaVon(p,evThema[p.id]), nb:[]}; nach.set(p.id,n); knoten.push(n);
  });
  function kante(a,b,grund){
    if(!a||!b||a===b) return;
    var key=a.id<b.id?a.id+"|"+b.id:b.id+"|"+a.id, g=schon.get(key);
    if(g){ if(g.indexOf(grund)<0) g.push(grund); return; }
    g=[grund]; schon.set(key,g); a.nb.push({n:b,g:g}); b.nb.push({n:a,g:g}); kanten.push([a,b]);
  }
  if(arten.kennt){
    (D.verbindungen||[]).forEach(function(v){ kante(nach.get(v.a),nach.get(v.b), v.art==="geschaeft"?"Geschäftskontakt":"Kennen sich"); });
    knoten.slice().forEach(function(n){ if(n.p.kamUeber) kante(n,nach.get(n.p.kamUeber),"Empfehlung"); });
  }
  function hub(art,name,n){
    name=String(name||"").trim(); if(!name) return;
    var key=art+":"+name.toLowerCase(), h=hubs.get(key);
    if(!h) hubs.set(key,h={id:"h:"+key, hub:art, name:name, leute:new Set(), nb:[]});
    h.leute.add(n);
  }
  knoten.forEach(function(n){
    if(arten.thema) hub("thema",n.thema,n);
    if(arten.firma) hub("firma",n.p.firma,n);
    if(arten.ort) hub("ort",n.p.ort,n);
  });
  if(arten.event) (D.einladungen||[]).forEach(function(x){ var n=nach.get(x.personId), e=events[x.eventId]; if(n&&e&&DABEI.indexOf(x.status)>=0) hub("event",e.name||e.thema,n); });
  hubs.forEach(function(h){
    if(h.leute.size<(h.hub==="thema"?1:2)) return;
    knoten.push(h); h.leute.forEach(function(n){ kante(h,n,h.name); if(h.hub==="thema") n.th=h; });
  });
  return {knoten:knoten, kanten:kanten, themen:knoten.filter(function(n){ return n.hub==="thema"; }).sort(function(a,b){ return (a.name===OHNE)-(b.name===OHNE) || b.leute.size-a.leute.size; })};
}

/* Ausgedachte Personen, nur zum Ansehen. Wird nie gespeichert. */
function beispiel(){
  var vor="Anna Bernd Clara David Eva Frank Gerd Hanna Ingo Jana Kai Lea Mert Nina Olaf Pia Rico Sara Timo Uta Vera Wim Yara Zeno".split(" "),
      nach="Muster Probe Test Vorlage Fiktiv Erfunden Annahme Platzhalter".split(" "),
      branchen=["Immobilien","Immobilien","Bau","Bau","Finanzen","Pflege","Software","Immobilien","Bau","Finanzen","Recht und Steuer","Immobilien"],
      firmen=["Muster Projektbau","Beispiel-Bank","Probe Architekten","Testbau Software","Wohnbau Vorlage","Fiktiv-Sparkasse"],
      orte=["Dortmund","Bochum","Essen","Münster","Hamm"],
      kreise=["persoenlich","digital","einseitig","neu","neu","persoenlich","neu"];
  var D={personen:[],events:[{id:"e1",name:"Golfabend"},{id:"e2",name:"Immobilien-Abend"}],einladungen:[],verbindungen:[]};
  for(var i=0;i<56;i++){
    D.personen.push({id:"p"+i, name:vor[i%vor.length]+" "+nach[(i*3+Math.floor(i/8))%nach.length], kreis:kreise[(i*5)%7],
      branche:branchen[(i*5)%branchen.length], firma:i%3?"":firmen[(i/3)%firmen.length|0], ort:orte[(i*7)%11%5]});
    if(i%6===1) D.einladungen.push({eventId:"e1",personId:"p"+i,status:"erschienen"});
    if(i%5===2) D.einladungen.push({eventId:"e2",personId:"p"+i,status:"eingeladen"});
    if(i%3===0&&i) D.verbindungen.push({a:"p"+i,b:"p"+((i*7)%56),art:i%8?"vorgestellt":"geschaeft"});
  }
  return D;
}

function Gehirn(box,eigene,opts){
  opts=opts||{};
  var D=eigene, probe=false;
  var kreisVon=function(p){ return !probe&&opts.kreisVon ? opts.kreisVon(p) : kreisStandard(p,D); };
  var st=document.getElementById("gh-css"); if(!st){ st=document.createElement("style"); st.id="gh-css"; document.head.appendChild(st); } st.textContent=CSS;
  var arten={thema:true,kennt:true,firma:true,ort:false,event:false}, kreise={persoenlich:true,digital:true,einseitig:true,neu:true};

  var titel=function(t){ return '<div class="gh-titel">'+t+'</div>'; };
  var mitListe=(opts.ansichten||[]).some(function(a){ return a[0]==="kontakte"; }),
      andere=(opts.ansichten||[]).filter(function(a){ return a[0]!=="kontakte"; });
  box.innerHTML='<div class="gh"><div class="gh-flaeche"><canvas aria-label="Netz der Personen"></canvas>'+
      '<div class="gh-leer" hidden>Noch keine Personen.<br>Unter Filter gibt es „Beispiel ansehen“.</div></div>'+
    '<button type="button" class="gh-filter" aria-expanded="false"><span class="gh-burger" aria-hidden="true"></span>Filter</button>'+
    (mitListe?'<button type="button" class="gh-liste" data-ansicht="kontakte">Als Liste</button>':'')+
    '<input class="gh-suche" type="search" placeholder="Person oder Thema suchen" aria-label="Person oder Thema suchen">'+
    '<div class="gh-wahl" hidden>'+
      titel("Gruppen")+
      '<div class="gh-reihe" data-r="kreise">'+KREISE.map(function(k){ return '<button type="button" class="gh-chip" data-g="'+k[0]+'" aria-pressed="true"><span class="gh-punkt" data-k="'+k[0]+'"></span>'+k[1]+' <span data-zahl></span></button>'; }).join("")+'</div>'+
      titel("Themen")+'<div class="gh-reihe" data-r="themen"></div>'+
      titel("Linien zeigen")+'<div class="gh-reihe">'+ARTEN.map(function(a){ return '<button type="button" class="gh-chip" data-a="'+a[0]+'" aria-pressed="'+arten[a[0]]+'">'+a[1]+'</button>'; }).join("")+'</div>'+
      (andere.length?titel("Andere Ansicht")+'<div class="gh-reihe">'+andere.map(function(a){ return '<button type="button" class="gh-chip" data-ansicht="'+a[0]+'">'+a[1]+'</button>'; }).join("")+'</div>':'')+
      '<button type="button" class="gh-chip gh-alles">Alles zeigen</button>'+
      '<button type="button" class="gh-chip gh-bsp" hidden></button>'+
    '</div><div class="gh-karte" hidden></div></div>';

  function q(s){ return box.querySelector(s); }
  var flaeche=q(".gh-flaeche"), cv=q("canvas"), c=cv.getContext("2d"),
      karte=q(".gh-karte"), suche=q(".gh-suche"), themenBox=q('[data-r="themen"]'), bsp=q(".gh-bsp"),
      filter=q(".gh-filter"), wahlBox=q(".gh-wahl"), frei0=0, frei1=0;  /* frei0/frei1: sichtbarer Streifen zwischen den Leisten */
  function menue(auf){ wahlBox.hidden=!auf; filter.setAttribute("aria-expanded",String(auf)); }
  var N={knoten:[],kanten:[],themen:[],netz:[]}, B=0, H=0, cam={x:0,y:0,s:1}, alpha=0, wahl=null, frage="", farben={}, lauf=0, aus=false, folgen=true;

  function farbenLesen(){
    var sp=document.createElement("span"); flaeche.appendChild(sp);
    var s=getComputedStyle(flaeche);
    ["ink","ink-2","line","accent","paper"].forEach(function(v){ farben[v]=s.getPropertyValue("--"+v).trim()||"#888"; });
    KREISE.forEach(function(k){ sp.dataset.k=k[0]; farben[k[0]]=getComputedStyle(sp).getPropertyValue("--k").trim(); });
    sp.remove();
  }

  /* Jede Themengruppe bekommt einen eigenen Platz: größte in die Mitte, der Rest spiralförmig ohne Überlappen. */
  function anker(){
    var hoch=Math.max(0.6,Math.min(1.8,H/(B||1))), gesetzt=[];
    N.themen.forEach(function(h){
      var R=24*Math.sqrt(h.leute.size)+40, x=0, y=0;
      for(var i=0;i<6000;i++){
        var w=i*0.3; x=3*w*Math.cos(w)/Math.sqrt(hoch); y=3*w*Math.sin(w)*Math.sqrt(hoch);
        if(gesetzt.every(function(g){ return Math.hypot(g.ax-x,g.ay-y)>(g.R+R)*1.18; })) break;
      }
      h.ax=x; h.ay=y; h.R=R; h.x=x; h.y=y; gesetzt.push(h);
    });
  }

  /* Fester Zufall je Person, damit das Netz unregelmäßig ist, aber bei jedem Öffnen gleich aussieht */
  function zufall(t){ var h=2166136261; for(var i=0;i<t.length;i++) h=Math.imul(h^t.charCodeAt(i),16777619); h^=h>>>13; h=Math.imul(h,0x5bd1e995); return ((h^h>>>15)>>>0)/4294967296; }

  function bauen(){
    var alt=new Map(N.knoten.map(function(n){ return [n.id,n]; }));
    N=netz(D,kreisVon,arten,kreise);
    anker();
    N.knoten.forEach(function(n,i){
      n.r=n.hub ? (n.hub==="thema"?5:4+Math.sqrt(n.nb.length)) : 6+1.2*Math.sqrt(n.nb.length);
      n.vx=0; n.vy=0;
      if(n.hub==="thema") return;
      var a=alt.get(n.id), m=i+1, r=16*Math.sqrt(m), w=m*2.39996;
      if(n.th){ r=n.th.R*Math.pow(zufall(n.id),0.6); w=zufall(n.id+"w")*6.2832; n.dx=r*Math.cos(w); n.dy=r*Math.sin(w); }
      n.x=a?a.x:(n.th?n.th.ax+n.dx:r*Math.cos(w)); n.y=a?a.y:(n.th?n.th.ay+n.dy:r*Math.sin(w));
    });
    if(wahl) wahl=finde(wahl.id);
    q(".gh-leer").hidden=N.knoten.length>0;
    KREISE.forEach(function(k){ q('[data-g="'+k[0]+'"] [data-zahl]').textContent=(D.personen||[]).filter(function(p){ return kreisVon(p)===k[0]; }).length; });
    bsp.hidden=!probe && (eigene.personen||[]).length>=8; bsp.textContent=probe?"Zurück zu meinen":"Beispiel ansehen";
    alpha=1; for(var i=0;i<(N.knoten.length<700?150:30);i++) schritt();
    weben(); themenZeigen(); karteZeigen(); anstossen();
  }
  /* Feines Netz: jede Person hängt an ihren drei nächsten Nachbarn derselben Themengruppe. Heißt nur "gleiches Thema", nicht "kennen sich". */
  function weben(){
    var da=new Set(); N.netz=[];
    N.themen.forEach(function(h){
      var l=Array.from(h.leute);
      l.forEach(function(a){
        l.filter(function(b){ return b!==a; })
         .sort(function(x,y){ return Math.hypot(x.x-a.x,x.y-a.y)-Math.hypot(y.x-a.x,y.y-a.y); })
         .slice(0,3).forEach(function(b){
           var key=a.id<b.id?a.id+"|"+b.id:b.id+"|"+a.id;
           if(!da.has(key)){ da.add(key); N.netz.push([a,b]); }
         });
      });
    });
  }
  function finde(id){ return N.knoten.filter(function(n){ return n.id===id; })[0]||null; }

  /* Kräfte: Punkte stoßen sich ab (nur in der Nähe, per Raster), Linien ziehen zusammen,
     jede Person bleibt nah am Platz in ihrer Themengruppe. */
  function schritt(){
    var Z=110, raster=new Map();
    N.knoten.forEach(function(n){ var key=Math.floor(n.x/Z)+","+Math.floor(n.y/Z), l=raster.get(key); if(l) l.push(n); else raster.set(key,[n]); });
    N.knoten.forEach(function(n){
      var cx=Math.floor(n.x/Z), cy=Math.floor(n.y/Z);
      for(var i=-1;i<=1;i++) for(var j=-1;j<=1;j++) (raster.get((cx+i)+","+(cy+j))||[]).forEach(function(m){
        if(m===n) return;
        var dx=n.x-m.x, dy=n.y-m.y, d2=Math.max(dx*dx+dy*dy,30);
        if(d2<Z*Z){ var f=260*alpha/d2; n.vx+=dx*f; n.vy+=dy*f; }
      });
    });
    N.kanten.forEach(function(k){
      var a=k[0], b=k[1];
      if(a.hub==="thema"||b.hub==="thema") return;
      if(a.th!==b.th && (a.th||b.th) && !a.hub && !b.hub) return; /* Linien zwischen Gruppen ziehen nicht */
      var dx=b.x-a.x, dy=b.y-a.y, d=Math.sqrt(dx*dx+dy*dy)||1, f=(d-60)/d*0.05*alpha,
          wa=b.nb.length/(a.nb.length+b.nb.length);
      a.vx+=dx*f*wa; a.vy+=dy*f*wa; b.vx-=dx*f*(1-wa); b.vy-=dy*f*(1-wa);
    });
    N.knoten.forEach(function(n){
      if(n.hub==="thema") return;
      var h=n.th;
      if(h){
        n.vx+=(h.ax+n.dx-n.x)*0.09*alpha; n.vy+=(h.ay+n.dy-n.y)*0.09*alpha;
      } else { n.vx-=n.x*0.012*alpha; n.vy-=n.y*0.012*alpha; }
      n.vx=Math.max(-30,Math.min(30,n.vx*0.6)); n.vy=Math.max(-30,Math.min(30,n.vy*0.6));
      if(n.fest) return;
      n.x+=n.vx; n.y+=n.vy;
    });
    alpha*=0.985;
  }

  function alles(){
    if(!N.knoten.length||!B) return;
    var x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    N.knoten.forEach(function(n){ x0=Math.min(x0,n.x); x1=Math.max(x1,n.x); y0=Math.min(y0,n.y); y1=Math.max(y1,n.y); });
    cam.s=Math.max(0.1,Math.min(1.6,Math.min((B-44)/(x1-x0||1),(frei1-frei0-70)/(y1-y0||1))));
    cam.x=B/2-(x0+x1)/2*cam.s; cam.y=(frei0+frei1)/2+10-(y0+y1)/2*cam.s;
  }

  function malen(){
    var dpr=window.devicePixelRatio||1;
    c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,B,H);
    var nah=null, treffer=null, schrift="-apple-system,system-ui,sans-serif";
    if(wahl){
      nah=new Set([wahl]);
      wahl.nb.forEach(function(x){ nah.add(x.n); if(x.n.hub && x.n.hub!=="thema" && !wahl.hub) x.n.nb.forEach(function(y){ nah.add(y.n); }); });
    }
    if(frage) treffer=new Set(N.knoten.filter(function(n){ return n.name.toLowerCase().indexOf(frage)>=0; }));
    var hell=function(n){ return (!nah||nah.has(n)) && (!treffer||treffer.has(n)||(n.th&&treffer.has(n.th))); };
    function X(n){ return n.x*cam.s+cam.x; } function Y(n){ return n.y*cam.s+cam.y; }
    function linie(a,b,farbe,staerke,deck){ c.globalAlpha=deck; c.strokeStyle=farbe; c.lineWidth=staerke; c.beginPath(); c.moveTo(X(a),Y(a)); c.lineTo(X(b),Y(b)); c.stroke(); }
    var thema=wahl&&wahl.hub==="thema"?wahl:null;
    N.netz.forEach(function(k){
      if(thema&&k[0].th===thema) linie(k[0],k[1],farben.accent,1,0.6);
      else linie(k[0],k[1],farben["ink-2"],0.8,wahl||frage?0.1:0.35);
    });
    N.kanten.forEach(function(k){
      var a=k[0], b=k[1], speiche=a.hub==="thema"||b.hub==="thema", an=wahl&&nah.has(a)&&nah.has(b)&&(a===wahl||b===wahl||a.hub||b.hub);
      if(speiche) return; /* Themen zeigen sich nur durch das Netz, ohne Mittelpunkt */
      if(an) linie(a,b,farben.accent,1.6,0.9);
      else linie(a,b,farben["ink-2"],0.9,wahl||frage?0.12:0.45);
    });
    var mass=Math.max(0.6,Math.min(1.5,cam.s));
    c.textAlign="center"; c.textBaseline="top";
    function text(t,x,y,farbe,font){ c.font=font+schrift; c.lineWidth=3; c.strokeStyle=farben.paper; c.strokeText(t,x,y); c.fillStyle=farbe; c.fillText(t,x,y); }
    var belegt=[], namen=[];
    function frei(t,x,y,font){
      c.font=font+schrift; var w=c.measureText(t).width+4, l=x-w/2;
      if(belegt.some(function(b){ return l<b[0]+b[2] && b[0]<l+w && y<b[1]+14 && b[1]<y+14; })) return false;
      belegt.push([l,y,w]); return true;
    }
    var titel="700 "+(cam.s<0.5?11:13)+"px ";
    N.themen.forEach(function(h){
      var oben=h.y; h.leute.forEach(function(n){ oben=Math.min(oben,n.y); });
      c.font=titel+schrift;
      h.schild={x:h.ax*cam.s+cam.x, y:oben*cam.s+cam.y-26, w:c.measureText(h.name).width+4};
      frei(h.name,h.schild.x,h.schild.y,titel);
    });
    N.knoten.forEach(function(n){
      if(n.hub==="thema") return;
      var x=X(n), y=Y(n), r=n.r*mass;
      if(x<-60||y<-30||x>B+60||y>H+30) return;
      c.globalAlpha=hell(n)?1:0.15;
      c.beginPath(); c.arc(x,y,r,0,7);
      if(n.hub){ c.fillStyle=farben.paper; c.fill(); c.strokeStyle=farben["ink-2"]; c.lineWidth=1.5; c.stroke(); }
      else { c.fillStyle=farben[n.k]; c.fill(); }
      if(n===wahl){ c.beginPath(); c.arc(x,y,r+4,0,7); c.strokeStyle=farben.ink; c.lineWidth=2; c.stroke(); }
      var zeigen = n===wahl || (treffer&&treffer.has(n)) || (nah&&nah.has(n)&&nah.size<24) ||
                   (!wahl&&!frage&&(n.hub ? cam.s>0.9 : cam.s>1.15));
      if(zeigen) namen.push({n:n, x:x, y:y+r+3, vor:n===wahl?0:(treffer&&treffer.has(n)?1:(n.hub?3:2))});
    });
    namen.sort(function(a,b){ return a.vor-b.vor; }).forEach(function(z){
      var n=z.n, font=n.hub?"12px ":"600 12px ";
      if(!frei(n.name,z.x,z.y,font)) return;
      c.globalAlpha=hell(n)?1:0.15; text(n.name,z.x,z.y,n.hub?farben["ink-2"]:farben.ink,font);
    });
    /* Namen der Themengruppen zuoberst, immer lesbar */
    N.themen.forEach(function(h){
      c.globalAlpha=!wahl||nah.has(h)?1:0.3;
      text(h.name,h.schild.x,h.schild.y,farben.ink,titel);
    });
    c.globalAlpha=1;
  }

  function bild(){
    lauf=0; if(aus) return;
    if(!cv.isConnected){ g.stop(); return; }
    if(alpha>0.03){ schritt(); if(folgen) alles(); }
    malen();
    if(alpha>0.03) anstossen();
  }
  function anstossen(){ if(!lauf&&!aus) lauf=requestAnimationFrame(bild); }

  /* Suchfeld mittig in die obere Leiste, in den Platz zwischen deren Knöpfen (und dem Menü am Rechner). */
  function sucheSetzen(r,o){
    var kopf=document.querySelector("header.kopf")||document.querySelector("header");
    if(!o||!kopf){ suche.style.cssText="left:12px;top:12px;width:"+(r.width-24)+"px"; return; }
    var l=o.left+8, re=o.right-8, mitte=o.left+o.width/2,
        teile=Array.prototype.slice.call(kopf.querySelectorAll("button,h1")), menu=document.querySelector(".leiste");
    if(menu && menu.getBoundingClientRect().top<o.bottom) teile.push(menu);
    teile.forEach(function(t){
      var b=t.getBoundingClientRect(); if(!b.width) return;
      if(b.left+b.width/2<mitte) l=Math.max(l,b.right+8); else re=Math.min(re,b.left-8);
    });
    var w=Math.min(420,re-l), x=Math.max(l,Math.min(mitte-w/2,re-w));
    suche.style.cssText="left:"+(x-r.left)+"px;top:"+(o.top+(o.height-44)/2-r.top)+"px;width:"+w+"px";
  }

  /* Netz füllt die ganze Seite. Filterleiste sitzt unter der oberen Leiste der App. */
  function groesse(){
    var r=box.getBoundingClientRect(), o=opts.oben?opts.oben():null, u=opts.unten?opts.unten():0;
    var links=o?o.left-r.left:12, breit=o?o.width:r.width-24, oben=o?o.bottom-r.top+8:12;
    /* Filter halb so breit wie die obere Leiste, mittig. Daneben der Knopf für die Liste. */
    var halb=breit/2, x=links+breit/4, liste=q(".gh-liste");
    filter.style.cssText="left:"+x+"px;width:"+halb+"px;top:"+oben+"px";
    if(liste) liste.style.cssText="left:"+(x+halb+6)+"px;width:"+Math.min(120,breit/4-6)+"px;top:"+oben+"px";
    var pb=Math.min(440,breit);
    wahlBox.style.left=links+(breit-pb)/2+"px"; wahlBox.style.width=pb+"px"; wahlBox.style.top=(oben+56)+"px";
    sucheSetzen(r,o);
    var dpr=window.devicePixelRatio||1;
    B=flaeche.clientWidth; H=flaeche.clientHeight; cv.width=B*dpr; cv.height=H*dpr;
    frei0=oben+56; frei1=H-u;
    wahlBox.style.maxHeight=Math.max(160,frei1-frei0-8)+"px";
    karte.style.bottom=(u+8)+"px";
    if(folgen) alles();
    anstossen();
  }

  function themenZeigen(){
    themenBox.innerHTML=N.themen.map(function(h){ return '<button type="button" class="gh-chip'+(h===wahl?' an':'')+'" data-zu="'+esc(h.id)+'">'+esc(h.name)+' '+h.leute.size+'</button>'; }).join("");
    themenBox.hidden=themenBox.previousSibling.hidden=!N.themen.length;
  }
  function knopf(n,t){ return '<button type="button" class="gh-chip" data-zu="'+esc(n.id)+'">'+(n.hub?'':'<span class="gh-punkt" data-k="'+n.k+'"></span>')+esc(t||n.name)+'</button>'; }
  function karteZeigen(){
    karte.hidden=!wahl; if(!wahl) return;
    var art={thema:"Thema",firma:"Firma",ort:"Ort",event:"Event"}, teile="";
    var direkt=wahl.nb.filter(function(x){ return !x.n.hub; });
    if(wahl.hub) teile='<div class="gh-namen" style="margin-top:8px">'+direkt.map(function(x){ return knopf(x.n); }).join("")+'</div>';
    else {
      if(direkt.length) teile+='<div class="gh-label">Direkt verbunden</div><div class="gh-namen">'+direkt.map(function(x){ return knopf(x.n,x.n.name+" · "+x.g.join(", ")); }).join("")+'</div>';
      wahl.nb.filter(function(x){ return x.n.hub; }).sort(function(a,b){ return (a.n.hub==="thema")-(b.n.hub==="thema"); }).forEach(function(x){
        var andere=x.n.nb.filter(function(y){ return y.n!==wahl; });
        teile+='<div class="gh-label">'+art[x.n.hub]+': '+esc(x.n.name)+'</div><div class="gh-namen">'+andere.slice(0,8).map(function(y){ return knopf(y.n); }).join("")+(andere.length>8?knopf(x.n,"+ "+(andere.length-8)+" weitere"):"")+'</div>';
      });
      if(!teile) teile='<div class="gh-label">Noch keine Verbindung.</div>';
    }
    var unter = wahl.hub ? art[wahl.hub]+" · "+direkt.length+(direkt.length===1?" Person":" Personen")
      : KREISE.filter(function(k){ return k[0]===wahl.k; })[0][1]+" · "+[wahl.p.position,wahl.p.firma,wahl.p.ort].filter(Boolean).join(" · ");
    karte.innerHTML='<div class="gh-kopf"><div><b>'+esc(wahl.name)+'</b><small>'+esc(unter)+'</small></div><button type="button" class="gh-chip" data-zumachen aria-label="Schließen">✕</button></div>'+teile+
      (!wahl.hub&&opts.oeffnen&&!probe?'<button type="button" class="gh-chip" data-oeffnen style="margin-top:10px">Profil öffnen</button>':'');
  }
  /* hin: Ausschnitt auf die Wahl setzen, oberhalb der Karte */
  function waehlen(n,hin){
    wahl=n||null; themenZeigen(); karteZeigen();
    if(n&&hin){
      folgen=false;
      cam.s=n.R ? Math.max(0.3,Math.min(1.8,Math.min((B-30)/(2*n.R),(frei1-frei0)*0.48/(2*n.R)))) : Math.max(cam.s,1);
      cam.x=B/2-n.x*cam.s; cam.y=frei0+(frei1-frei0)*0.27-n.y*cam.s;
    }
    anstossen();
  }
  function klick(e){
    var b=e.target.closest("button"); if(!b) return;
    if(b.hasAttribute("data-zumachen")) waehlen(null);
    else if(b.hasAttribute("data-oeffnen")) opts.oeffnen(wahl.id);
    else { menue(false); waehlen(finde(b.dataset.zu),true); }
  }
  karte.onclick=klick; themenBox.onclick=klick;

  /* Finger und Maus: ein Zeiger zieht Punkt oder Fläche, zwei Zeiger zoomen, kurzes Tippen wählt. */
  var zeiger=new Map(), zug=null, weg=0;
  function ort(e){ var r=cv.getBoundingClientRect(); return {x:e.clientX-r.left, y:e.clientY-r.top}; }
  function unter(p){
    var best=null, bd=Infinity;
    N.knoten.forEach(function(n){ if(n.hub==="thema") return; var d=Math.hypot(n.x*cam.s+cam.x-p.x, n.y*cam.s+cam.y-p.y); if(d<Math.max(n.r*cam.s+4,16)&&d<bd){ best=n; bd=d; } });
    return best;
  }
  function amSchild(p){ return N.themen.filter(function(h){ var t=h.schild; return t && Math.abs(p.x-t.x)<Math.max(t.w/2,22) && p.y>t.y-12 && p.y<t.y+26; })[0]||null; }
  function zoom(p,f){ var s=Math.max(0.1,Math.min(4,cam.s*f)); f=s/cam.s; cam.x=p.x-(p.x-cam.x)*f; cam.y=p.y-(p.y-cam.y)*f; cam.s=s; folgen=false; anstossen(); }
  cv.onpointerdown=function(e){
    menue(false);
    cv.setPointerCapture(e.pointerId); zeiger.set(e.pointerId,ort(e));
    if(zeiger.size===1){ zug=unter(ort(e)); weg=0; } else { if(zug) zug.fest=false; zug=null; weg=99; }
  };
  cv.onpointermove=function(e){
    var alt=zeiger.get(e.pointerId); if(!alt) return;
    var neu=ort(e);
    if(zeiger.size===2){
      var andere; zeiger.forEach(function(v,k){ if(k!==e.pointerId) andere=v; });
      var d0=Math.hypot(alt.x-andere.x,alt.y-andere.y)||1, d1=Math.hypot(neu.x-andere.x,neu.y-andere.y)||1;
      cam.x+=(neu.x-alt.x)/2; cam.y+=(neu.y-alt.y)/2;
      zoom({x:(neu.x+andere.x)/2,y:(neu.y+andere.y)/2},d1/d0);
    } else {
      weg+=Math.abs(neu.x-alt.x)+Math.abs(neu.y-alt.y);
      if(weg>6){
        folgen=false;
        if(zug){
          var x=(neu.x-cam.x)/cam.s, y=(neu.y-cam.y)/cam.s;
          zug.fest=true; zug.x=x; zug.y=y; alpha=Math.max(alpha,0.25);
        }
        else { cam.x+=neu.x-alt.x; cam.y+=neu.y-alt.y; }
        anstossen();
      }
    }
    zeiger.set(e.pointerId,neu);
  };
  cv.onpointerup=cv.onpointercancel=function(e){
    if(zeiger.size===1 && weg<=6 && e.type==="pointerup") waehlen(zug||amSchild(ort(e)),true);
    if(zug) zug.fest=false;
    zug=null; zeiger.delete(e.pointerId);
  };
  cv.addEventListener("wheel",function(e){ e.preventDefault(); zoom(ort(e),Math.exp(-e.deltaY*(e.ctrlKey?0.01:0.0015))); },{passive:false});

  q(".gh-alles").onclick=function(){ menue(false); waehlen(null); folgen=true; alles(); anstossen(); };
  filter.onclick=function(){ var auf=wahlBox.hidden; if(auf) waehlen(null); menue(auf); };
  box.querySelectorAll("[data-ansicht]").forEach(function(b){ b.onclick=function(){ opts.ansicht(b.dataset.ansicht); }; });
  bsp.onclick=function(){ menue(false); probe=!probe; D=probe?beispiel():eigene; wahl=null; N.knoten=[]; folgen=true; bauen(); alles(); };
  box.querySelectorAll("[data-g],[data-a]").forEach(function(b){ b.onclick=function(){
    var liste=b.dataset.g?kreise:arten, k=b.dataset.g||b.dataset.a;
    liste[k]=!liste[k]; b.setAttribute("aria-pressed",String(liste[k])); folgen=true; bauen(); alles();
  }; });
  suche.onfocus=function(){ menue(false); };
  suche.oninput=function(){ frage=suche.value.trim().toLowerCase(); if(frage) waehlen(null); anstossen(); };
  suche.onkeydown=function(e){
    if(e.key!=="Enter"||!frage) return;
    var passt=N.knoten.filter(function(n){ return n.name.toLowerCase().indexOf(frage)>=0; }),
        n=passt.filter(function(n){ return n.hub==="thema"; })[0]||passt.filter(function(n){ return !n.hub; })[0]||passt[0];
    if(n){ frage=""; suche.blur(); menue(false); waehlen(n,true); }
  };

  var waechter=new MutationObserver(function(){ farbenLesen(); anstossen(); });
  waechter.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
  window.addEventListener("resize",groesse);
  var g={ stop:function(){ aus=true; cancelAnimationFrame(lauf); waechter.disconnect(); window.removeEventListener("resize",groesse); } };
  farbenLesen(); groesse(); bauen(); alles(); anstossen();
  return g;
}

Gehirn.netz=netz;
Gehirn.thema=themaVon;
Gehirn.beispiel=beispiel;
window.Gehirn=Gehirn;
})();
