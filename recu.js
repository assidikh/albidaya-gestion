'use strict';
function chargerImage(src){return new Promise(ok=>{if(!src)return ok(null);const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src})}

function dessinerCachet(c,x,y,r,reg,logo){
  c.save();c.translate(x,y);c.rotate(-0.16);c.globalAlpha=.88;
  c.strokeStyle=c.fillStyle='#0b6e5c';
  c.lineWidth=7;c.beginPath();c.arc(0,0,r,0,7);c.stroke();
  c.lineWidth=2.5;c.beginPath();c.arc(0,0,r-10,0,7);c.stroke();
  c.beginPath();c.arc(0,0,r-46,0,7);c.stroke();
  const arc=(t,haut)=>{
    let taille=23;const rt=r-28;
    do{c.font=`700 ${taille}px system-ui,sans-serif`;taille--}while(c.measureText(t).width/rt>2.5&&taille>11);
    const total=[...t].reduce((s,l)=>s+c.measureText(l).width+1,0)/rt;
    let a=-total/2;
    for(const l of t){const w=(c.measureText(l).width+1)/rt;c.save();
      if(haut){c.rotate(a+w/2);c.translate(0,-rt)}else{c.rotate(-(a+w/2));c.translate(0,rt)}
      c.textAlign='center';c.textBaseline='middle';c.fillText(l,0,0);c.restore();a+=w}
  };
  arc(reg.cachetHaut.toUpperCase(),true);arc(reg.cachetBas.toUpperCase(),false);
  for(const s of[-1,1]){c.fillStyle='#ff7420';c.beginPath();c.arc(s*(r-28),0,5,0,7);c.fill()}
  if(logo){const w=(r-46)*1.5,h=w*logo.height/logo.width;c.drawImage(logo,-w/2,-h/2,w,h)}
  c.restore();
}

async function dessinerRecu(d,reg){
  const [logo,sig]=await Promise.all([chargerImage('logo.png'),chargerImage(reg.signature)]);
  const W=1080,H=1920,V='#0b6e5c',O='#ff7420',N='#17231f',G='#66756f';
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
  c.fillStyle='#fff';c.fillRect(0,0,W,H);
  c.fillStyle=V;c.fillRect(0,0,W,18);c.fillStyle=O;c.fillRect(0,18,W,7);
  const txt=(t,x,y,{s=30,p=400,col=N,al='left',max=W-140,rtl=false}={})=>{
    t=String(t);c.fillStyle=col;c.textAlign=al;c.direction=rtl?'rtl':'ltr';
    do{c.font=`${p} ${s}px system-ui,"Noto Sans Arabic","Noto Naskh Arabic",sans-serif`;s--}while(c.measureText(t).width>max&&s>14);
    c.fillText(t,x,y,max);c.direction='ltr'};
  const ar=(t,x,y,o={})=>txt(t,x,y,{s:28,col:G,al:'right',rtl:true,...o});
  if(logo){const w=270,h=w*logo.height/logo.width;c.drawImage(logo,70,70,w,h)}
  txt('Cours de français',1010,100,{s:32,p:700,col:V,al:'right',max:560});
  [reg.ville,reg.telephone&&'WhatsApp : '+reg.telephone,reg.email,reg.site].filter(Boolean).forEach((l,i)=>txt(l,1010,142+i*36,{s:25,col:G,al:'right',max:560}));
  const solde=Math.max(0,d.total-d.cumul);
  txt(d.montant>0?'REÇU DE PAIEMENT':"CONFIRMATION D'INSCRIPTION",70,330,{s:48,p:800,col:V,max:690});
  ar(d.montant>0?'وصل الدفع':'تأكيد التسجيل',1010,330,{s:42,p:700,col:O,max:260});
  txt('N° '+d.numero,70,385,{s:30,p:700});txt('Date : '+dateFr(d.date),1010,385,{al:'right'});
  c.fillStyle='#dde6e3';c.fillRect(70,415,940,2);
  let y=475;
  const champ=(lib,val,arabe)=>{txt(lib,70,y,{s:25,col:G});if(arabe)ar(arabe,1010,y,{s:26,max:300});txt(val,70,y+44,{s:36,p:700,max:940});y+=104};
  champ('Apprenant(e)',d.nom,'اسم المتعلم');
  champ('WhatsApp'+(d.ville?' · Ville':''),d.whatsapp+(d.ville?'  ·  '+d.ville:''));
  champ('Formation',d.cours,'الدورة');
  champ("Date d'inscription",dateFr(d.inscription),'تاريخ التسجيل');
  if(d.groupe)champ('Groupe et séances',d.groupe);
  y+=5;c.fillStyle='#f1f7f5';c.fillRect(70,y,940,300);c.fillStyle=O;c.fillRect(70,y,8,300);
  const rang=(lib,arabe,val,dy,fort)=>{txt(lib,105,y+dy,{s:fort?32:29,p:fort?700:400,max:380});if(arabe)ar(arabe,640,y+dy,{s:27,max:150});txt(val,980,y+dy,{s:fort?40:31,p:fort?800:600,col:fort?V:N,al:'right',max:320})};
  rang('Montant reçu','المبلغ المدفوع',argent(d.montant,d.devise||'FCFA'),62,true);
  rang('Prix de la formation','',argent(d.total,d.devise||'FCFA'),128);
  rang('Total déjà payé','',argent(d.cumul,d.devise||'FCFA'),188);
  rang('Reste à payer','المبلغ المتبقي',argent(solde,d.devise||'FCFA'),252,true);
  y+=345;
  const infos=[d.mode&&d.montant>0?'Mode de paiement : '+d.mode:'',d.modalite?'Modalités : '+d.modalite:''].filter(Boolean);
  infos.forEach(l=>{txt(l,70,y,{s:27,max:940});y+=42});
  txt(solde===0?'Formation entièrement réglée.':'Merci pour votre confiance.',70,y+14,{s:30,p:700,col:V,max:560});
  ar('شكرا على ثقتكم',1010,y+14,{s:32,col:V,max:330});
  dessinerCachet(c,245,1665,140,reg,logo);
  txt('Signature',790,1525,{s:26,col:G,al:'center'});
  if(sig){const k=Math.min(420/sig.width,210/sig.height),w=sig.width*k,h=sig.height*k;c.drawImage(sig,790-w/2,1540+(210-h)/2,w,h)}
  txt(reg.signataire,790,1790,{s:27,p:700,al:'center',max:440});
  txt(reg.titre,790,1826,{s:24,col:G,al:'center',max:440});
  if(reg.condition)txt(reg.condition,540,1868,{s:23,col:G,al:'center',max:940});
  c.fillStyle=V;c.fillRect(0,H-30,W,30);
  return cv;
}
