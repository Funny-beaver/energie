const LEVELS=[
  {n:1,a:"↓",e:"🪫",l:"J'ai pas d'énergie",c:"#FFD3B5"},
  {n:2,a:"=",e:"✔️",l:"OK, neutre",c:"#DCCDF4"},
  {n:3,a:"↑",e:"🔋",l:"J'ai de l'énergie",c:"#C9EBC3"}
];
const KEY="energie-v3"; // v3 = 3 états (1 ↓, 2 =, 3 ↑)
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,"0");
const iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const MONTHS=["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
const DOW=["L","M","M","J","V","S","D"];
const DOWL=["lundi","mardi","mercredi","jeudi","vendredi","samedi","dimanche"];

let state={days:{},examples:false,rem:{on:true,time:"20:00"},lastRem:"",bons:[]};
function load(){
  try{const old=JSON.parse(localStorage.getItem("energie-v1"));
    if(old){if(old.rem&&/^\d{2}:\d{2}$/.test(old.rem.time))state.rem={on:!!old.rem.on,time:old.rem.time};localStorage.removeItem("energie-v1");}}catch(e){}
  try{const v2=JSON.parse(localStorage.getItem("energie-v2"));
    if(v2&&!localStorage.getItem(KEY)){ // 4 états -> 3 : 1,2,3 gardés ; 4 (Submergé) effacé
      const days={};for(const k in (v2.days||{})){const v=+v2.days[k];if(v>=1&&v<=3)days[k]=v;}
      state=Object.assign(state,v2,{days});localStorage.setItem(KEY,JSON.stringify(state));}
    if(v2)localStorage.removeItem("energie-v2");}catch(e){}
  try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.days)state=Object.assign(state,s);}catch(e){}
  for(const k in state.days){const v=state.days[k];if(!(v>=1&&v<=3))delete state.days[k];}
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}}
function seed(){ // exemples : un cycle doux de 7 jours, pour voir le calendrier rempli
  const t=new Date();const pat=[2,3,4,4,5,3,2];
  for(let i=1;i<=40;i++){const d=new Date(t);d.setDate(t.getDate()-i);
    const w=(d.getDay()+6)%7;let v=pat[w]+((i*7)%3===0?-1:0);v=Math.max(1,Math.min(5,v));state.days[iso(d)]=v;}
  state.examples=true;
}

function levelButtons(container,onPick,current){
  container.innerHTML="";
  LEVELS.slice().reverse().forEach(L=>{
    const b=document.createElement("button");b.className="lvl";b.style.background=L.c;
    b.setAttribute("aria-pressed",current===L.n?"true":"false");
    b.innerHTML=`<span class="emo">${L.e}</span><span class="num" aria-hidden="true">${L.a}</span><span class="lab">${L.l}</span>`;
    b.onclick=()=>onPick(L.n);container.appendChild(b);
  });
}

function renderNoter(){
  const t=new Date();
  $("todayLabel").textContent="Aujourd'hui, "+DOWL[(t.getDay()+6)%7]+" "+t.getDate()+" "+MONTHS[t.getMonth()];
  const cur=state.days[iso(t)];
  levelButtons($("levels"),n=>{state.days[iso(new Date())]=n;save();renderNoter();
    const L=LEVELS[n-1];$("saved").textContent="C'est noté "+L.e+" Merci !";celebrate();},cur);
}

let view=new Date();view.setDate(1);
function renderCal(){
  $("monthLabel").textContent=MONTHS[view.getMonth()]+" "+view.getFullYear();
  const g=$("grid");g.innerHTML="";
  DOW.forEach(d=>{const s=document.createElement("div");s.className="dow";s.textContent=d;g.appendChild(s);});
  const first=(view.getDay()+6)%7;
  for(let i=0;i<first;i++)g.appendChild(document.createElement("div"));
  const dim=new Date(view.getFullYear(),view.getMonth()+1,0).getDate();
  const todayIso=iso(new Date());
  for(let d=1;d<=dim;d++){
    const date=new Date(view.getFullYear(),view.getMonth(),d);const k=iso(date);const v=state.days[k];
    const b=document.createElement("button");b.className="day"+(v?" has":"")+(k===todayIso?" today":"");
    if(v)b.style.background=LEVELS[v-1].c;
    b.innerHTML=`<span>${d}</span>${v?`<span class="e">${LEVELS[v-1].e}</span>`:""}`;
    b.setAttribute("aria-label",d+" "+MONTHS[view.getMonth()]+(v?", "+LEVELS[v-1].l:", pas noté"));
    if(date>new Date()){b.disabled=true;b.style.opacity=.4;}
    b.onclick=()=>openPicker(date);g.appendChild(b);
  }
  $("legend").innerHTML=LEVELS.map(L=>`<span><i class="dot"></i>${L.a} ${L.e}</span>`).join("");
  $("legend").querySelectorAll(".dot").forEach((d,i)=>d.style.background=LEVELS[i].c);
  renderCycles();if(cTab==="curve")renderCurve();
  $("exampleNote").hidden=!state.examples;
}
function renderCycles(){
  const cnt=DOW.map(()=>[0,0,0,0]);const t=new Date();
  for(let i=0;i<56;i++){const d=new Date(t);d.setDate(t.getDate()-i);const v=state.days[iso(d)];
    if(v>=1&&v<=3){const w=(d.getDay()+6)%7;cnt[w][v]++;cnt[w][0]++;}}
  const bars=$("bars");bars.innerHTML="";
  cnt.forEach((c,w)=>{const col=document.createElement("div");col.className="bar";
    const st=document.createElement("div");st.className="stack4";
    [3,2,1].forEach(n=>{if(!c[n])return;const seg=document.createElement("i");seg.style.background=LEVELS[n-1].c;seg.style.height=(c[n]/c[0]*100)+"%";st.appendChild(seg);});
    const lab=document.createElement("small");lab.textContent=DOW[w];col.appendChild(st);col.appendChild(lab);bars.appendChild(col);});
  const days=cnt.filter(c=>c[0]).length;
  if(days<3){$("insight").textContent="Note quelques jours pour voir tes cycles.";return;}
  const best=n=>{let bi=-1,br=0;cnt.forEach((c,w)=>{if(c[0]&&c[n]/c[0]>br){br=c[n]/c[0];bi=w;}});return bi;};
  const parts=[];const low=best(1),high=best(3);
  if(low>=0)parts.push("↓ "+LEVELS[0].e+" Moins d'énergie surtout le "+DOWL[low]+".");
  if(high>=0)parts.push("↑ "+LEVELS[2].e+" Plus d'énergie surtout le "+DOWL[high]+".");
  $("insight").textContent=parts.join(" ")||"Pas de jour qui se démarque.";
}
let pickDate=null;
function openPicker(date){
  pickDate=date;$("pickTitle").textContent="Le "+date.getDate()+" "+MONTHS[date.getMonth()];
  levelButtons($("pickLevels"),n=>{state.days[iso(pickDate)]=n;save();closePicker();renderCal();},state.days[iso(date)]);
  $("picker").hidden=false;
}
function closePicker(){$("picker").hidden=true;}
$("pickClose").onclick=closePicker;
$("pickClear").onclick=()=>{delete state.days[iso(pickDate)];save();closePicker();renderCal();};
$("picker").onclick=e=>{if(e.target.id==="picker")closePicker();};
$("prev").onclick=()=>{view.setMonth(view.getMonth()-1);renderCal();};
$("next").onclick=()=>{view.setMonth(view.getMonth()+1);renderCal();};
$("clearEx").onclick=()=>{state.days={};state.examples=false;save();renderCal();renderNoter();};

function renderRappel(){$("remOn").checked=state.rem.on;$("remTime").value=state.rem.time;}
$("remOn").onchange=e=>{state.rem.on=e.target.checked;save();};
$("remTime").onchange=e=>{state.rem.time=e.target.value||"20:00";save();};
function checkReminder(){
  const n=new Date();const hm=pad(n.getHours())+":"+pad(n.getMinutes());
  if(state.rem.on&&hm>=state.rem.time&&state.lastRem!==iso(n)&&!state.days[iso(n)]){$("banner").hidden=false;}
  if(state.days[iso(n)])$("banner").hidden=true;
}
$("banner").onclick=()=>{state.lastRem=iso(new Date());save();$("banner").hidden=true;show("noter");};

const GIFTS=["un bisou","un câlin","un resto","une soirée caliente","une tablette de Milka noisettes"];
function streak(){ // jours d'affilée jusqu'à aujourd'hui (ou hier si aujourd'hui n'est pas encore noté)
  const d=new Date();if(!state.days[iso(d)])d.setDate(d.getDate()-1);
  let n=0;while(state.days[iso(d)]){n++;d.setDate(d.getDate()-1);}return n;
}
function hearts(box,emojis){
  const h=document.createElement("div");h.className="hearts";
  for(let i=0;i<9;i++){const sp=document.createElement("span");sp.textContent=emojis[i%emojis.length];
    sp.style.left=(10+i*10)+"%";sp.style.animationDelay=(i*0.18)+"s";h.appendChild(sp);}
  box.appendChild(h);
}
function celebrate(forced){
  const m=$("macaron");const n=forced||streak();
  if(!forced&&!state.days[iso(new Date())]){m.hidden=true;return;}
  m.className="macaron";m.innerHTML="";
  if(n>0&&n%7===0){m.classList.add("week");
    m.innerHTML=`<span class="big">${n}</span><b>jours d'affilée !</b><span class="streak">Bravo petit cœur 🌟</span>`;
    hearts(m,["🌟","💚","✨"]);}
  else{m.innerHTML=`<b>Bravo petit cœur, c'est rempli pour aujourd'hui</b><span>❤❤❤</span>`+(n>1?`<span class="streak">${n} jours d'affilée</span>`:"");
    hearts(m,["❤","💗","💕"]);}
  [[6,14],[88,18],[12,72],[92,70],[50,8]].forEach(([x,y],i)=>{const sp=document.createElement("span");sp.className="spark";sp.textContent="✨";
    sp.style.left=x+"%";sp.style.top=y+"%";sp.style.animationDelay=(i*0.35)+"s";m.appendChild(sp);});
  m.hidden=false;void m.offsetWidth;m.classList.add("pop");
  checkBon(n);
}
function checkBon(n){
  if(n>0&&n%30===0&&!state.bons.some(b=>b.streakEnd===iso(new Date()))){state.bons.push({streakEnd:iso(new Date()),gift:null,sent:false});save();}
  renderBon();
}
let bonPick=null;
function renderBon(){
  const b=state.bons.find(x=>!x.sent);const box=$("bon");
  if(!b){box.hidden=true;return;}
  box.hidden=false;const c=$("bonChips");c.innerHTML="";
  GIFTS.forEach(g=>{const ch=document.createElement("button");ch.className="chip";ch.textContent="Bon pour "+g;
    ch.setAttribute("aria-pressed",bonPick===g?"true":"false");ch.onclick=()=>{bonPick=g;renderBon();};c.appendChild(ch);});
  $("bonSend").hidden=!bonPick;
}
async function sendBon(){
  const b=state.bons.find(x=>!x.sent);if(!b||!bonPick)return;
  const text="🎟️ Bon pour "+bonPick+" ❤ Je l'ai gagné en notant mon énergie 30 jours d'affilée !";
  try{if(navigator.share){await navigator.share({text});b.gift=bonPick;b.sent=true;save();$("bonMsg").textContent="Envoyé ✓";bonPick=null;setTimeout(renderBon,1500);return;}}
  catch(e){if(e&&e.name==="AbortError")return;}
  try{await navigator.clipboard.writeText(text);$("bonMsg").textContent="Message copié. Colle-le dans Messages.";}
  catch(e){$("bonMsg").textContent=text;}
}
$("bonSend").onclick=sendBon;
// easter egg : toucher le titre fait apparaître la chouette (coucou !)
$("hello").addEventListener("click",()=>{const h=$("hello");if(h.classList.contains("play"))return;
  h.classList.add("play");setTimeout(()=>h.classList.remove("play"),3000);});

// ---- Courbe ----
const PERIODS=[["week","Semaine"],["roll","Mois glissant"],["month","Mois calendaire"],["quarter","Trimestre"],["year","Année"]];
let cPeriod="week",cOffset=0,cTab="curve";
function addDays(d,n){const x=new Date(d);x.setDate(x.getDate()+n);return x;}
function periodRange(){
  const t=new Date();t.setHours(0,0,0,0);let a,b,label;
  if(cPeriod==="week"){const mon=addDays(t,-((t.getDay()+6)%7)+7*cOffset);a=mon;b=addDays(mon,6);label="Semaine du "+a.getDate()+" "+MONTHS[a.getMonth()];}
  else if(cPeriod==="roll"){b=addDays(t,30*cOffset);a=addDays(b,-29);label="Du "+a.getDate()+" "+MONTHS[a.getMonth()]+" au "+b.getDate()+" "+MONTHS[b.getMonth()];}
  else if(cPeriod==="month"){a=new Date(t.getFullYear(),t.getMonth()+cOffset,1);b=new Date(a.getFullYear(),a.getMonth()+1,0);label=MONTHS[a.getMonth()]+" "+a.getFullYear();}
  else if(cPeriod==="quarter"){const q=Math.floor(t.getMonth()/3)+cOffset;a=new Date(t.getFullYear(),q*3,1);b=new Date(a.getFullYear(),a.getMonth()+3,0);label=(Math.floor(a.getMonth()/3)+1)+"ᵉ trimestre "+a.getFullYear();}
  else{a=new Date(t.getFullYear()+cOffset,0,1);b=new Date(a.getFullYear(),11,31);label="Année "+a.getFullYear();}
  return {a,b,label};
}
function curvePoints(){ // [{x:index,v:1..3|null,lab}]
  const {a,b}=periodRange();const weekly=(cPeriod==="quarter"||cPeriod==="year");const pts=[];
  if(!weekly){for(let d=new Date(a);d<=b;d=addDays(d,1)){const v=state.days[iso(d)];pts.push({v:v>=1&&v<=3?v:null,d:new Date(d)});}}
  else{let d=addDays(a,-((a.getDay()+6)%7));while(d<=b){let s=0,n=0;for(let i=0;i<7;i++){const k=addDays(d,i);if(k<a||k>b)continue;const v=state.days[iso(k)];if(v>=1&&v<=3){s+=v;n++;}}
    pts.push({v:n?s/n:null,d:new Date(d)});d=addDays(d,7);}}
  return {pts,weekly};
}
function smoothPath(p){ // Catmull-Rom -> Bézier
  if(p.length===1)return `M${p[0][0]},${p[0][1]}`;
  let s=`M${p[0][0]},${p[0][1]}`;
  for(let i=0;i<p.length-1;i++){const p0=p[i-1]||p[i],p1=p[i],p2=p[i+1],p3=p[i+2]||p2;
    const c1=[p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6],c2=[p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6];
    s+=` C${c1[0].toFixed(1)},${Math.max(18,Math.min(146,c1[1])).toFixed(1)} ${c2[0].toFixed(1)},${Math.max(18,Math.min(146,c2[1])).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;}
  return s;
}
function renderCurve(){
  $("periods").innerHTML="";
  PERIODS.forEach(([k,l])=>{const b=document.createElement("button");b.className="chip";b.textContent=l;b.setAttribute("aria-pressed",k===cPeriod?"true":"false");
    b.onclick=()=>{cPeriod=k;cOffset=0;renderCurve();};$("periods").appendChild(b);});
  const {label}=periodRange();$("cLabel").textContent=label;$("cNext").disabled=cOffset>=0;
  const {pts,weekly}=curvePoints();const L=34,R=332,T=22,B=142;const n=pts.length;
  const X=i=>n<2?(L+R)/2:L+(R-L)*i/(n-1),Y=v=>B-(v-1)/2*(B-T);
  let svg=`<defs><linearGradient id="cg" x1="0" y1="${T}" x2="0" y2="${B}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7CC673"/><stop offset=".5" stop-color="#A98BE0"/><stop offset="1" stop-color="#F5A06B"/></linearGradient></defs>`;
  [[3,"🔋"],[2,"✔️"],[1,"🪫"]].forEach(([v,e])=>{svg+=`<line class="grid" x1="${L}" x2="${R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="emo" x="4" y="${Y(v)+5}">${e}</text>`;});
  // segments séparés aux jours sans note
  let seg=[],count=0;const flush=()=>{if(seg.length>1)svg+=`<path d="${smoothPath(seg)}" fill="none" stroke="url(#cg)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    seg.forEach(q=>svg+=`<circle cx="${q[0]}" cy="${q[1]}" r="${n>40?2:3.5}" fill="url(#cg)"/>`);seg=[];};
  pts.forEach((q,i)=>{if(q.v==null){flush();return;}count++;seg.push([X(i),Y(q.v)]);});flush();
  // étiquettes en bas
  const step=Math.max(1,Math.ceil(n/7));
  pts.forEach((q,i)=>{if(i%step&&i!==n-1)return;const t=cPeriod==="week"?DOW[(q.d.getDay()+6)%7]:(cPeriod==="year"?MONTHS[q.d.getMonth()].slice(0,3):q.d.getDate()+"/"+(q.d.getMonth()+1));
    svg+=`<text x="${X(i)}" y="168" text-anchor="middle">${t}</text>`;});
  $("curve").innerHTML=svg;
  $("cNote").textContent=count?(weekly?"Un point = la moyenne d'une semaine.":"Un point = un jour. Les trous sont les jours sans note."):"Aucune note sur cette période.";
}
function showTab(t){cTab=t;$("tabCurve").setAttribute("aria-selected",t==="curve");$("tabCycles").setAttribute("aria-selected",t==="cycles");
  $("paneCurve").hidden=t!=="curve";$("paneCycles").hidden=t!=="cycles";if(t==="curve")renderCurve();}
$("tabCurve").onclick=()=>showTab("curve");$("tabCycles").onclick=()=>showTab("cycles");
$("cPrev").onclick=()=>{cOffset--;renderCurve();};$("cNext").onclick=()=>{if(cOffset<0){cOffset++;renderCurve();}};

// ---- Export Excel de la période affichée ----
async function exportXlsx(){
  const {label}=periodRange();const {pts,weekly}=curvePoints();
  const name=n=>n>=2.5?LEVELS[2]:n>=1.5?LEVELS[1]:LEVELS[0];
  const fmt=d=>pad(d.getDate())+"/"+pad(d.getMonth()+1)+"/"+d.getFullYear();
  const rows=[[weekly?"Semaine du":"Date","État","Valeur"]];
  pts.forEach(q=>rows.push([fmt(q.d),q.v==null?"":(weekly?"Moyenne ":"")+name(q.v).e+" "+name(q.v).l,q.v==null?"":Math.round(q.v*100)/100]));
  const legend=["Légende","3 = "+LEVELS[2].e+" "+LEVELS[2].l,"2 = "+LEVELS[1].e+" "+LEVELS[1].l,"1 = "+LEVELS[0].e+" "+LEVELS[0].l];
  const blob=buildXlsx({title:"Mon énergie : "+label,rows,legend});
  const fname="energie-"+label.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+".xlsx";
  try{const f=new File([blob],fname,{type:blob.type});
    if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:fname});$("xlsMsg").textContent="Fichier prêt ✓";return;}}
  catch(e){if(e&&e.name==="AbortError")return;}
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=fname;document.body.appendChild(a);a.click();a.remove();
  $("xlsMsg").textContent="Fichier enregistré ✓ ("+fname+")";
}
$("xlsBtn").onclick=exportXlsx;
function show(v){
  ["noter","cal","rappel"].forEach(x=>$("v-"+x).hidden=x!==v);
  document.querySelectorAll(".nav button").forEach(b=>b.setAttribute("aria-current",b.dataset.v===v?"page":"false"));
  if(v==="noter")renderNoter();if(v==="cal")renderCal();if(v==="rappel")renderRappel();
  window.scrollTo(0,0);
}
document.querySelectorAll(".nav button").forEach(b=>b.onclick=()=>show(b.dataset.v));

async function exportData(){
  const name="energie-"+iso(new Date())+".json";
  const blob=new Blob([JSON.stringify({app:"energie",v:1,days:state.days,rem:state.rem},null,1)],{type:"application/json"});
  try{const f=new File([blob],name,{type:"application/json"});
    if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:name});$("backupMsg").textContent="Copie prête ✓";return;}}catch(e){if(e&&e.name==="AbortError")return;}
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();
  $("backupMsg").textContent="Copie enregistrée ✓";
}
$("exportBtn").onclick=exportData;
$("importFile").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();
  r.onload=()=>{try{const d=JSON.parse(r.result);if(!d||typeof d.days!=="object")throw 0;
    const clean={};for(const k in d.days){const v=+d.days[k];if(/^\d{4}-\d{2}-\d{2}$/.test(k)&&v>=1&&v<=3)clean[k]=v;}
    state.days=clean;state.examples=false;if(d.rem&&/^\d{2}:\d{2}$/.test(d.rem.time))state.rem={on:!!d.rem.on,time:d.rem.time};
    save();$("backupMsg").textContent="Données restaurées ✓";renderRappel();}
  catch(err){$("backupMsg").textContent="Ce fichier n'est pas une sauvegarde de l'app.";}
  e.target.value="";};r.readAsText(f);};
if("serviceWorker" in navigator){
  const hadController=!!navigator.serviceWorker.controller;let reloading=false;
  navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(reg=>{
    reg.update().catch(()=>{});
    document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")reg.update().catch(()=>{});});
  }).catch(()=>{});
  // une nouvelle version vient de s'installer : on recharge une fois (les données restent)
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if(hadController&&!reloading){reloading=true;location.reload();}});
}
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist();}catch(e){}
load();if(!Array.isArray(state.bons))state.bons=[];save();show("noter");celebrate();checkReminder();setInterval(checkReminder,30000);
