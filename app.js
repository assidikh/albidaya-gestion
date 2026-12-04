'use strict';
const CLE='albidaya_gestion_v1';
const STATUTS={contact:'Intéressé',inscrit:'Inscrit',encours:'En cours',termine:'Terminé',abandon:'Abandonné'};
const JOURS=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
const MODALITES={unique:'Paiement en une fois',tranches:'Paiement en tranches',mensuel:'Paiement mensuel',libre:'Paiement libre'};
const PAIEMENTS=['Espèces','Airtel Money','Moov Money','Virement','Autre'];
const defaut=()=>({cours:[],groupes:[],apprenants:[],compteurs:{},derniereSauvegarde:'',
 reglages:{ville:"N'Djaména, Tchad",telephone:'',email:'',site:'albidaya.barkey.tech',signataire:'Aboubakar Assidikh Youssouf',titre:'Formateur',cachetHaut:'Albidaya · Cours de français',cachetBas:"N'Djaména - Tchad",condition:'',signature:'',indicatif:'235'},
 messages:[
 {id:'m1',nom:'Intéressé sans réponse (français)',texte:"Bonjour {nom}, vous nous avez contactés pour les cours de français Albidaya. Souhaitez-vous vous inscrire ? Je reste disponible pour vos questions."},
 {id:'m2',nom:'Solde à payer (français)',texte:"Bonjour {nom}, petit rappel : il reste {solde} à régler pour la formation « {cours} ». Merci."},
 {id:'m3',nom:'Rappel de séance (français)',texte:"Bonjour {nom}, rappel de votre séance en direct : {seances}. {lien}"},
 {id:'m4',nom:'Intéressé (arabe)',texte:"السلام عليكم {nom}، إنت سألت من دروس الفرنسي في البداية. دايـر تسجل؟ لو عندك سؤال، أنا قاعد."},
 {id:'m5',nom:'Solde à payer (arabe)',texte:"السلام عليكم {nom}، للتذكير: باقي عليك {solde} لدورة « {cours} ». شكرا."},
 {id:'m6',nom:'Rappel de séance (arabe)',texte:"السلام عليكم {nom}، للتذكير بالحصة المباشرة: {seances} {lien}"}]});
let db=defaut();
try{const s=localStorage.getItem(CLE);if(s)db=normaliser(JSON.parse(s))}catch(e){setTimeout(()=>toast('Lecture des données impossible'),500)}
function normaliser(x){const d=defaut();return{...d,...x,reglages:{...d.reglages,...x.reglages}}}
function sauver(){try{localStorage.setItem(CLE,JSON.stringify(db));return true}catch(e){alert('Enregistrement impossible : mémoire pleine ou navigation privée.');return false}}

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>'&#'+m.charCodeAt(0)+';');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const auj=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
function dateFr(s){return s?s.split('-').reverse().join('/'):''}
function argent(n){return Math.round(n||0).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' FCFA'}
const cours=id=>db.cours.find(c=>c.id===id);
const groupe=id=>db.groupes.find(g=>g.id===id);
const apprenant=id=>db.apprenants.find(a=>a.id===id);
const paye=a=>a.paiements.reduce((s,p)=>s+p.montant,0);
const solde=a=>['contact','abandon'].includes(a.statut)?0:Math.max(0,a.total-paye(a));
const seances=g=>g?g.seances.map(s=>`${JOURS[s.jour]} ${s.debut}${s.fin?'-'+s.fin:''}`).join(', '):'';
function numWa(n){let x=String(n).replace(/[^\d+]/g,'');if(x.startsWith('+'))return x.slice(1);if(x.startsWith('00'))return x.slice(2);return x.length<=8?db.reglages.indicatif+x:x}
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

const carteApprenant=a=>`<a class="carte" href="#apprenant/${esc(a.id)}"><div class="ligne"><strong>${esc(a.nom)}</strong><span class="badge">${STATUTS[a.statut]}</span></div><div class="petit">${esc(cours(a.coursId)?.nom||'Cours non choisi')}${a.ville?' · '+esc(a.ville):''}</div>${solde(a)?`<div class="petit"><span class="badge du">Reste ${argent(solde(a))}</span></div>`:''}</a>`;

const vues={
accueil(){
  const A=db.apprenants,mois=auj().slice(0,7),tous=A.flatMap(a=>a.paiements);
  const n=s=>A.filter(a=>a.statut===s).length;
  const dus=A.filter(a=>solde(a)>0);
  const jour=new Date().getDay();
  const duJour=db.groupes.flatMap(g=>g.seances.filter(s=>+s.jour===jour).map(s=>({g,s}))).sort((a,b)=>a.s.debut.localeCompare(b.s.debut));
  const vieux=A.length&&(!db.derniereSauvegarde||(Date.now()-new Date(db.derniereSauvegarde))>7*864e5);
  page('Albidaya Gestion',`
  ${vieux?'<a class="carte du" href="#reglages"><strong>Pensez à sauvegarder vos données</strong><div class="petit">Aucune sauvegarde depuis plus de 7 jours.</div></a>':''}
  ${!db.cours.length?'<a class="carte" href="#cours-form"><strong>Pour commencer : créez votre premier cours ›</strong></a>':''}
  <a class="btn o" href="#apprenant-form">+ Nouvel apprenant</a>
  <div class="stats">
  <div class="stat"><strong>${n('inscrit')+n('encours')}</strong><span>Inscrits et en cours</span></div>
  <div class="stat"><strong>${n('contact')}</strong><span>Intéressés à relancer</span></div>
  <div class="stat"><strong>${argent(tous.reduce((s,p)=>s+p.montant,0))}</strong><span>Total encaissé</span></div>
  <div class="stat"><strong>${argent(tous.filter(p=>p.date.startsWith(mois)).reduce((s,p)=>s+p.montant,0))}</strong><span>Encaissé ce mois</span></div>
  <div class="stat"><strong>${argent(dus.reduce((s,a)=>s+solde(a),0))}</strong><span>Reste à encaisser</span></div>
  <div class="stat"><strong>${n('termine')}</strong><span>Formations terminées</span></div></div>
  <h2>Séances d'aujourd'hui</h2>${duJour.map(({g,s})=>`<a class="carte ligne" href="#groupe/${esc(g.id)}"><strong>${esc(g.nom)}</strong><span class="badge">${esc(s.debut)}</span></a>`).join('')||'<div class="petit">Aucune séance prévue.</div>'}
  <h2>Soldes à payer</h2>${dus.map(carteApprenant).join('')||'<div class="petit">Aucun solde en attente.</div>'}`);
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
'apprenant-form'(id){
  const a=apprenant(id),v=a||{statut:'inscrit',inscription:auj()};
  const actifs=db.cours.filter(c=>!c.archive||c.id===v.coursId);
  page(a?'Modifier':'Nouvel apprenant',`<form>
  ${champ('nom','Nom complet (en français) *',v.nom,'text','required')}
  ${champ('whatsapp','Numéro WhatsApp *',v.whatsapp,'tel','required placeholder="66 00 00 00 ou +237..."')}
  ${champ('email','Adresse email (facultatif)',v.email,'email')}
  ${champ('ville','Ville',v.ville)}
  ${choix('statut','Statut',Object.entries(STATUTS),v.statut)}
  ${choix('coursId','Format de cours',[['','— à choisir —'],...actifs.map(c=>[c.id,`${c.nom} (${argent(c.prix)})`])],v.coursId)}
  ${champ('total','Prix convenu pour cet apprenant (FCFA)',v.total??'','number','min="0" inputmode="numeric"')}
  ${choix('groupeId','Groupe',[['','— aucun —'],...db.groupes.map(g=>[g.id,g.nom])],v.groupeId)}
  ${champ('inscription',"Date d'inscription (ou du premier contact)",v.inscription,'date','required')}
  ${a?'':champ('versement','Montant payé maintenant (FCFA)','','number','min="0" inputmode="numeric"')+choix('mode','Mode de paiement',PAIEMENTS.map(p=>[p,p]))}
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
    if(n.statut!=='contact'){const r=creerRecu(n,versement,mode,n.inscription);sauver();return remplacer('#recu/'+n.id+'/'+r.numero)}
    sauver();remplacer('#apprenant/'+n.id);
  });
},
apprenant(id){
  const a=apprenant(id);if(!a)return remplacer('#apprenants');
  const c=cours(a.coursId),g=groupe(a.groupeId),pres=a.presences.filter(p=>p.present).length;
  page(a.nom,`<div class="carte"><div class="ligne"><span class="badge">${STATUTS[a.statut]}</span><span class="petit">depuis le ${dateFr(a.inscription)}</span></div>
  <div class="petit">WhatsApp : ${esc(a.whatsapp)}</div>${a.email?`<div class="petit">Email : ${esc(a.email)}</div>`:''}${a.ville?`<div class="petit">Ville : ${esc(a.ville)}</div>`:''}
  <div class="petit">Cours : ${esc(c?.nom||'non choisi')}</div>${g?`<div class="petit">Groupe : ${esc(g.nom)} · ${esc(seances(g))}</div>`:''}${a.notes?`<div class="petit">Notes : ${esc(a.notes)}</div>`:''}</div>
  <div class="duo"><a class="btn" href="${esc(lienWa(a.whatsapp))}" target="_blank" rel="noopener">WhatsApp</a><a class="btn c" href="#relances/${esc(a.id)}">Message prêt</a></div>
  <a class="btn c" href="#apprenant-form/${esc(a.id)}">Modifier la fiche</a>
  ${a.statut==='contact'?'':`<h2>Paiements</h2><div class="carte"><div class="ligne"><span>Payé : <strong>${argent(paye(a))}</strong> / ${argent(a.total)}</span>${solde(a)?`<span class="badge du">Reste ${argent(solde(a))}</span>`:''}</div></div>
  ${solde(a)?`<form class="carte">${champ('montant','Nouveau versement (FCFA)','','number',`required min="1" max="${solde(a)}" inputmode="numeric"`)}${choix('mode','Mode',PAIEMENTS.map(p=>[p,p]))}${champ('date','Date',auj(),'date','required')}<button class="btn o">Encaisser et créer le reçu</button></form>`:''}
  <h2>Reçus</h2>${a.recus.slice().reverse().map(r=>`<a class="carte ligne" href="#recu/${esc(a.id)}/${esc(r.numero)}"><span><strong>${esc(r.numero)}</strong><div class="petit">${dateFr(r.date)}</div></span><span>${argent(r.montant)} ›</span></a>`).join('')||'<div class="petit">Aucun reçu.</div><button class="btn c" id="confirm">Créer une confirmation d\'inscription</button>'}
  ${a.paiements.length?'<button class="btn r" id="annuler">Annuler le dernier versement</button>':''}
  <h2>Suivi</h2><div class="carte"><div class="ligne"><span>Leçons terminées : <strong>${+a.lecons}${c?.lecons?' / '+(+c.lecons):''}</strong></span></div><div class="duo"><button class="btn c" id="moins">− 1</button><button class="btn" id="plus">+ 1 leçon</button></div>
  <div class="petit">Présences aux séances : ${pres} / ${a.presences.length}</div></div>`}
  <button class="btn r" id="suppr">Supprimer l'apprenant</button>`);
  if($('#vue form'))formulaire(d=>{const m=+d.montant;if(!(m>0)||m>solde(a))return toast('Montant invalide');if(a.statut==='contact')return;const r=creerRecu(a,m,d.mode,d.date);sauver();aller('#recu/'+a.id+'/'+r.numero)});
  clic('#confirm',()=>{const r=creerRecu(a,0,'',auj());sauver();aller('#recu/'+a.id+'/'+r.numero)});
  clic('#annuler',()=>{const p=a.paiements.at(-1);if(confirm(`Annuler le versement de ${argent(p.montant)} (reçu ${p.recu}) ?`)){a.paiements.pop();a.recus=a.recus.filter(r=>r.numero!==p.recu);sauver();afficher()}});
  clic('#plus',()=>{if(!c?.lecons||a.lecons<+c.lecons){a.lecons++;if(a.statut==='inscrit')a.statut='encours';sauver();afficher()}});
  clic('#moins',()=>{if(a.lecons>0){a.lecons--;sauver();afficher()}});
  clic('#suppr',()=>{if(confirm('Supprimer définitivement '+a.nom+', ses paiements et ses reçus ?')){db.apprenants=db.apprenants.filter(x=>x!==a);sauver();remplacer('#apprenants')}});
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
  page('Cours',`<a class="btn o" href="#cours-form">+ Nouveau cours</a>`+(db.cours.map(c=>`<a class="carte" href="#cours-form/${esc(c.id)}"><div class="ligne"><strong>${esc(c.nom)}</strong><span class="badge">${argent(c.prix)}</span></div><div class="petit">${esc(texteModalite(c))} · ${db.apprenants.filter(a=>a.coursId===c.id).length} apprenant(s)${c.archive?' · archivé':''}</div></a>`).join('')||'<div class="vide">Aucun cours pour le moment.</div>'));
},
'cours-form'(id){
  const c=cours(id),v=c||{modalite:'unique',lecons:10};
  page(c?'Modifier le cours':'Nouveau cours',`<form>
  ${champ('nom','Nom du cours *',v.nom,'text','required placeholder="Français débutants (0 → A1)"')}
  ${champ('prix','Prix (FCFA) *',v.prix??'','number','required min="0" inputmode="numeric"')}
  ${choix('modalite','Paiement',Object.entries(MODALITES),v.modalite)}
  ${champ('tranches','Nombre de tranches ou de mois (si concerné)',v.tranches||'','number','min="2" inputmode="numeric"')}
  ${champ('precision','Précision sur le paiement (facultatif)',v.precision,'text','placeholder="La moitié à l\'inscription"')}
  ${champ('lecons','Nombre de leçons',v.lecons||'','number','min="0" inputmode="numeric"')}
  ${zone('description','Description (facultatif)',v.description)}
  ${c?`<label class="case"><input type="checkbox" name="archive"${c.archive?' checked':''}> Archivé (plus proposé aux nouveaux)</label>`:''}
  <button class="btn">Enregistrer le cours</button></form>
  ${c?'<div class="petit">Un changement de prix vaut pour les prochaines inscriptions. Les apprenants déjà inscrits gardent leur prix.</div><button class="btn r" id="suppr">Supprimer</button>':''}`);
  formulaire(d=>{d.prix=+d.prix;d.archive=!!d.archive;if(c)Object.assign(c,d);else db.cours.push({...d,id:uid()});sauver();remplacer('#cours')});
  clic('#suppr',()=>{if(db.apprenants.some(a=>a.coursId===c.id))return toast('Des apprenants suivent ce cours : archivez-le');if(confirm('Supprimer ce cours ?')){db.cours=db.cours.filter(x=>x!==c);sauver();remplacer('#cours')}});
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
  <h2>Présences</h2>${m.length?`<form>${champ('date','Date de la séance',auj(),'date','required')}<div class="carte" id="coches"></div><button class="btn">Enregistrer les présences</button></form>`:'<div class="petit">Aucun membre.</div>'}
  <h2>Membres et rappels</h2>${m.map(a=>`<div class="carte"><div class="ligne"><a href="#apprenant/${esc(a.id)}">${esc(a.nom)}</a><a class="badge" href="#relances/${esc(a.id)}">Message</a></div></div>`).join('')}
  <button class="btn r" id="suppr">Supprimer le groupe</button>`);
  $('#ajout').onchange=e=>{const a=apprenant(e.target.value);if(a){a.groupeId=g.id;sauver();afficher()}};
  if(m.length){
    const coches=()=>{const d=$('#date').value;$('#coches').innerHTML=m.map(a=>`<label class="case"><input type="checkbox" name="p_${esc(a.id)}"${a.presences.find(p=>p.date===d&&p.groupeId===g.id)?.present?' checked':''}> ${esc(a.nom)}</label>`).join('')};
    $('#date').onchange=coches;coches();
    formulaire(d=>{m.forEach(a=>{a.presences=a.presences.filter(p=>!(p.date===d.date&&p.groupeId===g.id));a.presences.push({date:d.date,groupeId:g.id,present:!!d['p_'+a.id]})});sauver();toast('Présences enregistrées')});
  }
  clic('#suppr',()=>{if(confirm('Supprimer ce groupe ? Les apprenants sont conservés.')){db.apprenants.forEach(a=>{if(a.groupeId===g.id)a.groupeId=''});db.groupes=db.groupes.filter(x=>x!==g);sauver();remplacer('#groupes')}});
},
relances(id){
  page('Relances',`${choix('qui','Apprenant',[['','— choisir —'],...db.apprenants.map(a=>[a.id,`${a.nom} (${STATUTS[a.statut]}${solde(a)?', solde':''})`])],id||'')}
  ${choix('modele','Modèle',db.messages.map(m=>[m.id,m.nom]))}
  <label for="msg">Message (modifiable avant envoi)</label><textarea id="msg" dir="auto" style="min-height:150px"></textarea>
  <button class="btn o" id="envoyer">Ouvrir dans WhatsApp</button><button class="btn c" id="garder">Enregistrer ce texte comme modèle</button>
  <div class="petit">Mots remplacés automatiquement : {nom} {cours} {solde} {seances} {lien}</div>`);
  const remplir=()=>{const a=apprenant($('#qui').value),t=db.messages.find(m=>m.id===$('#modele').value).texte;
    if(!a){$('#msg').value=t;return}const g=groupe(a.groupeId);
    const v={nom:a.nom,cours:cours(a.coursId)?.nom||'français',solde:argent(solde(a)),seances:seances(g),lien:g?.lien||''};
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
  ${champ('indicatif','Indicatif pays par défaut',r.indicatif,'tel')}<button class="btn">Enregistrer</button></form>
  <div class="petit">Les reçus déjà créés gardent leurs montants ; ils reprennent la signature et le cachet actuels.</div>
  <h2>Sauvegarde</h2><div class="petit">Dernière sauvegarde : ${db.derniereSauvegarde?dateFr(db.derniereSauvegarde):'jamais'}. Le fichier contient vos apprenants et votre signature : gardez-le en lieu privé.</div>
  <button class="btn o" id="export">Sauvegarder mes données</button><button class="btn c" id="csv">Exporter la liste (tableur)</button>
  <label for="fimp">Restaurer une sauvegarde (.json)</label><input type="file" id="fimp" accept=".json,application/json">`);
  formulaire(d=>{Object.assign(r,d);sauver();toast('Réglages enregistrés')});
  $('#fsig').onchange=async e=>{const f=e.target.files[0];if(!f)return;const u=URL.createObjectURL(f),i=await chargerImage(u);URL.revokeObjectURL(u);if(!i)return toast('Image illisible');
    const k=Math.min(1,700/i.width),cv=document.createElement('canvas');cv.width=i.width*k;cv.height=i.height*k;cv.getContext('2d').drawImage(i,0,0,cv.width,cv.height);r.signature=cv.toDataURL('image/png');if(sauver()){afficher();toast('Signature enregistrée')}};
  clic('#export',()=>{db.derniereSauvegarde=auj();sauver();telecharger(`albidaya-sauvegarde-${auj()}.json`,JSON.stringify(db),'application/json');afficher()});
  clic('#csv',()=>{const q=v=>{let s=String(v??'');if(/^[=+\-@]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};
    const l=[['Nom','WhatsApp','Email','Ville','Statut','Cours','Date','Prix','Payé','Reste'],...db.apprenants.map(a=>[a.nom,a.whatsapp,a.email,a.ville,STATUTS[a.statut],cours(a.coursId)?.nom,dateFr(a.inscription),a.total,paye(a),solde(a)])];
    telecharger(`albidaya-apprenants-${auj()}.csv`,'﻿'+l.map(x=>x.map(q).join(';')).join('\r\n'),'text/csv')});
  $('#fimp').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const x=JSON.parse(await f.text());
    if(!Array.isArray(x.apprenants)||!Array.isArray(x.cours)||!Array.isArray(x.groupes)||!x.apprenants.every(a=>STATUTS[a.statut]&&Array.isArray(a.paiements)&&Array.isArray(a.recus)&&Array.isArray(a.presences)))throw 0;
    if(!confirm(`Remplacer les données actuelles par cette sauvegarde (${x.apprenants.length} apprenants) ?`))return;db=normaliser(x);if(sauver()){afficher();toast('Sauvegarde restaurée')}}catch(err){toast('Fichier de sauvegarde invalide')}e.target.value=''};
}
};
function texteModalite(c){if(!c)return'';let t=MODALITES[c.modalite];if(['tranches','mensuel'].includes(c.modalite)&&c.tranches)t+=c.modalite==='mensuel'?` (${c.tranches} mois)`:` (${c.tranches} tranches)`;return t+(c.precision?' - '+c.precision:'')}
function creerRecu(a,montant,mode,date){
  const an=date.slice(0,4);db.compteurs[an]=(db.compteurs[an]||0)+1;
  const numero=`ALB-${an}-${String(db.compteurs[an]).padStart(3,'0')}`;
  if(montant>0)a.paiements.push({montant,mode,date,recu:numero});
  const c=cours(a.coursId),g=groupe(a.groupeId);
  const r={numero,date,montant,mode,nom:a.nom,whatsapp:a.whatsapp,ville:a.ville,cours:c?.nom||'',modalite:texteModalite(c),inscription:a.inscription,total:a.total,cumul:paye(a),groupe:g?`${g.nom} : ${seances(g)}`:''};
  a.recus.push(r);return r;
}
function telecharger(nom,contenu,type){const u=URL.createObjectURL(new Blob([contenu],{type})),l=document.createElement('a');l.href=u;l.download=nom;l.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
function afficher(){
  const [v,x,y]=(location.hash.slice(1)||'accueil').split('/');
  (Object.hasOwn(vues,v)?vues[v]:vues.accueil)(x,y);
  const base=v.split('-')[0].replace(/^apprenant$/,'apprenants').replace(/^groupe$/,'groupes').replace(/^recu$/,'apprenants')||'accueil';
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+base));
  $('#back').style.visibility=v==='accueil'?'hidden':'visible';
  scrollTo(0,0);
}
$('#back').onclick=()=>history.length>1?history.back():aller('#accueil');
addEventListener('hashchange',afficher);
afficher();
navigator.storage?.persist?.();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
