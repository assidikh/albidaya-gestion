'use strict';
const CLE='albidaya_gestion_v1';
const STATUTS={contact:'Intéressé',inscrit:'Inscrit',encours:'En cours',termine:'Terminé',abandon:'Abandonné'};
const JOURS=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
const MODALITES={unique:'Paiement en une fois',tranches:'Paiement en tranches',mensuel:'Paiement mensuel',libre:'Paiement libre'};
const PAIEMENTS=['Espèces','Airtel Money','Moov Money','Virement','Autre'];
const P_STATUTS={nouveau:'Nouveau',discussion:'En discussion',attente:'Attend le paiement',paye:'Payé',perdu:'Pas intéressé'};
const COURT={'Groupe WhatsApp':'WhatsApp','Landing page':'Site','Bouche-à-oreille':'Bouche'};
const court=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'';
const SOURCES=['TikTok','Groupe WhatsApp','Landing page','Facebook','Bouche-à-oreille','Autre'];
const defaut=()=>({cours:[],groupes:[],apprenants:[],prospects:[],seances:[],compteurs:{},derniereSauvegarde:'',
 reglages:{ville:"N'Djaména, Tchad",telephone:'',email:'',site:'albidaya.barkey.tech',signataire:'Aboubakar Assidikh Youssouf',titre:'Formateur',cachetHaut:'Albidaya · Cours de français',cachetBas:"N'Djaména - Tchad",condition:'',signature:'',indicatif:'235',objectif:100,derniereSource:'TikTok',devise:'FCFA',masquer:false},
 messages:[
 {id:'p1',nom:'Prospect : présentation (français)',texte:"Bonjour {nom}, merci pour votre intérêt pour la formation de français Albidaya. Toutes les informations (programme, prix, vidéo) sont ici : {lien} . Avez-vous des questions ?"},
 {id:'p2',nom:'Prospect : présentation (arabe)',texte:"السلام عليكم {nom}، شكرا على اهتمامك بدورة الفرنسي في البداية. كل المعلومات (البرنامج، السعر، الفيديو) هنا: {lien} . عندك سؤال؟"},
 {id:'p3',nom:'Prospect : dernière relance (français)',texte:"Bonjour {nom}, les inscriptions pour le prochain groupe ferment bientôt. Souhaitez-vous réserver votre place ?"},
 {id:'p4',nom:'Prospect : dernière relance (arabe)',texte:"السلام عليكم {nom}، التسجيل للمجموعة الجاية قرّب يتقفل. داير تحجز مكانك؟"},
 {id:'m1',nom:'Intéressé sans réponse (français)',texte:"Bonjour {nom}, vous nous avez contactés pour les cours de français Albidaya. Souhaitez-vous vous inscrire ? Je reste disponible pour vos questions."},
 {id:'m2',nom:'Solde à payer (français)',texte:"Bonjour {nom}, petit rappel : il reste {solde} à régler pour la formation « {cours} ». Merci."},
 {id:'m3',nom:'Rappel de séance (français)',texte:"Bonjour {nom}, rappel de votre séance en direct : {seances}. {lien}"},
 {id:'m4',nom:'Intéressé (arabe)',texte:"السلام عليكم {nom}، إنت سألت من دروس الفرنسي في البداية. دايـر تسجل؟ لو عندك سؤال، أنا قاعد."},
 {id:'m5',nom:'Solde à payer (arabe)',texte:"السلام عليكم {nom}، للتذكير: باقي عليك {solde} لدورة « {cours} ». شكرا."},
 {id:'m6',nom:'Rappel de séance (arabe)',texte:"السلام عليكم {nom}، للتذكير بالحصة المباشرة: {seances} {lien}"},
 {id:'m7',nom:'Solde avant la date limite (français)',texte:"Bonjour {nom}, petit rappel : il reste {solde} à régler pour la formation « {cours} », au plus tard le {echeance}. Merci."},
 {id:'m8',nom:'Solde avant la date limite (arabe)',texte:"السلام عليكم {nom}، للتذكير: باقي عليك {solde} لدورة « {cours} »، وآخر أجل للدفع هو {echeance}. شكرا."}]});
let db=defaut(),migres=0,migreSeances=0;
try{const s=localStorage.getItem(CLE);if(s)db=normaliser(JSON.parse(s))}catch(e){setTimeout(()=>toast('Lecture des données impossible'),500)}
if(migres||migreSeances){sauver();if(migres)setTimeout(()=>toast(`${migres} intéressé(s) déplacé(s) dans Prospects`),600)}
function normaliser(x){const d=defaut(),r={...d,...x,reglages:{...d.reglages,...x.reglages}};
 if(!Array.isArray(r.prospects))r.prospects=[];
 // Anciennes présences (par groupe) transformées en séances rattachées à un cours
 if(!Array.isArray(x.seances)){r.seances=[];const m={};
   (r.apprenants||[]).forEach(a=>(a.presences||[]).forEach(p=>{const k=p.date+'|'+(p.groupeId||'');
     const o=m[k]=m[k]||{date:p.date,groupeId:p.groupeId||'',pr:{},cs:{}};o.pr[a.id]=p.present?'p':'a';if(a.coursId)o.cs[a.coursId]=(o.cs[a.coursId]||0)+1}));
   Object.values(m).sort((a,b)=>a.date.localeCompare(b.date)).forEach(o=>{const cid=Object.keys(o.cs).sort((a,b)=>o.cs[b]-o.cs[a])[0];if(!cid)return;
     r.seances.push({id:uid(),coursId:cid,groupeId:o.groupeId,date:o.date,numero:r.seances.filter(s=>s.coursId===cid&&s.groupeId===o.groupeId).length+1,theme:'',notes:'',presences:o.pr});migreSeances++});
   (r.apprenants||[]).forEach(a=>a.presences=[])}
 // Les « Intéressés » (sans paiement ni reçu) enregistrés comme apprenants deviennent des prospects
 r.apprenants=(r.apprenants||[]).filter(a=>{
   if(a.statut!=='contact'||a.paiements?.length||a.recus?.length)return true;
   r.prospects.push({id:a.id,nom:a.nom,whatsapp:a.whatsapp||'',source:'Autre',date:a.inscription||auj(),statut:'nouveau',relance:auj(),
     notes:[a.ville&&'Ville : '+a.ville,a.email&&'Email : '+a.email,a.notes].filter(Boolean).join(' · '),nbRelances:0,historique:[],apprenantId:''});
   migres++;return false});
 const ids=new Set(r.messages.map(m=>m.id));d.messages.filter(m=>m.id.startsWith('p')&&!ids.has(m.id)).reverse().forEach(m=>r.messages.unshift(m));
 d.messages.filter(m=>['m7','m8'].includes(m.id)&&!ids.has(m.id)).forEach(m=>r.messages.push(m));
 return r}
function sauver(){try{localStorage.setItem(CLE,JSON.stringify(db));return true}catch(e){alert('Enregistrement impossible : mémoire pleine ou navigation privée.');return false}}

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>'&#'+m.charCodeAt(0)+';');
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function auj(){const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)}
function dateFr(s){return s?s.split('-').reverse().join('/'):''}
const dev=()=>String(db.reglages.devise||'FCFA').trim()||'FCFA';
function nombre(n){return Math.round(n||0).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ')}
function argent(n,d){return nombre(n)+' '+(d||dev())}
const masque=()=>!!db.reglages.masquer;
// Gros montant du tableau de bord : devise plus petite, ou points si les montants sont masqués
const montant=n=>masque()?'<span class="cache">●●●●●</span>':`${nombre(n)}<small>${esc(dev())}</small>`;
const seancesCours=id=>db.seances.filter(s=>s.coursId===id).sort((a,b)=>a.date.localeCompare(b.date)||a.numero-b.numero);
// Participation d'un apprenant : séances où il était attendu, séances où il était présent, taux
function suiviA(a){const l=db.seances.filter(s=>s.presences&&Object.hasOwn(s.presences,a.id)).sort((x,y)=>x.date.localeCompare(y.date));
  const p=l.filter(s=>s.presences[a.id]==='p').length;return{l,p,t:l.length?Math.round(p*100/l.length):null}}
const classeTaux=t=>t===null?'':t>=75?'ok':t>=50?'':'du';
const cours=id=>db.cours.find(c=>c.id===id);
const groupe=id=>db.groupes.find(g=>g.id===id);
const apprenant=id=>db.apprenants.find(a=>a.id===id);
const paye=a=>a.paiements.reduce((s,p)=>s+p.montant,0);
const solde=a=>['contact','abandon'].includes(a.statut)?0:Math.max(0,a.total-paye(a));
// Date limite du solde = date du 1er versement + 30 jours (seulement si un solde reste à payer)
const ajoutJ=(s,n)=>{const[y,m,j]=s.split('-').map(Number);return new Date(Date.UTC(y,m-1,j+n)).toISOString().slice(0,10)};
const echeance=a=>{if(!solde(a)||!a.paiements.length)return'';const d=a.paiements.map(p=>p.date).filter(Boolean).sort()[0];return d?ajoutJ(d,30):''};
const soldeEnRetard=a=>{const e=echeance(a);return!!e&&e<auj()};
const rienPaye=a=>solde(a)>0&&!a.paiements.length;
const joursDepuis=s=>{if(!s)return 0;const[y,m,j]=s.split('-').map(Number),[Y,M,J]=auj().split('-').map(Number);return Math.max(0,Math.round((Date.UTC(Y,M-1,J)-Date.UTC(y,m-1,j))/864e5))};
const texteRien=a=>{const n=joursDepuis(a.inscription);return 'Rien payé · '+(n?'inscrit depuis '+n+' jour'+(n>1?'s':''):"inscrit aujourd'hui")};
const badgeEcheance=a=>{if(rienPaye(a))return`<span class="badge rouge">${texteRien(a)}</span>`;const e=echeance(a);return e?`<span class="badge ${soldeEnRetard(a)?'rouge':''}">${soldeEnRetard(a)?'Solde en retard depuis le ':'Solde avant le '}${court(e)}</span>`:''};
// Ordre : acomptes en retard, puis inscrits sans paiement (le plus ancien d'abord), puis acomptes par date limite
const rang=a=>soldeEnRetard(a)?0:rienPaye(a)?1:2;
const parEcheance=(a,b)=>rang(a)-rang(b)||(rang(a)===1?(a.inscription||'').localeCompare(b.inscription||''):(echeance(a)||'9999-99-99').localeCompare(echeance(b)||'9999-99-99'));
const seances=g=>g?g.seances.map(s=>`${JOURS[s.jour]} ${s.debut}${s.fin?'-'+s.fin:''}`).join(', '):'';
function numWa(n){let x=String(n).replace(/[^\d+]/g,'');if(x.startsWith('+'))return x.slice(1);if(x.startsWith('00'))return x.slice(2);return x.length<=8?db.reglages.indicatif+x:x}
const prospect=id=>db.prospects.find(p=>p.id===id);
const pActif=p=>!['paye','perdu'].includes(p.statut);
const aRelancer=p=>pActif(p)&&p.relance&&p.relance<=auj();
const payeProspect=p=>{const a=apprenant(p.apprenantId);return a?paye(a):0};
const acheteurs=()=>db.apprenants.filter(a=>paye(a)>0).length;
const plusJours=n=>{const d=new Date();d.setDate(d.getDate()+n);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const lienWa=(n,t)=>`https://wa.me/${numWa(n)}${t?'?text='+encodeURIComponent(t):''}`;
let minuterie;
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(minuterie);minuterie=setTimeout(()=>e.style.display='none',3000)}
const options=(liste,val)=>liste.map(([v,t])=>`<option value="${esc(v)}"${String(v)===String(val)?' selected':''}>${esc(t)}</option>`).join('');
const champ=(nom,lib,val='',type='text',plus='')=>`<label for="${nom}">${lib}</label><input id="${nom}" name="${nom}" type="${type}" value="${esc(val)}" ${plus}>`;
const choix=(nom,lib,liste,val)=>`<label for="${nom}">${lib}</label><select id="${nom}" name="${nom}">${options(liste,val)}</select>`;
const zone=(nom,lib,val='')=>`<label for="${nom}">${lib}</label><textarea id="${nom}" name="${nom}">${esc(val)}</textarea>`;
const aller=h=>{if(location.hash===h)afficher();else location.hash=h};
const remplacer=h=>{history.replaceState(null,'',h);afficher()};
function page(titre,html){$('#titre').textContent=titre;$('#vue').innerHTML=html}
function formulaire(fn){const f=$('#vue form');f.onsubmit=e=>{e.preventDefault();fn(Object.fromEntries(new FormData(f)),f)}}
const clic=(s,fn)=>{const e=$(s);if(e)e.onclick=fn};

const carteApprenant=(a,cacher)=>`<a class="carte" href="#apprenant/${esc(a.id)}"><div class="ligne"><strong>${esc(a.nom)}</strong><span class="badge">${STATUTS[a.statut]}</span></div><div class="petit">${esc(cours(a.coursId)?.nom||'Cours non choisi')}${a.ville?' · '+esc(a.ville):''}</div>${solde(a)?`<div class="petit"><span class="badge du">Reste ${cacher===true?'••••':argent(solde(a))}</span> ${badgeEcheance(a)}</div>`:''}</a>`;
const OEIL='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
// Cours principal d'un groupe = celui que suivent le plus de ses membres
function coursDuGroupe(g){const n={};db.apprenants.forEach(a=>{if(a.groupeId===g.id&&a.coursId)n[a.coursId]=(n[a.coursId]||0)+1});return cours(Object.keys(n).sort((a,b)=>n[b]-n[a])[0])}

const vues={
accueil(){
  const A=db.apprenants,mois=auj().slice(0,7),tous=A.flatMap(a=>a.paiements);
  const n=s=>A.filter(a=>a.statut===s).length;
  const dus=A.filter(a=>solde(a)>0);
  const jour=new Date().getDay();
  const duJour=db.groupes.flatMap(g=>g.seances.filter(s=>+s.jour===jour).map(s=>({g,s}))).sort((a,b)=>a.s.debut.localeCompare(b.s.debut));
  const marques=db.seances.flatMap(s=>Object.values(s.presences||{})),presMoy=marques.length?Math.round(marques.filter(x=>x==='p').length*100/marques.length):null;
  const vieux=A.length&&(!db.derniereSauvegarde||(Date.now()-new Date(db.derniereSauvegarde))>7*864e5);
  page('Albidaya Gestion',`
  ${vieux?'<a class="carte du" href="#reglages"><strong>Pensez à sauvegarder vos données</strong><div class="petit">Aucune sauvegarde depuis plus de 7 jours.</div></a>':''}
  ${!db.cours.length?'<a class="carte" href="#cours-form"><strong>Pour commencer : créez votre premier cours ›</strong></a>':''}
  ${objectifHtml()}
  ${(r=>r?`<a class="carte du" href="#prospects/relance"><strong>${r} prospect(s) à relancer aujourd'hui ›</strong></a>`:'')(db.prospects.filter(aRelancer).length)}
  <div class="duo"><a class="btn o" href="#prospect-form">+ Prospect</a><a class="btn" href="#apprenant-form">+ Apprenant</a></div>
  <div class="ligne entete"><h2>Mes chiffres</h2><button class="oeil" id="oeil" aria-pressed="${masque()}">${OEIL}${masque()?'<path d="M3 3l18 18"/>':''}</svg>${masque()?'Afficher':'Masquer'} les montants</button></div>
  <div class="stats">
  <div class="stat large"><span>Total encaissé</span><strong class="mt">${montant(tous.reduce((s,p)=>s+p.montant,0))}</strong></div>
  <div class="stat"><strong class="mt">${montant(tous.filter(p=>p.date.startsWith(mois)).reduce((s,p)=>s+p.montant,0))}</strong><span>Encaissé ce mois</span></div>
  <div class="stat"><strong class="mt">${montant(dus.reduce((s,a)=>s+solde(a),0))}</strong><span>Reste à encaisser</span></div>
  <div class="stat"><strong>${n('inscrit')+n('encours')}</strong><span>Inscrits et en cours</span></div>
  <a class="stat" href="#prospects/actifs" style="text-decoration:none"><strong>${db.prospects.filter(pActif).length}</strong><span>Prospects en cours ›</span></a>
  <div class="stat"><strong>${n('termine')}</strong><span>Formations terminées</span></div>
  <div class="stat"><strong>${presMoy===null?'—':presMoy+' %'}</strong><span>Présence moyenne aux séances</span></div></div>
  <h2>Séances d'aujourd'hui</h2>${duJour.map(({g,s})=>{const c=coursDuGroupe(g),fait=c&&db.seances.some(x=>x.coursId===c.id&&x.groupeId===g.id&&x.date===auj());
    return`<a class="carte" href="${c?`#seance-form/${esc(c.id)}//${esc(g.id)}`:`#groupe/${esc(g.id)}`}"><div class="ligne"><strong>${esc(g.nom)}</strong><span class="badge ${fait?'ok':''}">${fait?'✓ notée':esc(s.debut)}</span></div><div class="petit">${fait?'Séance déjà enregistrée':c?'Touchez pour noter la séance et les présences ›':'Aucun cours dans ce groupe'}</div></a>`}).join('')||'<div class="petit">Aucune séance prévue.</div>'}
  <h2>Soldes à payer</h2>${(n=>n?`<div class="carte du"><strong>${n} solde(s) en retard</strong><div class="petit">Plus d'un mois depuis le premier versement.</div></div>`:'')(dus.filter(soldeEnRetard).length)}${(n=>n?`<div class="carte du"><strong>${n} inscrit(s) n'ont encore rien payé</strong><div class="petit">À relancer en priorité, du plus ancien au plus récent.</div></div>`:'')(dus.filter(rienPaye).length)}${dus.slice().sort(parEcheance).map(a=>carteApprenant(a,masque())).join('')||'<div class="petit">Aucun solde en attente.</div>'}`);
  clic('#oeil',()=>{db.reglages.masquer=!masque();sauver();afficher()});
},
apprenants(){
  page('Apprenants',`<a class="btn o" href="#apprenant-form">+ Nouvel apprenant</a>
  <input id="q" placeholder="Rechercher : nom, ville, numéro" aria-label="Rechercher">
  <div class="duo" style="margin:8px 0"><select id="fs" aria-label="Statut">${options([['','Tous les statuts'],...Object.entries(STATUTS)])}</select><select id="fc" aria-label="Cours">${options([['','Tous les cours'],...db.cours.map(c=>[c.id,c.nom])])}</select></div><div id="liste"></div>`);
  const maj=()=>{const q=$('#q').value.toLowerCase(),s=$('#fs').value,c=$('#fc').value;
    const l=db.apprenants.filter(a=>(!s||a.statut===s)&&(!c||a.coursId===c)&&[a.nom,a.ville,a.whatsapp].join(' ').toLowerCase().includes(q));
    $('#liste').innerHTML=`<div class="petit">${l.length} apprenant(s)</div>`+(l.slice().reverse().map(carteApprenant).join('')||'<div class="vide">Aucun apprenant.</div>')};
  $('#q').oninput=$('#fs').onchange=$('#fc').onchange=maj;maj();
},
prospects(filtre){
  const P=db.prospects,obj=+db.reglages.objectif||100;
  const payes=P.filter(p=>p.statut==='paye').length;
  const parSource=SOURCES.map(s=>{const l=P.filter(p=>p.source===s),k=l.filter(p=>p.statut==='paye').length;return[s,l.length,k]}).filter(x=>x[1]);
  page('Prospects',`${objectifHtml()}
  <a class="btn o" href="#prospect-form">+ Nouveau prospect</a>
  <div class="stats">
  <div class="stat"><strong>${P.length}</strong><span>Prospects au total</span></div>
  <div class="stat"><strong>${P.filter(aRelancer).length}</strong><span>À relancer aujourd'hui</span></div>
  <div class="stat"><strong>${payes}</strong><span>Prospects devenus payants</span></div>
  <div class="stat"><strong>${P.length?Math.round(payes*100/P.length):0} %</strong><span>Taux de conversion</span></div></div>
  <h2>Tableau de suivi</h2>
  <input id="q" placeholder="Rechercher : nom, numéro, notes" aria-label="Rechercher">
  <div class="duo" style="margin:8px 0"><select id="fs" aria-label="Statut">${options([['','Tous les statuts'],['relance','⏰ À relancer aujourd\'hui'],['actifs','En cours (ni payé ni perdu)'],...Object.entries(P_STATUTS)],filtre||'')}</select><select id="fo" aria-label="Source">${options([['','Toutes les sources'],...SOURCES.map(s=>[s,s])])}</select></div>
  <div id="liste"></div>
  ${parSource.length?`<h2>Quelle source rapporte le plus ?</h2><div class="tableau"><table><thead><tr><th>Source</th><th>Prospects</th><th>Payés</th><th>Conversion</th></tr></thead><tbody>${parSource.map(([s,n,k])=>`<tr><td>${esc(s)}</td><td>${n}</td><td>${k}</td><td>${Math.round(k*100/n)} %</td></tr>`).join('')}</tbody></table></div>`:''}`);
  const maj=()=>{const q=$('#q').value.toLowerCase(),s=$('#fs').value,o=$('#fo').value;
    const l=P.filter(p=>(!s||(s==='relance'?aRelancer(p):s==='actifs'?pActif(p):p.statut===s))&&(!o||p.source===o)&&[p.nom,p.whatsapp,p.notes].join(' ').toLowerCase().includes(q))
      .sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.id.localeCompare(a.id));
    $('#liste').innerHTML=`<div class="petit">${l.length} prospect(s) · touchez un nom pour ouvrir la fiche</div>`+(l.length?`<div class="tableau"><table><thead><tr><th>Nom</th><th>Source</th><th>Date</th><th>Statut</th><th>Relance</th><th>Payé</th></tr></thead><tbody>${l.map(p=>{const m=payeProspect(p);
      return`<tr><td><a href="#prospect/${esc(p.id)}"><strong>${esc(p.nom)}</strong></a></td><td>${esc(COURT[p.source]||p.source)}</td><td>${court(p.date)}</td><td><span class="badge ${p.statut==='paye'?'ok':p.statut==='perdu'?'gris':''}">${P_STATUTS[p.statut]}</span></td>
      <td>${pActif(p)&&p.relance?`<span class="${aRelancer(p)?'retard':''}">${aRelancer(p)?'⏰ ':''}${court(p.relance)}</span>`:'—'}${p.nbRelances?`<div class="petit">${p.nbRelances}×</div>`:''}</td>
      <td>${m?`<strong class="vert">${(m/1000).toLocaleString('fr')} k</strong>`:p.statut==='paye'?'Oui':'—'}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="vide">Aucun prospect.</div>')};
  $('#q').oninput=$('#fs').onchange=$('#fo').onchange=maj;maj();
},
'prospect-form'(id){
  const p=prospect(id),v=p||{source:db.reglages.derniereSource||'TikTok',date:auj(),statut:'nouveau',relance:plusJours(1)};
  page(p?'Modifier le prospect':'Nouveau prospect',`<form>
  ${champ('nom','Nom (ou pseudo TikTok) *',v.nom,'text','required')}
  ${champ('whatsapp','Numéro WhatsApp',v.whatsapp,'tel','placeholder="66 00 00 00 ou +237..."')}
  ${choix('source','Source (d\'où vient-il ?)',SOURCES.map(s=>[s,s]),v.source)}
  ${champ('date','Date du premier contact',v.date,'date','required')}
  ${choix('statut','Statut',Object.entries(P_STATUTS),v.statut)}
  ${champ('relance','Prochaine relance (date)',v.relance,'date')}
  ${zone('notes','Notes (ce qu\'il a demandé, ses hésitations…)',v.notes)}
  <button class="btn">${p?'Enregistrer':'Ajouter le prospect'}</button></form>`);
  formulaire(d=>{
    if(!p&&d.whatsapp){const n=numWa(d.whatsapp),dbl=db.prospects.find(x=>x.whatsapp&&numWa(x.whatsapp)===n)||db.apprenants.find(x=>numWa(x.whatsapp)===n);
      if(dbl&&!confirm(`Ce numéro existe déjà (${dbl.nom}). Ajouter quand même ?`))return}
    db.reglages.derniereSource=d.source;
    if(p){Object.assign(p,d);sauver();return remplacer('#prospect/'+p.id)}
    const n={...d,id:uid(),nbRelances:0,historique:[],apprenantId:''};db.prospects.push(n);sauver();toast('Prospect ajouté');remplacer('#prospect/'+n.id);
  });
},
prospect(id){
  const p=prospect(id);if(!p)return remplacer('#prospects');
  const a=apprenant(p.apprenantId),m=payeProspect(p);
  const vars={nom:p.nom,cours:db.cours.find(c=>!c.archive)?.nom||'français',solde:'',echeance:'',seances:'',lien:db.reglages.site?'https://'+db.reglages.site.replace(/^https?:\/\//,''):''};
  page(p.nom,`<div class="carte"><div class="ligne"><span class="badge ${p.statut==='paye'?'ok':''}">${P_STATUTS[p.statut]}</span><span class="petit">${esc(p.source)} · ${dateFr(p.date)}</span></div>
  ${p.whatsapp?`<div class="petit">WhatsApp : ${esc(p.whatsapp)}</div>`:'<div class="petit">Pas de numéro WhatsApp</div>'}
  <div class="petit">Prochaine relance : ${pActif(p)&&p.relance?`<span class="${aRelancer(p)?'retard':''}">${dateFr(p.relance)}</span>`:'—'} · Relances faites : ${p.nbRelances||0}</div>
  <div class="petit">Payé : ${m?`<strong class="vert">${argent(m)}</strong>`:p.statut==='paye'?'Oui':'Non'}</div>
  ${p.notes?`<div class="petit">Notes : ${esc(p.notes)}</div>`:''}</div>
  ${a?`<a class="btn" href="#apprenant/${esc(a.id)}">Voir sa fiche apprenant ›</a>`:`<a class="btn o" href="#apprenant-form/nouveau/${esc(p.id)}">Il a payé : l'inscrire comme apprenant</a>`}
  <h2>Changer le statut</h2><div class="puces">${Object.entries(P_STATUTS).filter(([k])=>k!=='paye'||!a).map(([k,t])=>`<button class="puce${p.statut===k?' on':''}" data-s="${k}">${t}</button>`).join('')}</div>
  ${p.whatsapp&&pActif(p)?`<h2>Relancer sur WhatsApp</h2>
  ${choix('modele','Modèle de message',db.messages.map(x=>[x.id,x.nom]),p.nbRelances?'p3':'p1')}
  <textarea id="msg" dir="auto" style="min-height:120px;margin-top:8px" aria-label="Message"></textarea>
  ${choix('delai','Prochaine relance dans',[[1,'1 jour'],[2,'2 jours'],[3,'3 jours'],[7,'1 semaine'],[0,'Plus de relance prévue']],2)}
  <button class="btn o" id="relancer">Envoyer et noter la relance</button>
  <button class="btn c" id="noter">Noter une relance faite sans l'application</button>`:''}
  ${p.historique?.length?`<h2>Historique des relances</h2>${p.historique.slice().reverse().map(h=>`<div class="carte petit">${dateFr(h.date)} · ${esc(h.modele||'relance')}</div>`).join('')}`:''}
  ${p.whatsapp?`<a class="btn c" href="${esc(lienWa(p.whatsapp))}" target="_blank" rel="noopener">Ouvrir sa discussion WhatsApp</a>`:''}
  <a class="btn c" href="#prospect-form/${esc(p.id)}">Modifier la fiche</a>
  <button class="btn r" id="suppr">Supprimer le prospect</button>`);
  document.querySelectorAll('.puce').forEach(b=>b.onclick=()=>{p.statut=b.dataset.s;sauver();afficher()});
  const remplir=()=>{const t=db.messages.find(x=>x.id===$('#modele').value)?.texte||'';$('#msg').value=t.replace(/\{(\w+)\}/g,(x,k)=>vars[k]??x)};
  const noter=()=>{const d=+$('#delai').value;p.nbRelances=(p.nbRelances||0)+1;p.historique=p.historique||[];p.historique.push({date:auj(),modele:db.messages.find(x=>x.id===$('#modele').value)?.nom});
    p.relance=d?plusJours(d):'';if(p.statut==='nouveau')p.statut='discussion';sauver()};
  if($('#modele')){$('#modele').onchange=remplir;remplir();
    clic('#relancer',()=>{window.open(lienWa(p.whatsapp,$('#msg').value),'_blank','noopener');noter();afficher();toast('Relance notée')});
    clic('#noter',()=>{noter();afficher();toast('Relance notée')});}
  clic('#suppr',()=>{if(confirm('Supprimer le prospect '+p.nom+' ? (sa fiche apprenant éventuelle est conservée)')){db.prospects=db.prospects.filter(x=>x!==p);sauver();remplacer('#prospects')}});
},
'apprenant-form'(id,pid){
  const pr=prospect(pid);
  const a=apprenant(id),v=a||{statut:'inscrit',inscription:auj(),...(pr?{nom:pr.nom,whatsapp:pr.whatsapp,notes:pr.notes,coursId:db.cours.find(c=>!c.archive)?.id,total:db.cours.find(c=>!c.archive)?.prix}:{})};
  const actifs=db.cours.filter(c=>!c.archive||c.id===v.coursId);
  page(a?'Modifier':'Nouvel apprenant',`<form>
  ${champ('nom','Nom complet (en français) *',v.nom,'text','required')}
  ${champ('whatsapp','Numéro WhatsApp *',v.whatsapp,'tel','required placeholder="66 00 00 00 ou +237..."')}
  ${champ('email','Adresse email (facultatif)',v.email,'email')}
  ${champ('ville','Ville',v.ville)}
  ${choix('statut','Statut',Object.entries(STATUTS).filter(([k])=>k!=='contact'||v.statut==='contact'),v.statut)}
  ${a?'':'<div class="petit">Personne seulement intéressée, pas encore inscrite ? <a href="#prospect-form">Ajoutez-la plutôt dans Prospects ›</a></div>'}
  ${choix('coursId','Format de cours',[['','— à choisir —'],...actifs.map(c=>[c.id,`${c.nom} (${argent(c.prix)})`])],v.coursId)}
  ${champ('total',`Prix convenu pour cet apprenant (${esc(dev())})`,v.total??'','number','min="0" inputmode="numeric"')}
  ${choix('groupeId','Groupe',[['','— aucun —'],...db.groupes.map(g=>[g.id,g.nom])],v.groupeId)}
  ${champ('inscription',"Date d'inscription (ou du premier contact)",v.inscription,'date','required')}
  ${a?'':champ('versement',`Montant payé maintenant (${esc(dev())})`,'','number','min="0" inputmode="numeric"')+choix('mode','Mode de paiement',PAIEMENTS.map(p=>[p,p]))}
  ${zone('notes','Notes',v.notes)}
  <button class="btn">${a?'Enregistrer':"Enregistrer l'apprenant"}</button></form>`);
  $('#coursId').onchange=e=>{const c=cours(e.target.value);$('#total').value=c?c.prix:''};
  formulaire(d=>{
    if(d.statut!=='contact'&&!d.coursId)return toast('Choisissez un format de cours');
    const versement=+d.versement||0,total=d.total===''?(cours(d.coursId)?.prix||0):+d.total;
    if(d.statut==='contact'&&versement)return toast('Pour un paiement, mettez le statut « Inscrit »');
    if(versement>total||(a&&d.statut!=='abandon'&&total<paye(a)))return toast('Le montant payé dépasse le prix convenu');
    const mode=d.mode;delete d.versement;delete d.mode;
    if(a){if(a.statut==='contact'&&d.statut!=='contact'&&d.inscription===a.inscription)d.inscription=auj();Object.assign(a,d,{total});sauver();return remplacer('#apprenant/'+a.id)}
    const n={...d,id:uid(),total,paiements:[],recus:[],lecons:0,presences:[]};
    db.apprenants.push(n);
    if(pr){pr.apprenantId=n.id;if(n.statut!=='contact')pr.statut=versement>0?'paye':'attente'}
    if(n.statut!=='contact'){const r=creerRecu(n,versement,mode,n.inscription);sauver();return remplacer('#recu/'+n.id+'/'+r.numero)}
    sauver();remplacer('#apprenant/'+n.id);
  });
},
apprenant(id){
  const a=apprenant(id);if(!a)return remplacer('#apprenants');
  const c=cours(a.coursId),g=groupe(a.groupeId),k=suiviA(a);
  page(a.nom,`<div class="carte"><div class="ligne"><span class="badge">${STATUTS[a.statut]}</span><span class="petit">depuis le ${dateFr(a.inscription)}</span></div>
  <div class="petit">WhatsApp : ${esc(a.whatsapp)}</div>${a.email?`<div class="petit">Email : ${esc(a.email)}</div>`:''}${a.ville?`<div class="petit">Ville : ${esc(a.ville)}</div>`:''}
  <div class="petit">Cours : ${esc(c?.nom||'non choisi')}</div>${g?`<div class="petit">Groupe : ${esc(g.nom)} · ${esc(seances(g))}</div>`:''}${a.notes?`<div class="petit">Notes : ${esc(a.notes)}</div>`:''}</div>
  <div class="duo"><a class="btn" href="${esc(lienWa(a.whatsapp))}" target="_blank" rel="noopener">WhatsApp</a><a class="btn c" href="#relances/${esc(a.id)}">Message prêt</a></div>
  <a class="btn c" href="#apprenant-form/${esc(a.id)}">Modifier la fiche</a>
  ${a.statut==='contact'?'':`<h2>Paiements</h2><div class="carte"><div class="ligne"><span>Payé : <strong>${argent(paye(a))}</strong> / ${argent(a.total)}</span>${solde(a)?`<span class="badge du">Reste ${argent(solde(a))}</span>`:''}</div>${rienPaye(a)?`<div class="petit"><strong class="retard">${texteRien(a)}</strong></div>`:''}${echeance(a)?`<div class="petit">Solde à payer avant le <strong class="${soldeEnRetard(a)?'retard':''}">${dateFr(echeance(a))}</strong>${soldeEnRetard(a)?' · en retard':''}</div>`:''}</div>
  ${solde(a)?`<form class="carte">${champ('montant',`Nouveau versement (${esc(dev())})`,'','number',`required min="1" max="${solde(a)}" inputmode="numeric"`)}${choix('mode','Mode',PAIEMENTS.map(p=>[p,p]))}${champ('date','Date',auj(),'date','required')}<button class="btn o">Encaisser et créer le reçu</button></form>`:''}
  <h2>Reçus</h2>${a.recus.slice().reverse().map(r=>`<a class="carte ligne" href="#recu/${esc(a.id)}/${esc(r.numero)}"><span><strong>${esc(r.numero)}</strong><div class="petit">${dateFr(r.date)}</div></span><span>${argent(r.montant)} ›</span></a>`).join('')||'<div class="petit">Aucun reçu.</div><button class="btn c" id="confirm">Créer une confirmation d\'inscription</button>'}
  ${a.paiements.length?'<button class="btn r" id="annuler">Annuler le dernier versement</button>':''}
  <h2>Participation aux séances</h2><div class="carte"><div class="ligne"><span>Présent à <strong>${k.p} / ${k.l.length}</strong> séance(s)</span>${k.t===null?'':`<span class="badge ${classeTaux(k.t)}">${k.t} %</span>`}</div>
  ${c?.lecons?`<div class="petit">Avancement de son groupe : ${seancesCours(c.id).filter(s=>(s.groupeId||'')===(a.groupeId||'')).length} / ${+c.lecons} séances données</div>`:''}
  ${k.l.length?`<div class="historique">${k.l.slice().reverse().map(s=>`<div class="petit">${s.presences[a.id]==='p'?'<span class="vert">✔ Présent</span>':'<span class="retard">✘ Absent</span>'} · ${dateFr(s.date)} · Séance ${s.numero}${s.theme?' · '+esc(s.theme):''}</div>`).join('')}</div>`:'<div class="petit">Aucune séance notée pour le moment.</div>'}
  ${c?`<a class="btn c" href="#suivi/${esc(c.id)}">Suivi du cours et noter une séance ›</a>`:''}</div>`}
  <button class="btn r" id="suppr">Supprimer l'apprenant</button>`);
  if($('#vue form'))formulaire(d=>{const m=+d.montant;if(!(m>0)||m>solde(a))return toast('Montant invalide');if(a.statut==='contact')return;const r=creerRecu(a,m,d.mode,d.date);sauver();aller('#recu/'+a.id+'/'+r.numero)});
  clic('#confirm',()=>{const r=creerRecu(a,0,'',auj());sauver();aller('#recu/'+a.id+'/'+r.numero)});
  clic('#annuler',()=>{const p=a.paiements.at(-1);if(confirm(`Annuler le versement de ${argent(p.montant)} (reçu ${p.recu}) ?`)){a.paiements.pop();a.recus=a.recus.filter(r=>r.numero!==p.recu);sauver();afficher()}});
  clic('#suppr',()=>{if(confirm('Supprimer définitivement '+a.nom+', ses paiements, ses reçus et ses présences ?')){db.apprenants=db.apprenants.filter(x=>x!==a);db.seances.forEach(s=>{if(s.presences)delete s.presences[a.id]});sauver();remplacer('#apprenants')}});
},
async recu(id,num){
  const a=apprenant(id),r=a?.recus.find(x=>x.numero===num);if(!r)return remplacer('#apprenants');
  page('Reçu '+r.numero,'<div class="vide">Préparation du reçu…</div>');
  const ici=location.hash;
  const cv=await dessinerRecu(r,db.reglages);
  const blob=await new Promise(ok=>cv.toBlob(ok,'image/png'));
  if(location.hash!==ici)return;
  const nom=`Recu-${r.numero}.png`,fichier=new File([blob],nom,{type:'image/png'}),url=URL.createObjectURL(blob);
  const texte=`Bonjour ${r.nom}, voici votre reçu ${r.numero} - Albidaya. Merci !`;
  page('Reçu '+r.numero,`${db.reglages.signature?'':'<a class="carte du" href="#reglages"><strong>Signature absente : ajoutez-la dans les réglages ›</strong></a>'}
  <img class="recu" alt="Reçu ${esc(r.numero)}" src="${url}">
  <button class="btn o" id="partager">Envoyer l'image (choisir WhatsApp)</button>
  <a class="btn c" href="${url}" download="${esc(nom)}">Télécharger l'image</a>
  <a class="btn c" href="${esc(lienWa(r.whatsapp,texte))}" target="_blank" rel="noopener">Ouvrir sa discussion WhatsApp</a>
  <a class="btn c" href="#apprenant/${esc(a.id)}">Voir la fiche</a>`);
  clic('#partager',async()=>{
    if(navigator.canShare?.({files:[fichier]})){try{await navigator.share({files:[fichier],text:texte})}catch(e){if(e.name!=='AbortError')toast('Partage impossible : téléchargez l’image')}}
    else toast("Partage non disponible : téléchargez l'image puis joignez-la");
  });
},
cours(){
  page('Cours',`<a class="btn o" href="#cours-form">+ Nouveau cours</a><div class="petit">Touchez un cours pour noter les séances données et suivre la participation.</div>`+(db.cours.map(c=>`<a class="carte" href="#suivi/${esc(c.id)}"><div class="ligne"><strong>${esc(c.nom)}</strong><span class="badge">${argent(c.prix)}</span></div><div class="petit">${esc(texteModalite(c))} · ${db.apprenants.filter(a=>a.coursId===c.id).length} apprenant(s) · ${seancesCours(c.id).length} séance(s) donnée(s)${c.archive?' · archivé':''}</div></a>`).join('')||'<div class="vide">Aucun cours pour le moment.</div>'));
},
suivi(id){
  const c=cours(id);if(!c)return remplacer('#cours');
  const S=seancesCours(c.id),N=+c.lecons||0;
  const gids=[...new Set(S.map(s=>s.groupeId||''))];
  const A=db.apprenants.filter(a=>a.coursId===c.id&&a.statut!=='contact').map(a=>({a,k:suiviA(a)})).sort((x,y)=>(x.k.t??101)-(y.k.t??101)||x.a.nom.localeCompare(y.a.nom));
  page(c.nom,`<div class="carte"><div class="ligne"><strong>${S.length} séance(s) donnée(s)</strong><span class="badge">${N?N+' séances prévues':'Programme non défini'}</span></div><div class="petit">${argent(c.prix)} · ${esc(texteModalite(c))}</div>
  ${N?'':'<div class="petit"><a href="#cours-form/'+esc(c.id)+'">Indiquez le nombre de séances prévues pour voir l\'avancement ›</a></div>'}</div>
  <a class="btn o" href="#seance-form/${esc(c.id)}">+ Noter une séance donnée</a>
  ${gids.length?`<h2>Avancement du programme</h2>${gids.map(gid=>{const n=S.filter(s=>(s.groupeId||'')===gid).length,g=groupe(gid);
    return`<div class="carte"><div class="ligne"><strong>${esc(g?.nom||(gid?'Groupe supprimé':'Tous les apprenants'))}</strong><span>${n}${N?' / '+N:''} séance(s)</span></div>${N?`<div class="barre"><i style="width:${Math.min(100,n*100/N)}%"></i></div>`:''}</div>`}).join('')}`:''}
  <h2>Participation des apprenants</h2>
  ${A.length?`<div class="tableau"><table><thead><tr><th>Apprenant</th><th>Groupe</th><th>Présent</th><th>Taux</th></tr></thead><tbody>${A.map(({a,k})=>`<tr><td><a href="#apprenant/${esc(a.id)}"><strong>${esc(a.nom)}</strong></a></td><td>${esc(groupe(a.groupeId)?.nom||'—')}</td><td>${k.p} / ${k.l.length}</td><td>${k.t===null?'—':`<span class="badge ${classeTaux(k.t)}">${k.t} %</span>`}</td></tr>`).join('')}</tbody></table></div><div class="petit">Les apprenants les moins présents apparaissent en premier.</div>`:'<div class="petit">Aucun apprenant inscrit à ce cours.</div>'}
  <h2>Séances données</h2>${S.slice().reverse().map(s=>{const v=Object.values(s.presences||{}),p=v.filter(x=>x==='p').length;
    return`<a class="carte" href="#seance-form/${esc(c.id)}/${esc(s.id)}"><div class="ligne"><strong>Séance ${s.numero}${N?' / '+N:''} · ${dateFr(s.date)}</strong><span class="badge">${p} / ${v.length} présent(s)</span></div><div class="petit">${esc(groupe(s.groupeId)?.nom||(s.groupeId?'Groupe supprimé':'Tous les apprenants'))}${s.theme?' · '+esc(s.theme):''}</div></a>`}).join('')||'<div class="petit">Aucune séance enregistrée pour ce cours.</div>'}
  <a class="btn c" href="#cours-form/${esc(c.id)}">Modifier le cours</a>`);
},
'seance-form'(cid,sid,gp){
  const c=cours(cid);if(!c)return remplacer('#cours');
  const s=db.seances.find(x=>x.id===sid&&x.coursId===c.id);
  const v=s||{date:auj(),groupeId:groupe(gp)?gp:'',theme:'',notes:'',presences:{}};
  const gs=db.groupes.filter(g=>g.id===v.groupeId||db.apprenants.some(a=>a.coursId===c.id&&a.groupeId===g.id));
  const N=+c.lecons||0,suivant=g=>seancesCours(c.id).filter(x=>(x.groupeId||'')===g).length+1;
  page(s?'Modifier la séance':'Noter une séance',`<div class="carte"><strong>${esc(c.nom)}</strong>${N?`<div class="petit">${N} séances prévues dans le programme</div>`:''}</div><form>
  ${champ('date','Date de la séance',v.date,'date','required')}
  ${choix('groupeId','Groupe',[['','Tous les apprenants du cours'],...gs.map(g=>[g.id,g.nom])],v.groupeId)}
  ${champ('numero','Numéro de la séance'+(N?' (sur '+N+')':''),v.numero||suivant(v.groupeId),'number',`required min="1"${N?' max="'+N+'"':''} inputmode="numeric"`)}
  ${champ('theme','Thème ou leçon vue (facultatif)',v.theme,'text','placeholder="Leçon 3 : se présenter"')}
  <h2>Qui était présent ?</h2><div class="petit">Cochez les présents. Les apprenants non cochés seront notés absents.</div>
  <div class="duo"><button type="button" class="btn c" id="tous">Tous présents</button><button type="button" class="btn c" id="aucun">Tout décocher</button></div>
  <div class="carte" id="coches"></div><div class="petit" id="compte"></div>
  ${zone('notes','Notes sur la séance (facultatif)',v.notes)}
  <button class="btn">${s?'Enregistrer les modifications':'Enregistrer la séance'}</button></form>
  ${s?'<button class="btn r" id="suppr">Supprimer cette séance</button>':''}`);
  let ids=[];
  const compter=()=>{const n=document.querySelectorAll('#coches input:checked').length;$('#compte').textContent=ids.length?`${n} présent(s) · ${ids.length-n} absent(s)`:''};
  const coches=()=>{const g=$('#groupeId').value,avant={};document.querySelectorAll('#coches input').forEach(i=>avant[i.dataset.id]=i.checked);
    const l=db.apprenants.filter(a=>Object.hasOwn(v.presences,a.id)||(a.coursId===c.id&&['inscrit','encours','termine'].includes(a.statut)&&(!g||a.groupeId===g))).sort((x,y)=>x.nom.localeCompare(y.nom));
    ids=l.map(a=>a.id);
    $('#coches').innerHTML=l.map(a=>`<label class="case"><input type="checkbox" data-id="${esc(a.id)}"${(a.id in avant?avant[a.id]:s?v.presences[a.id]==='p':true)?' checked':''}> ${esc(a.nom)}</label>`).join('')||'<div class="petit">Aucun apprenant inscrit à ce cours'+(g?' dans ce groupe':'')+'.</div>';
    document.querySelectorAll('#coches input').forEach(i=>i.onchange=compter);compter()};
  $('#groupeId').onchange=()=>{if(!s)$('#numero').value=suivant($('#groupeId').value);coches()};coches();
  clic('#tous',()=>{document.querySelectorAll('#coches input').forEach(i=>i.checked=true);compter()});
  clic('#aucun',()=>{document.querySelectorAll('#coches input').forEach(i=>i.checked=false);compter()});
  formulaire(d=>{
    const pr={};document.querySelectorAll('#coches input').forEach(i=>pr[i.dataset.id]=i.checked?'p':'a');
    if(!s&&db.seances.some(x=>x.coursId===c.id&&(x.groupeId||'')===d.groupeId&&x.date===d.date)&&!confirm('Une séance est déjà notée à cette date pour ce groupe. En ajouter une autre ?'))return;
    const o={date:d.date,groupeId:d.groupeId,numero:+d.numero||1,theme:d.theme.trim(),notes:d.notes.trim(),presences:pr};
    if(s)Object.assign(s,o);else db.seances.push({...o,id:uid(),coursId:c.id});
    db.apprenants.forEach(a=>{if(pr[a.id]==='p'&&a.statut==='inscrit')a.statut='encours'});
    sauver();toast('Séance et présences enregistrées');remplacer('#suivi/'+c.id)});
  clic('#suppr',()=>{if(confirm(`Supprimer la séance ${s.numero} du ${dateFr(s.date)} et ses présences ?`)){db.seances=db.seances.filter(x=>x!==s);sauver();remplacer('#suivi/'+c.id)}});
},
'cours-form'(id){
  const c=cours(id),v=c||{modalite:'unique',lecons:10};
  page(c?'Modifier le cours':'Nouveau cours',`<form>
  ${champ('nom','Nom du cours *',v.nom,'text','required placeholder="Français débutants (0 → A1)"')}
  ${champ('prix',`Prix (${esc(dev())}) *`,v.prix??'','number','required min="0" inputmode="numeric"')}
  ${choix('modalite','Paiement',Object.entries(MODALITES),v.modalite)}
  ${champ('tranches','Nombre de tranches ou de mois (si concerné)',v.tranches||'','number','min="2" inputmode="numeric"')}
  ${champ('precision','Précision sur le paiement (facultatif)',v.precision,'text','placeholder="La moitié à l\'inscription"')}
  ${champ('lecons','Nombre de séances prévues dans le programme',v.lecons||'','number','min="0" inputmode="numeric" placeholder="ex. 16 (2 séances par semaine pendant 8 semaines)"')}
  ${zone('description','Description (facultatif)',v.description)}
  ${c?`<label class="case"><input type="checkbox" name="archive"${c.archive?' checked':''}> Archivé (plus proposé aux nouveaux)</label>`:''}
  <button class="btn">Enregistrer le cours</button></form>
  ${c?'<div class="petit">Un changement de prix vaut pour les prochaines inscriptions. Les apprenants déjà inscrits gardent leur prix.</div><button class="btn r" id="suppr">Supprimer</button>':''}`);
  formulaire(d=>{d.prix=+d.prix;d.archive=!!d.archive;let x=c;if(c)Object.assign(c,d);else{x={...d,id:uid()};db.cours.push(x)}sauver();remplacer('#suivi/'+x.id)});
  clic('#suppr',()=>{if(db.apprenants.some(a=>a.coursId===c.id))return toast('Des apprenants suivent ce cours : archivez-le');if(db.seances.some(s=>s.coursId===c.id))return toast('Des séances sont enregistrées pour ce cours : archivez-le');if(confirm('Supprimer ce cours ?')){db.cours=db.cours.filter(x=>x!==c);sauver();remplacer('#cours')}});
},
groupes(){
  page('Groupes et séances',`<a class="btn o" href="#groupe-form">+ Nouveau groupe</a>`+(db.groupes.map(g=>`<a class="carte" href="#groupe/${esc(g.id)}"><div class="ligne"><strong>${esc(g.nom)}</strong><span class="badge">${db.apprenants.filter(a=>a.groupeId===g.id).length} membre(s)</span></div><div class="petit">${esc(seances(g)||'Aucun horaire')}</div></a>`).join('')||'<div class="vide">Aucun groupe.</div>'));
},
'groupe-form'(id){
  const g=groupe(id),v=g||{seances:[]};
  const bloc=(i)=>{const s=v.seances[i]||{jour:'',debut:'',fin:''};return`<div class="carte">${choix('jour'+i,'Séance '+(i+1),[['','— aucune —'],...JOURS.map((j,k)=>[k,j])],s.jour)}<div class="duo"><div>${champ('debut'+i,'Début',s.debut,'time')}</div><div>${champ('fin'+i,'Fin',s.fin,'time')}</div></div></div>`};
  const nb=Math.max(3,v.seances.length);
  page(g?'Modifier le groupe':'Nouveau groupe',`<form>${champ('nom','Nom du groupe *',v.nom,'text','required placeholder="Groupe A - soir"')}${champ('lien','Lien Google Meet ou WhatsApp (facultatif)',v.lien,'url')}${Array.from({length:nb},(_,i)=>bloc(i)).join('')}<button class="btn">Enregistrer le groupe</button></form>`);
  formulaire(d=>{const l=[];for(let i=0;i<nb;i++)if(d['jour'+i]!==''){if(!d['debut'+i])return toast('Indiquez l’heure de début');l.push({jour:+d['jour'+i],debut:d['debut'+i],fin:d['fin'+i]})}
    const o={nom:d.nom,lien:d.lien,seances:l};let x=g;if(g)Object.assign(g,o);else{x={...o,id:uid()};db.groupes.push(x)}sauver();remplacer('#groupe/'+x.id)});
},
groupe(id){
  const g=groupe(id);if(!g)return remplacer('#groupes');
  const m=db.apprenants.filter(a=>a.groupeId===g.id),autres=db.apprenants.filter(a=>a.groupeId!==g.id&&a.statut!=='abandon');
  page(g.nom,`<div class="carte"><strong>${esc(seances(g)||'Aucun horaire')}</strong>${g.lien?`<div class="petit">${esc(g.lien)}</div>`:''}</div>
  <a class="btn c" href="#groupe-form/${esc(g.id)}">Modifier le groupe et les horaires</a>
  <h2>Ajouter un membre</h2><select id="ajout" aria-label="Ajouter un membre">${options([['','— choisir un apprenant —'],...autres.map(a=>[a.id,a.nom])])}</select>
  <h2>Séances et présences</h2>${(l=>l.length?l.map(c=>`<a class="btn" href="#seance-form/${esc(c.id)}//${esc(g.id)}">Noter une séance · ${esc(c.nom)}</a>`).join('')+`<div class="petit">${db.seances.filter(s=>s.groupeId===g.id).length} séance(s) déjà notée(s) pour ce groupe.</div>`:'<div class="petit">Ajoutez des membres inscrits à un cours pour noter les séances.</div>')(db.cours.filter(c=>m.some(a=>a.coursId===c.id)))}
  <h2>Membres et rappels</h2>${m.map(a=>`<div class="carte"><div class="ligne"><a href="#apprenant/${esc(a.id)}">${esc(a.nom)}</a><a class="badge" href="#relances/${esc(a.id)}">Message</a></div></div>`).join('')}
  <button class="btn r" id="suppr">Supprimer le groupe</button>`);
  $('#ajout').onchange=e=>{const a=apprenant(e.target.value);if(a){a.groupeId=g.id;sauver();afficher()}};
  clic('#suppr',()=>{if(confirm('Supprimer ce groupe ? Les apprenants sont conservés.')){db.apprenants.forEach(a=>{if(a.groupeId===g.id)a.groupeId=''});db.groupes=db.groupes.filter(x=>x!==g);sauver();remplacer('#groupes')}});
},
relances(id){
  page('Relances',`${choix('qui','Apprenant',[['','— choisir —'],...db.apprenants.map(a=>[a.id,`${a.nom} (${STATUTS[a.statut]}${solde(a)?', solde':''})`])],id||'')}
  ${choix('modele','Modèle',db.messages.map(m=>[m.id,m.nom]))}
  <label for="msg">Message (modifiable avant envoi)</label><textarea id="msg" dir="auto" style="min-height:150px"></textarea>
  <button class="btn o" id="envoyer">Ouvrir dans WhatsApp</button><button class="btn c" id="garder">Enregistrer ce texte comme modèle</button>
  <div class="petit">Mots remplacés automatiquement : {nom} {cours} {solde} {echeance} {seances} {lien}</div>`);
  const remplir=()=>{const a=apprenant($('#qui').value),t=db.messages.find(m=>m.id===$('#modele').value).texte;
    if(!a){$('#msg').value=t;return}const g=groupe(a.groupeId);
    const v={nom:a.nom,cours:cours(a.coursId)?.nom||'français',solde:argent(solde(a)),echeance:dateFr(echeance(a))||'la date convenue',seances:seances(g),lien:g?.lien||''};
    $('#msg').value=t.replace(/\{(\w+)\}/g,(x,k)=>v[k]??x)};
  $('#qui').onchange=$('#modele').onchange=remplir;remplir();
  clic('#envoyer',()=>{const a=apprenant($('#qui').value);if(!a)return toast('Choisissez un apprenant');window.open(lienWa(a.whatsapp,$('#msg').value),'_blank','noopener')});
  clic('#garder',()=>{if($('#qui').value)return toast('Remettez « Apprenant » sur « choisir » pour modifier un modèle');db.messages.find(m=>m.id===$('#modele').value).texte=$('#msg').value;sauver();toast('Modèle enregistré')});
},
reglages(){
  const r=db.reglages;
  page('Réglages',`<h2>Ma signature</h2>${r.signature?`<img class="sig" alt="Signature" src="${esc(r.signature)}">`:'<div class="petit">Aucune signature importée.</div>'}
  <label for="fsig">Choisir l'image PNG de la signature</label><input type="file" id="fsig" accept="image/png,image/*">
  <h2>Informations sur le reçu</h2><form>
  ${champ('signataire','Nom sous la signature',r.signataire)}${champ('titre','Titre',r.titre)}${champ('telephone','Votre numéro WhatsApp',r.telephone,'tel')}${champ('email','Email',r.email,'email')}${champ('site','Site',r.site)}${champ('ville','Ville',r.ville)}
  ${champ('cachetHaut','Cachet : texte du haut',r.cachetHaut)}${champ('cachetBas','Cachet : texte du bas',r.cachetBas)}${champ('condition','Condition imprimée en bas (facultatif)',r.condition,'text','placeholder="Frais non remboursables"')}
  ${champ('indicatif','Indicatif pays par défaut',r.indicatif,'tel')}
  ${champ('devise','Devise affichée (montants, tableau de bord, nouveaux reçus)',r.devise||'FCFA','text','list="devises" required maxlength="8"')}<datalist id="devises">${['FCFA','XAF','XOF','€','$','SAR','AED','MAD','DZD','TND','EGP','SDG','NGN'].map(x=>`<option value="${x}">`).join('')}</datalist>
  ${champ('objectif',"Objectif d'acheteurs (affiché sur l'accueil)",r.objectif,'number','min="1" inputmode="numeric"')}<button class="btn">Enregistrer</button></form>
  <div class="petit">Les reçus déjà créés gardent leurs montants ; ils reprennent la signature et le cachet actuels.</div>
  <h2>Sauvegarde</h2><div class="petit">Dernière sauvegarde : ${db.derniereSauvegarde?dateFr(db.derniereSauvegarde):'jamais'}. Le fichier contient vos apprenants et votre signature : gardez-le en lieu privé.</div>
  <button class="btn o" id="export">Sauvegarder mes données</button><button class="btn c" id="csv">Exporter la liste (tableur)</button><button class="btn c" id="csvp">Exporter les prospects (tableur)</button>
  <label for="fimp">Restaurer une sauvegarde (.json)</label><input type="file" id="fimp" accept=".json,application/json">`);
  formulaire(d=>{d.devise=d.devise.trim()||'FCFA';Object.assign(r,d);sauver();toast('Réglages enregistrés')});
  $('#fsig').onchange=async e=>{const f=e.target.files[0];if(!f)return;const u=URL.createObjectURL(f),i=await chargerImage(u);URL.revokeObjectURL(u);if(!i)return toast('Image illisible');
    const k=Math.min(1,700/i.width),cv=document.createElement('canvas');cv.width=i.width*k;cv.height=i.height*k;cv.getContext('2d').drawImage(i,0,0,cv.width,cv.height);r.signature=cv.toDataURL('image/png');if(sauver()){afficher();toast('Signature enregistrée')}};
  clic('#export',()=>{db.derniereSauvegarde=auj();sauver();telecharger(`albidaya-sauvegarde-${auj()}.json`,JSON.stringify(db),'application/json');afficher()});
  const q=v=>{let s=String(v??'');if(/^[=+\-@]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};
  clic('#csv',()=>{
    const l=[['Nom','WhatsApp','Email','Ville','Statut','Cours','Groupe','Date','Prix ('+dev()+')','Payé','Reste','Date limite du solde','Séances présent','Séances notées','Taux de présence'],...db.apprenants.map(a=>{const k=suiviA(a);return[a.nom,a.whatsapp,a.email,a.ville,STATUTS[a.statut],cours(a.coursId)?.nom,groupe(a.groupeId)?.nom,dateFr(a.inscription),a.total,paye(a),solde(a),dateFr(echeance(a)),k.p,k.l.length,k.t===null?'':k.t+' %']})];
    telecharger(`albidaya-apprenants-${auj()}.csv`,'﻿'+l.map(x=>x.map(q).join(';')).join('\r\n'),'text/csv')});
  clic('#csvp',()=>{
    const l=[['Nom','WhatsApp','Source','Date','Statut','Prochaine relance','Relances faites','Payé ('+dev()+')','Notes'],...db.prospects.map(p=>[p.nom,p.whatsapp,p.source,dateFr(p.date),P_STATUTS[p.statut],dateFr(p.relance),p.nbRelances||0,payeProspect(p),p.notes])];
    telecharger(`albidaya-prospects-${auj()}.csv`,'﻿'+l.map(x=>x.map(q).join(';')).join('\r\n'),'text/csv')});
  $('#fimp').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const x=JSON.parse(await f.text());
    if(!Array.isArray(x.apprenants)||!Array.isArray(x.cours)||!Array.isArray(x.groupes)||!x.apprenants.every(a=>STATUTS[a.statut]&&Array.isArray(a.paiements)&&Array.isArray(a.recus)&&Array.isArray(a.presences)))throw 0;
    if(!confirm(`Remplacer les données actuelles par cette sauvegarde (${x.apprenants.length} apprenants) ?`))return;db=normaliser(x);if(sauver()){afficher();toast('Sauvegarde restaurée')}}catch(err){toast('Fichier de sauvegarde invalide')}e.target.value=''};
}
};
function objectifHtml(){const o=+db.reglages.objectif||100,n=acheteurs();
  return`<a class="carte" href="#prospects"><div class="ligne"><strong>Objectif : ${n} / ${o} acheteurs</strong><span class="badge">${Math.round(n*100/o)} %</span></div><div class="barre"><i style="width:${Math.min(100,n*100/o)}%"></i></div><div class="petit">Acheteur = apprenant ayant fait au moins un paiement</div></a>`}
function texteModalite(c){if(!c)return'';let t=MODALITES[c.modalite];if(['tranches','mensuel'].includes(c.modalite)&&c.tranches)t+=c.modalite==='mensuel'?` (${c.tranches} mois)`:` (${c.tranches} tranches)`;return t+(c.precision?' - '+c.precision:'')}
function creerRecu(a,montant,mode,date){
  const an=date.slice(0,4);db.compteurs[an]=(db.compteurs[an]||0)+1;
  const numero=`ALB-${an}-${String(db.compteurs[an]).padStart(3,'0')}`;
  if(montant>0)a.paiements.push({montant,mode,date,recu:numero});
  const c=cours(a.coursId),g=groupe(a.groupeId);
  const r={numero,date,montant,mode,nom:a.nom,whatsapp:a.whatsapp,ville:a.ville,cours:c?.nom||'',modalite:texteModalite(c),inscription:a.inscription,total:a.total,cumul:paye(a),devise:dev(),groupe:g?`${g.nom} : ${seances(g)}`:''};
  a.recus.push(r);return r;
}
function telecharger(nom,contenu,type){const u=URL.createObjectURL(new Blob([contenu],{type})),l=document.createElement('a');l.href=u;l.download=nom;l.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
function afficher(){
  const [v,...p]=(location.hash.slice(1)||'accueil').split('/').map(decodeURIComponent);
  (Object.hasOwn(vues,v)?vues[v]:vues.accueil)(...p);
  const base=v.replace(/^(suivi|seance-form)$/,'cours').split('-')[0].replace(/^apprenant$/,'apprenants').replace(/^groupe$/,'groupes').replace(/^recu$/,'apprenants').replace(/^prospect$/,'prospects')||'accueil';
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+base));
  $('#back').style.visibility=v==='accueil'?'hidden':'visible';
  scrollTo(0,0);
}
$('#back').onclick=()=>history.length>1?history.back():aller('#accueil');
addEventListener('hashchange',afficher);
afficher();
navigator.storage?.persist?.();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
