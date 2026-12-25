/* Personengehirn: Spinnennetz wie in Obsidian. Eigenes Modul.
   Aufruf:  var g = Gehirn(box, D, {kreisVon, oeffnen:function(id){...}, unten:function(){...}});   g.stop() beim Verlassen.
   Personen sind Punkte in der Farbe ihrer Gruppe und liegen in Themengruppen (Immobilien, Bau ...).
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
 '.gh{display:flex;flex-direction:column;gap:8px;color:var(--ink)}',
 '.gh-suche,.gh-chip{font:inherit;color:var(--ink);background:var(--glas-klein,linear-gradient(transparent,transparent)),var(--surface);border:1px solid var(--glas-kante,var(--line));box-shadow:var(--glas-licht,0 0 transparent);border-radius:12px}',
 '.gh-suche{width:100%;box-sizing:border-box;min-height:48px;padding:0 14px;font-size:16px}',
 '.gh-reihe{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;flex:none}',
 '.gh-chip{flex:none;display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:0 12px;font-size:14px;font-weight:600;cursor:pointer}',
 '.gh-chip[aria-pressed="false"]{opacity:.4}',
 '.gh-chip.an{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}',
 '.gh-oben{display:inline-flex;align-items:center;gap:6px}',
 '@media(max-width:639px){.gh-reihe[data-r="kreise"]{display:grid;grid-template-columns:repeat(4,1fr)}.gh-reihe[data-r="kreise"] .gh-chip{flex-direction:column;justify-content:center;gap:0;min-height:52px;padding:4px 2px;font-size:12px}}',
 '.gh-punkt{width:11px;height:11px;border-radius:50%;background:var(--k);flex:none}',
 '.gh-flaeche{position:relative;border:1px solid var(--glas-kante,var(--line));border-radius:16px;overflow:hidden;background:var(--surface);min-height:260px}',
 '.gh-flaeche canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}',
 '.gh-alles{position:absolute;top:8px;right:8px}',
 '.gh-linien{position:absolute;top:8px;left:8px}',
 '.gh-bsp{position:absolute;left:8px;bottom:8px}',
 '.gh-wahl,.gh-karte{position:absolute;background:var(--glas,var(--paper));-webkit-backdrop-filter:var(--glas-filter,blur(24px));backdrop-filter:var(--glas-filter,blur(24px));border:1px solid var(--glas-kante,var(--line));border-radius:14px;box-shadow:0 10px 30px -10px rgba(0,0,0,.35)}',
 '.gh-wahl{top:60px;left:8px;display:flex;flex-direction:column;gap:6px;padding:8px;z-index:1;max-height:calc(100% - 68px);overflow:auto}',
 '.gh-karte{left:8px;right:8px;bottom:8px;max-width:420px;max-height:46%;overflow:auto;padding:12px 14px;z-index:2}',
 '.gh-karte b{font-size:17px}.gh-karte small{display:block;color:var(--ink-2);font-size:13px}',
 '.gh-kopf{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}',
 '.gh-label{margin:10px 0 4px;font-size:12px;color:var(--ink-2)}',
 '.gh-namen{display:flex;flex-wrap:wrap;gap:6px}',
 '.gh-leer{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:var(--ink-2);pointer-events:none}',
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

  box.innerHTML='<div class="gh"><input class="gh-suche" type="search" placeholder="Person oder Thema suchen" aria-label="Person oder Thema suchen">'+
    '<div class="gh-reihe" data-r="kreise">'+KREISE.map(function(k){ return '<button type="button" class="gh-chip" data-g="'+k[0]+'" aria-pressed="true"><span class="gh-oben"><span class="gh-punkt" data-k="'+k[0]+'"></span><span data-zahl></span></span>'+k[1]+'</button>'; }).join("")+'</div>'+
    '<div class="gh-reihe" data-r="themen"></div>'+
    '<div class="gh-flaeche"><canvas aria-label="Netz der Personen"></canvas>'+
      '<button type="button" class="gh-chip gh-linien" aria-expanded="false">Linien</button>'+
      '<div class="gh-wahl" hidden>'+ARTEN.map(function(a){ return '<button type="button" class="gh-chip" data-a="'+a[0]+'" aria-pressed="'+arten[a[0]]+'">'+a[1]+'</button>'; }).join("")+'</div>'+
      '<button type="button" class="gh-chip gh-alles">Alles zeigen</button>'+
      '<button type="button" class="gh-chip gh-bsp" hidden></button>'+
      '<div class="gh-leer" hidden>Noch keine Personen.</div><div class="gh-karte" hidden></div></div></div>';

  function q(s){ return box.querySelector(s); }
  var flaeche=q(".gh-flaeche"), cv=q("canvas"), c=cv.getContext("2d"),
      karte=q(".gh-karte"), suche=q(".gh-suche"), themenBox=q('[data-r="themen"]'), bsp=q(".gh-bsp");
  var N={knoten:[],kanten:[],themen:[]}, B=0, H=0, cam={x:0,y:0,s:1}, alpha=0, wahl=null, frage="", farben={}, lauf=0, aus=false, folgen=true;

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
        if(gesetzt.every(function(g){ return Math.hypot(g.ax-x,g.ay-y)>g.R+R+20; })) break;
      }
      h.ax=x; h.ay=y; h.R=R; h.x=x; h.y=y; gesetzt.push(h);
    });
  }

  function bauen(){
    var alt=new Map(N.knoten.map(function(n){ return [n.id,n]; }));
    N=netz(D,kreisVon,arten,kreise);
    anker();
    var je={};
    N.knoten.forEach(function(n,i){
      n.r=n.hub ? (n.hub==="thema"?5:4+Math.sqrt(n.nb.length)) : 6+1.2*Math.sqrt(n.nb.length);
      n.vx=0; n.vy=0;
      if(n.hub==="thema") return;
      var a=alt.get(n.id), m=n.th?(je[n.th.id]=(je[n.th.id]||0)+1):i+1, r=(n.th?14:16)*Math.sqrt(m), w=m*2.39996;
      n.x=a?a.x:(n.th?n.th.ax:0)+r*Math.cos(w); n.y=a?a.y:(n.th?n.th.ay:0)+r*Math.sin(w);
    });
    if(wahl) wahl=finde(wahl.id);
    q(".gh-leer").hidden=N.knoten.length>0;
    KREISE.forEach(function(k){ q('[data-g="'+k[0]+'"] [data-zahl]').textContent=(D.personen||[]).filter(function(p){ return kreisVon(p)===k[0]; }).length; });
    bsp.hidden=!probe && (eigene.personen||[]).length>=8; bsp.textContent=probe?"Zurück zu meinen":"Beispiel ansehen";
    alpha=1; for(var i=0;i<(N.knoten.length<700?150:30);i++) schritt();
    themenZeigen(); karteZeigen(); anstossen();
  }
  function finde(id){ return N.knoten.filter(function(n){ return n.id===id; })[0]||null; }

  /* Kräfte: Punkte stoßen sich ab (nur in der Nähe, per Raster), Linien ziehen zusammen,
     jede Person bleibt im Kreis ihrer Themengruppe. */
  function schritt(){
    var Z=110, raster=new Map();
    N.knoten.forEach(function(n){ var key=Math.floor(n.x/Z)+","+Math.floor(n.y/Z), l=raster.get(key); if(l) l.push(n); else raster.set(key,[n]); });
    N.knoten.forEach(function(n){
      var cx=Math.floor(n.x/Z), cy=Math.floor(n.y/Z);
      for(var i=-1;i<=1;i++) for(var j=-1;j<=1;j++) (raster.get((cx+i)+","+(cy+j))||[]).forEach(function(m){
        if(m===n) return;
        var dx=n.x-m.x, dy=n.y-m.y, d2=Math.max(dx*dx+dy*dy,30);
        if(d2<Z*Z){ var f=500*alpha/d2; n.vx+=dx*f; n.vy+=dy*f; }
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
        var dx=n.x-h.ax, dy=n.y-h.ay, d=Math.sqrt(dx*dx+dy*dy)||1, zug=(d-h.R*0.6)/d*0.08*alpha;
        n.vx-=dx*zug; n.vy-=dy*zug;
      } else { n.vx-=n.x*0.012*alpha; n.vy-=n.y*0.012*alpha; }
      n.vx=Math.max(-30,Math.min(30,n.vx*0.6)); n.vy=Math.max(-30,Math.min(30,n.vy*0.6));
      if(n.fest) return;
      n.x+=n.vx; n.y+=n.vy;
      if(h){ var ex=n.x-h.ax, ey=n.y-h.ay, e=Math.sqrt(ex*ex+ey*ey), max=h.R*0.82; if(e>max){ n.x=h.ax+ex/e*max; n.y=h.ay+ey/e*max; } }
    });
    alpha*=0.985;
  }

  function alles(){
    if(!N.knoten.length||!B) return;
    var x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    N.knoten.forEach(function(n){ var r=n.R||0; x0=Math.min(x0,n.x-r); x1=Math.max(x1,n.x+r); y0=Math.min(y0,n.y-r); y1=Math.max(y1,n.y+r); });
    cam.s=Math.max(0.1,Math.min(1.6,Math.min((B-20)/(x1-x0||1),(H-96)/(y1-y0||1))));
    cam.x=B/2-(x0+x1)/2*cam.s; cam.y=H/2+12-(y0+y1)/2*cam.s;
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
    /* Höfe der Themengruppen */
    N.themen.forEach(function(h){
      c.beginPath(); c.arc(h.ax*cam.s+cam.x, h.ay*cam.s+cam.y, h.R*cam.s, 0, 7);
      c.globalAlpha=h===wahl?0.16:0.06; c.fillStyle=farben.accent; c.fill();
      c.globalAlpha=h===wahl?0.9:0.3; c.strokeStyle=farben.accent; c.lineWidth=1; c.stroke();
    });
    N.kanten.forEach(function(k){
      var a=k[0], b=k[1], speiche=a.hub==="thema"||b.hub==="thema", an=wahl&&nah.has(a)&&nah.has(b)&&(a===wahl||b===wahl||a.hub||b.hub);
      c.globalAlpha=an?0.9:(wahl||frage?0.2:(speiche?0.7:1));
      c.strokeStyle=an?farben.accent:(speiche?farben.line:farben["ink-2"]); c.lineWidth=an?1.6:(speiche?1:0.7);
      c.beginPath(); c.moveTo(X(a),Y(a)); c.lineTo(X(b),Y(b)); c.stroke();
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
    N.themen.forEach(function(h){ frei(h.name,h.ax*cam.s+cam.x,(h.ay-h.R)*cam.s+cam.y+3,titel); });
    N.knoten.forEach(function(n){
      var x=X(n), y=Y(n), r=n.r*mass;
      if(x<-60||y<-30||x>B+60||y>H+30) return;
      c.globalAlpha=hell(n)?1:0.15;
      c.beginPath(); c.arc(x,y,r,0,7);
      if(n.hub){ c.fillStyle=farben.paper; c.fill(); c.strokeStyle=farben["ink-2"]; c.lineWidth=1.5; c.stroke(); }
      else { c.fillStyle=farben[n.k]; c.fill(); }
      if(n===wahl){ c.beginPath(); c.arc(x,y,r+4,0,7); c.strokeStyle=farben.ink; c.lineWidth=2; c.stroke(); }
      if(n.hub==="thema") return;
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
      text(h.name,h.ax*cam.s+cam.x, (h.ay-h.R)*cam.s+cam.y+3, farben.ink, titel);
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

  function groesse(){
    var oben=flaeche.getBoundingClientRect().top+window.scrollY;
    /* unten: Platz, den die App für ihre untere Leiste braucht */
    flaeche.style.height=Math.max(260,window.innerHeight-oben-(opts.unten?opts.unten():0)-12)+"px";
    var dpr=window.devicePixelRatio||1;
    B=flaeche.clientWidth; H=flaeche.clientHeight; cv.width=B*dpr; cv.height=H*dpr;
    if(folgen) alles();
    anstossen();
  }

  function themenZeigen(){
    themenBox.innerHTML=N.themen.map(function(h){ return '<button type="button" class="gh-chip'+(h===wahl?' an':'')+'" data-zu="'+esc(h.id)+'">'+esc(h.name)+' '+h.leute.size+'</button>'; }).join("");
    themenBox.hidden=!N.themen.length;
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
      cam.s=n.R ? Math.max(0.3,Math.min(1.8,Math.min((B-30)/(2*n.R),H*0.48/(2*n.R)))) : Math.max(cam.s,1);
      cam.x=B/2-n.x*cam.s; cam.y=H*0.27-n.y*cam.s;
    }
    anstossen();
  }
  function klick(e){
    var b=e.target.closest("button"); if(!b) return;
    if(b.hasAttribute("data-zumachen")) waehlen(null);
    else if(b.hasAttribute("data-oeffnen")) opts.oeffnen(wahl.id);
    else waehlen(finde(b.dataset.zu),true);
  }
  karte.onclick=klick; themenBox.onclick=klick;

  /* Finger und Maus: ein Zeiger zieht Punkt oder Fläche, zwei Zeiger zoomen, kurzes Tippen wählt. */
  var zeiger=new Map(), zug=null, weg=0;
  function ort(e){ var r=cv.getBoundingClientRect(); return {x:e.clientX-r.left, y:e.clientY-r.top}; }
  function unter(p){
    var best=null, bd=Infinity;
    N.knoten.forEach(function(n){ var d=Math.hypot(n.x*cam.s+cam.x-p.x, n.y*cam.s+cam.y-p.y); if(d<Math.max(n.r*cam.s+4,16)&&d<bd){ best=n; bd=d; } });
    return best;
  }
  function imHof(p){ return N.themen.filter(function(h){ return Math.hypot(h.ax*cam.s+cam.x-p.x, h.ay*cam.s+cam.y-p.y)<h.R*cam.s; })[0]||null; }
  function zoom(p,f){ var s=Math.max(0.1,Math.min(4,cam.s*f)); f=s/cam.s; cam.x=p.x-(p.x-cam.x)*f; cam.y=p.y-(p.y-cam.y)*f; cam.s=s; folgen=false; anstossen(); }
  cv.onpointerdown=function(e){
    q(".gh-wahl").hidden=true; q(".gh-linien").setAttribute("aria-expanded","false");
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
          /* Zieht man die Mitte einer Themengruppe, wandern ihre Leute mit */
          if(zug.hub==="thema"){ var dx=x-zug.x, dy=y-zug.y; zug.leute.forEach(function(n){ n.x+=dx; n.y+=dy; }); zug.ax=x; zug.ay=y; }
          zug.fest=true; zug.x=x; zug.y=y; alpha=Math.max(alpha,0.25);
        }
        else { cam.x+=neu.x-alt.x; cam.y+=neu.y-alt.y; }
        anstossen();
      }
    }
    zeiger.set(e.pointerId,neu);
  };
  cv.onpointerup=cv.onpointercancel=function(e){
    if(zeiger.size===1 && weg<=6 && e.type==="pointerup") waehlen(zug||imHof(ort(e)),true);
    if(zug) zug.fest=false;
    zug=null; zeiger.delete(e.pointerId);
  };
  cv.addEventListener("wheel",function(e){ e.preventDefault(); zoom(ort(e),Math.exp(-e.deltaY*(e.ctrlKey?0.01:0.0015))); },{passive:false});

  q(".gh-alles").onclick=function(){ waehlen(null); folgen=true; alles(); anstossen(); };
  q(".gh-linien").onclick=function(){ var w=q(".gh-wahl"); w.hidden=!w.hidden; this.setAttribute("aria-expanded",String(!w.hidden)); };
  bsp.onclick=function(){ probe=!probe; D=probe?beispiel():eigene; wahl=null; N.knoten=[]; folgen=true; bauen(); alles(); };
  box.querySelectorAll("[data-g],[data-a]").forEach(function(b){ b.onclick=function(){
    var liste=b.dataset.g?kreise:arten, k=b.dataset.g||b.dataset.a;
    liste[k]=!liste[k]; b.setAttribute("aria-pressed",String(liste[k])); folgen=true; bauen(); alles();
  }; });
  suche.oninput=function(){ frage=suche.value.trim().toLowerCase(); if(frage) waehlen(null); anstossen(); };
  suche.onkeydown=function(e){
    if(e.key!=="Enter"||!frage) return;
    var passt=N.knoten.filter(function(n){ return n.name.toLowerCase().indexOf(frage)>=0; }),
        n=passt.filter(function(n){ return n.hub==="thema"; })[0]||passt.filter(function(n){ return !n.hub; })[0]||passt[0];
    if(n){ frage=""; suche.blur(); waehlen(n,true); }
  };

  var waechter=new MutationObserver(function(){ farbenLesen(); anstossen(); });
  waechter.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
  window.addEventListener("resize",groesse);
  var g={ stop:function(){ aus=true; cancelAnimationFrame(lauf); waechter.disconnect(); window.removeEventListener("resize",groesse); } };
  /* Themenzeile zuerst füllen, sonst stimmt die Höhe der Fläche nicht */
  farbenLesen(); themenBox.innerHTML='<button type="button" class="gh-chip">…</button>'; groesse(); bauen(); alles(); anstossen();
  return g;
}

Gehirn.netz=netz;
Gehirn.thema=themaVon;
Gehirn.beispiel=beispiel;
window.Gehirn=Gehirn;
})();
