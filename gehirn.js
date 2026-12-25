/* Personengehirn: Netzansicht wie in Obsidian. Eigenes Modul, rührt die App nicht an.
   Aufruf:  var g = Gehirn(box, D, {kreisVon: kreisVon, oeffnen: function(id){...}});   g.stop() beim Verlassen.
   Personen sind Punkte in der Farbe ihrer Gruppe. Firma, Branche, Ort und Event sind kleine Ringe,
   an denen alle hängen, die das teilen (so entstehen viele Verbindungen ohne Linienchaos). */
(function(){
"use strict";

var KREISE=[["persoenlich","Persönlich"],["digital","Digital"],["einseitig","Einseitig"],["neu","Neu"]];
var ARTEN=[["kennt","Wer wen kennt"],["firma","Firma"],["branche","Branche"],["ort","Ort"],["event","Event"]];
var DABEI=["ausgewaehlt","eingeladen","zugesagt","erschienen"];

var CSS=[
 /* :where hat keine Spezifität, die Farben der App gewinnen immer */
 ':where([data-k="persoenlich"]){--k:#248A3D}:where([data-k="digital"]){--k:#0A6CD6}:where([data-k="einseitig"]){--k:#C28A00}:where([data-k="neu"]){--k:#8E8E93}',
 ':where(:root[data-theme="dunkel"]) :where([data-k="persoenlich"]){--k:#30D158}:where(:root[data-theme="dunkel"]) :where([data-k="digital"]){--k:#409CFF}:where(:root[data-theme="dunkel"]) :where([data-k="einseitig"]){--k:#FFD60A}',
 '.gh{display:flex;flex-direction:column;gap:8px;color:var(--ink)}',
 '.gh-suche{width:100%;box-sizing:border-box;min-height:48px;padding:0 14px;font:inherit;font-size:16px;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:12px}',
 '.gh-reihe{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}',
 '.gh-oben{display:inline-flex;align-items:center;gap:6px}',
 '@media(max-width:639px){.gh-reihe[data-r="kreise"]{display:grid;grid-template-columns:repeat(4,1fr)}.gh-reihe[data-r="kreise"] .gh-chip{flex-direction:column;justify-content:center;gap:0;min-height:52px;padding:4px 2px;font-size:12px}}',
 '.gh-chip{flex:none;display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:0 12px;font:inherit;font-size:14px;font-weight:600;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:12px;cursor:pointer}',
 '.gh-chip[aria-pressed="false"]{opacity:.4}',
 '.gh-punkt{width:11px;height:11px;border-radius:50%;background:var(--k);flex:none}',
 '.gh-flaeche{position:relative;border:1px solid var(--line);border-radius:16px;overflow:hidden;background:var(--paper);min-height:260px}',
 '.gh-flaeche canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}',
 '.gh-alles{position:absolute;top:8px;right:8px}',
 '.gh-karte{position:absolute;left:8px;right:8px;bottom:8px;max-width:420px;max-height:60%;overflow:auto;padding:12px 14px;background:var(--paper);border:1px solid var(--line);border-radius:14px;box-shadow:0 10px 30px -10px rgba(0,0,0,.35)}',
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
  var knoten=[], kanten=[], nach=new Map(), schon=new Map(), hubs=new Map(), events={};
  (D.personen||[]).forEach(function(p){
    var k=kreisVon(p,D); if(!kreise[k]) return;
    var n={id:p.id, p:p, k:k, name:p.name||"?", nb:[]}; nach.set(p.id,n); knoten.push(n);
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
  knoten.forEach(function(n){ ["firma","branche","ort"].forEach(function(a){ if(arten[a]) hub(a,n.p[a],n); }); });
  if(arten.event){
    (D.events||[]).forEach(function(e){ events[e.id]=e.name||e.thema; });
    (D.einladungen||[]).forEach(function(x){ var n=nach.get(x.personId); if(n && DABEI.indexOf(x.status)>=0) hub("event",events[x.eventId],n); });
  }
  hubs.forEach(function(h){ if(h.leute.size<2) return; knoten.push(h); h.leute.forEach(function(n){ kante(h,n,h.name); }); });
  return {knoten:knoten, kanten:kanten};
}

function Gehirn(box,D,opts){
  opts=opts||{};
  var kreisVon=opts.kreisVon ? function(p){ return opts.kreisVon(p); } : kreisStandard;
  if(!document.getElementById("gh-css")){ var st=document.createElement("style"); st.id="gh-css"; st.textContent=CSS; document.head.appendChild(st); }
  var arten={kennt:true,firma:true,branche:true,ort:true,event:true}, kreise={persoenlich:true,digital:true,einseitig:true,neu:true};

  box.innerHTML='<div class="gh"><input class="gh-suche" type="search" placeholder="Person suchen" aria-label="Person suchen">'+
    '<div class="gh-reihe" data-r="kreise">'+KREISE.map(function(k){ return '<button type="button" class="gh-chip" data-g="'+k[0]+'" aria-pressed="true"><span class="gh-oben"><span class="gh-punkt" data-k="'+k[0]+'"></span><span data-zahl></span></span>'+k[1]+'</button>'; }).join("")+'</div>'+
    '<div class="gh-reihe" data-r="arten">'+ARTEN.map(function(a){ return '<button type="button" class="gh-chip" data-a="'+a[0]+'" aria-pressed="true">'+a[1]+'</button>'; }).join("")+'</div>'+
    '<div class="gh-flaeche"><canvas aria-label="Netz der Personen"></canvas><button type="button" class="gh-chip gh-alles">Alles zeigen</button><div class="gh-leer" hidden>Noch keine Personen.</div><div class="gh-karte" hidden></div></div></div>';

  var flaeche=box.querySelector(".gh-flaeche"), cv=box.querySelector("canvas"), c=cv.getContext("2d"),
      karte=box.querySelector(".gh-karte"), suche=box.querySelector(".gh-suche");
  var N={knoten:[],kanten:[]}, B=0, H=0, cam={x:0,y:0,s:1}, alpha=0, wahl=null, frage="", farben={}, lauf=0, aus=false, folgen=true;

  function farbenLesen(){
    var probe=document.createElement("span"); flaeche.appendChild(probe);
    var s=getComputedStyle(flaeche);
    ["ink","ink-2","line","accent","paper"].forEach(function(v){ farben[v]=s.getPropertyValue("--"+v).trim()||"#888"; });
    KREISE.forEach(function(k){ probe.dataset.k=k[0]; farben[k[0]]=getComputedStyle(probe).getPropertyValue("--k").trim(); });
    probe.remove();
  }

  function bauen(){
    var alt=new Map(N.knoten.map(function(n){ return [n.id,n]; }));
    N=netz(D,kreisVon,arten,kreise);
    N.knoten.forEach(function(n,i){
      var a=alt.get(n.id), r=16*Math.sqrt(i+1), w=i*2.39996;
      n.x=a?a.x:r*Math.cos(w); n.y=a?a.y:r*Math.sin(w); n.vx=0; n.vy=0;
      n.r=n.hub ? 4+Math.sqrt(n.nb.length) : 6+1.4*Math.sqrt(n.nb.length);
    });
    if(wahl) wahl=N.knoten.filter(function(n){ return n.id===wahl.id; })[0]||null;
    box.querySelector(".gh-leer").hidden=N.knoten.length>0;
    KREISE.forEach(function(k){ box.querySelector('[data-g="'+k[0]+'"] [data-zahl]').textContent=(D.personen||[]).filter(function(p){ return kreisVon(p,D)===k[0]; }).length; });
    alpha=1; for(var i=0;i<(N.knoten.length<700?120:30);i++) schritt();
    karteZeigen(); anstossen();
  }

  /* Kräfte: Punkte stoßen sich ab (nur in der Nähe, per Raster), Linien ziehen zusammen, leichter Zug zur Mitte. */
  function schritt(){
    var Z=150, raster=new Map();
    N.knoten.forEach(function(n){ var key=Math.floor(n.x/Z)+","+Math.floor(n.y/Z), l=raster.get(key); if(l) l.push(n); else raster.set(key,[n]); });
    N.knoten.forEach(function(n){
      var cx=Math.floor(n.x/Z), cy=Math.floor(n.y/Z);
      for(var i=-1;i<=1;i++) for(var j=-1;j<=1;j++) (raster.get((cx+i)+","+(cy+j))||[]).forEach(function(m){
        if(m===n) return;
        var dx=n.x-m.x, dy=n.y-m.y, d2=Math.max(dx*dx+dy*dy,30);
        if(d2<Z*Z){ var f=1100*alpha/d2; n.vx+=dx*f; n.vy+=dy*f; }
      });
    });
    N.kanten.forEach(function(k){
      var a=k[0], b=k[1], dx=b.x-a.x, dy=b.y-a.y, d=Math.sqrt(dx*dx+dy*dy)||1, f=(d-70)/d*0.12*alpha,
          wa=b.nb.length/(a.nb.length+b.nb.length);
      a.vx+=dx*f*wa; a.vy+=dy*f*wa; b.vx-=dx*f*(1-wa); b.vy-=dy*f*(1-wa);
    });
    N.knoten.forEach(function(n){
      n.vx-=n.x*0.012*alpha; n.vy-=n.y*0.012*alpha;
      n.vx=Math.max(-30,Math.min(30,n.vx*0.6)); n.vy=Math.max(-30,Math.min(30,n.vy*0.6));
      if(!n.fest){ n.x+=n.vx; n.y+=n.vy; }
    });
    alpha*=0.985;
  }

  function alles(){
    if(!N.knoten.length||!B) return;
    var x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    N.knoten.forEach(function(n){ x0=Math.min(x0,n.x); x1=Math.max(x1,n.x); y0=Math.min(y0,n.y); y1=Math.max(y1,n.y); });
    cam.s=Math.max(0.1,Math.min(1.8,Math.min((B-60)/(x1-x0||1),(H-80)/(y1-y0||1))));
    cam.x=B/2-(x0+x1)/2*cam.s; cam.y=H/2-(y0+y1)/2*cam.s;
  }

  function malen(){
    var dpr=window.devicePixelRatio||1;
    c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,B,H);
    var nah=null, treffer=null;
    if(wahl){ nah=new Set([wahl]); wahl.nb.forEach(function(x){ nah.add(x.n); if(x.n.hub) x.n.nb.forEach(function(y){ nah.add(y.n); }); }); }
    if(frage) treffer=new Set(N.knoten.filter(function(n){ return n.name.toLowerCase().indexOf(frage)>=0; }));
    var hell=function(n){ return (!nah||nah.has(n)) && (!treffer||treffer.has(n)); };
    function X(n){ return n.x*cam.s+cam.x; } function Y(n){ return n.y*cam.s+cam.y; }
    N.kanten.forEach(function(k){
      var a=k[0], b=k[1], an=wahl&&(a===wahl||b===wahl||(nah.has(a)&&nah.has(b)&&(a.hub||b.hub)));
      c.globalAlpha=an?0.9:(wahl||frage?0.25:1);
      c.strokeStyle=an?farben.accent:farben.line; c.lineWidth=an?1.6:1;
      c.beginPath(); c.moveTo(X(a),Y(a)); c.lineTo(X(b),Y(b)); c.stroke();
    });
    var mass=Math.max(0.6,Math.min(1.5,cam.s));
    c.textAlign="center"; c.textBaseline="top";
    N.knoten.forEach(function(n){
      var x=X(n), y=Y(n), r=n.r*mass;
      if(x<-60||y<-30||x>B+60||y>H+30) return;
      c.globalAlpha=hell(n)?1:0.15;
      c.beginPath(); c.arc(x,y,r,0,7);
      if(n.hub){ c.fillStyle=farben.paper; c.fill(); c.strokeStyle=farben["ink-2"]; c.lineWidth=1.5; c.stroke(); }
      else { c.fillStyle=farben[n.k]; c.fill(); }
      if(n===wahl){ c.beginPath(); c.arc(x,y,r+4,0,7); c.strokeStyle=farben.ink; c.lineWidth=2; c.stroke(); }
      var zeigen = n===wahl || (treffer&&treffer.has(n)) || (nah&&nah.has(n)&&nah.size<30) ||
                   (!wahl&&!frage&&(n.hub ? (cam.s>0.55||n.nb.length>5) : cam.s>0.95));
      if(zeigen){
        c.font=(n.hub?"12px ":"600 12px ")+"-apple-system,system-ui,sans-serif";
        c.lineWidth=3; c.strokeStyle=farben.paper; c.fillStyle=n.hub?farben["ink-2"]:farben.ink;
        c.strokeText(n.name,x,y+r+3); c.fillText(n.name,x,y+r+3);
      }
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

  function knopf(n,text){ return '<button type="button" class="gh-chip" data-zu="'+esc(n.id)+'">'+(n.hub?'':'<span class="gh-punkt" data-k="'+n.k+'"></span>')+esc(text||n.name)+'</button>'; }
  function karteZeigen(){
    karte.hidden=!wahl; if(!wahl) return;
    var art={firma:"Firma",branche:"Branche",ort:"Ort",event:"Event"}, teile="";
    var direkt=wahl.nb.filter(function(x){ return !x.n.hub; });
    if(wahl.hub) teile='<div class="gh-namen" style="margin-top:8px">'+direkt.map(function(x){ return knopf(x.n); }).join("")+'</div>';
    else {
      if(direkt.length) teile+='<div class="gh-label">Direkt verbunden</div><div class="gh-namen">'+direkt.map(function(x){ return knopf(x.n,x.n.name+" · "+x.g.join(", ")); }).join("")+'</div>';
      wahl.nb.filter(function(x){ return x.n.hub; }).forEach(function(x){
        var andere=x.n.nb.filter(function(y){ return y.n!==wahl; });
        teile+='<div class="gh-label">'+art[x.n.hub]+': '+esc(x.n.name)+'</div><div class="gh-namen">'+andere.slice(0,8).map(function(y){ return knopf(y.n); }).join("")+(andere.length>8?knopf(x.n,"+ "+(andere.length-8)+" weitere"):"")+'</div>';
      });
      if(!teile) teile='<div class="gh-label">Noch keine Verbindung.</div>';
    }
    var unter = wahl.hub ? art[wahl.hub]+" · "+direkt.length+" Personen"
      : KREISE.filter(function(k){ return k[0]===wahl.k; })[0][1]+" · "+[wahl.p.position,wahl.p.firma,wahl.p.ort].filter(Boolean).join(" · ");
    karte.innerHTML='<div class="gh-kopf"><div><b>'+esc(wahl.name)+'</b><small>'+esc(unter)+'</small></div><button type="button" class="gh-chip" data-zumachen aria-label="Schließen">✕</button></div>'+teile+
      (!wahl.hub&&opts.oeffnen?'<button type="button" class="gh-chip" data-oeffnen style="margin-top:10px">Profil öffnen</button>':'');
  }
  function waehlen(n,hin){
    wahl=n||null; karteZeigen();
    if(n&&hin){ folgen=false; cam.s=Math.max(cam.s,1); cam.x=B/2-n.x*cam.s; cam.y=H*0.2-n.y*cam.s; }
    anstossen();
  }
  karte.onclick=function(e){
    var b=e.target.closest("button"); if(!b) return;
    if(b.hasAttribute("data-zumachen")) waehlen(null);
    else if(b.hasAttribute("data-oeffnen")) opts.oeffnen(wahl.id);
    else waehlen(N.knoten.filter(function(n){ return n.id===b.dataset.zu; })[0],true);
  };

  /* Finger und Maus: ein Zeiger zieht Punkt oder Fläche, zwei Zeiger zoomen, kurzes Tippen wählt. */
  var zeiger=new Map(), zug=null, weg=0;
  function ort(e){ var r=cv.getBoundingClientRect(); return {x:e.clientX-r.left, y:e.clientY-r.top}; }
  function unter(p){
    var best=null, bd=Infinity;
    N.knoten.forEach(function(n){ var d=Math.hypot(n.x*cam.s+cam.x-p.x, n.y*cam.s+cam.y-p.y); if(d<Math.max(n.r*cam.s+4,18)&&d<bd){ best=n; bd=d; } });
    return best;
  }
  function zoom(p,f){ var s=Math.max(0.1,Math.min(4,cam.s*f)); f=s/cam.s; cam.x=p.x-(p.x-cam.x)*f; cam.y=p.y-(p.y-cam.y)*f; cam.s=s; folgen=false; anstossen(); }
  cv.onpointerdown=function(e){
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
        if(zug){ zug.fest=true; zug.x=(neu.x-cam.x)/cam.s; zug.y=(neu.y-cam.y)/cam.s; alpha=Math.max(alpha,0.25); }
        else { cam.x+=neu.x-alt.x; cam.y+=neu.y-alt.y; }
        anstossen();
      }
    }
    zeiger.set(e.pointerId,neu);
  };
  cv.onpointerup=cv.onpointercancel=function(e){
    if(zeiger.size===1 && weg<=6 && e.type==="pointerup") waehlen(zug,true);
    if(zug) zug.fest=false;
    zug=null; zeiger.delete(e.pointerId);
  };
  cv.addEventListener("wheel",function(e){ e.preventDefault(); zoom(ort(e),Math.exp(-e.deltaY*(e.ctrlKey?0.01:0.0015))); },{passive:false});

  box.querySelector(".gh-alles").onclick=function(){ folgen=false; waehlen(null); alles(); anstossen(); };
  box.querySelectorAll("[data-g],[data-a]").forEach(function(b){ b.onclick=function(){
    var liste=b.dataset.g?kreise:arten, k=b.dataset.g||b.dataset.a;
    liste[k]=!liste[k]; b.setAttribute("aria-pressed",String(liste[k])); folgen=true; bauen(); alles();
  }; });
  suche.oninput=function(){ frage=suche.value.trim().toLowerCase(); if(frage) waehlen(null); anstossen(); };
  suche.onkeydown=function(e){
    if(e.key!=="Enter"||!frage) return;
    var n=N.knoten.filter(function(n){ return !n.hub && n.name.toLowerCase().indexOf(frage)>=0; })[0];
    if(n){ frage=""; suche.blur(); waehlen(n,true); }
  };

  var waechter=new MutationObserver(function(){ farbenLesen(); anstossen(); });
  waechter.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
  window.addEventListener("resize",groesse);
  var g={ stop:function(){ aus=true; cancelAnimationFrame(lauf); waechter.disconnect(); window.removeEventListener("resize",groesse); },
          neu:function(daten){ D=daten||D; bauen(); } };
  farbenLesen(); bauen(); groesse(); alles(); anstossen();
  return g;
}

Gehirn.netz=netz;
window.Gehirn=Gehirn;
})();
