/* ações */
async function claim(owner,b){
 if(allBusy().some(s=>s.id!==b.id&&s.barber===b.barber&&s.date===b.date&&mins(b.time)<s.start+s.dur&&s.start<mins(b.time)+b.dur))throw{msg:'Esse horário acabou de ser ocupado. Escolha outro.'};
 const d=await read('busy/'+owner),slots=(d.slots||[]).filter(s=>s.id!==b.id&&s.date>=iso(new Date()));
 slots.push({id:b.id,barber:b.barber,date:b.date,start:mins(b.time),dur:b.dur});await write('busy/'+owner,{slots})}
async function release(owner,id){const d=await read('busy/'+owner);await write('busy/'+owner,{slots:(d.slots||[]).filter(s=>s.id!==id)})}
async function patch(owner,fn){const d=await read('bookings/'+owner);d.items||=[];fn(d);await write('bookings/'+owner,d)}
const saveCfg=c=>write('config/main',c);
const goBook=()=>{location.hash='agendar';render();$('#agendar').scrollIntoView()};
function fill(b){sel.svcs=b.svcs.filter(svc);sel.barber=barber(b.barber)?b.barber:'any'}

const act={
 svc:id=>{sel.svcs=sel.svcs.includes(id)?sel.svcs.filter(x=>x!==id):[...sel.svcs,id]},
 barber:id=>{sel.barber=id},day:id=>{sel.date=id;sel.time=''},time:id=>{sel.time=id},
 month:n=>{sel.month=new Date(sel.month.getFullYear(),sel.month.getMonth()+ +n,1)},
 cut:()=>{if(!sel.svcs.length&&svc('corte'))sel.svcs=['corte'];goBook()},
 tab:id=>{tab=id},
 async confirm(){
  if(!me){location.hash='entrar';toast('Entre ou crie sua conta para agendar.');return}
  const t=totals(),name=$('#cn').value.trim(),phone=$('#cp').value.trim();sel.coupon=$('#cc').value.trim().toUpperCase();
  if(!t.list.length||!sel.time)return toast('Escolha um serviço e um horário.');
  if(!name||phone.replace(/\D/g,'').length<10)return toast('Informe seu nome e o WhatsApp com DDD.');
  const f=totals(),bid=who(sel.date,mins(sel.time),f.dur);if(!bid)return toast('Horário indisponível. Escolha outro.');
  const b={id:sel.edit||uidGen(),date:sel.date,time:sel.time,barber:bid,svcs:sel.svcs,names:f.list.map(s=>s.name).join(', '),total:f.total,dur:f.dur,status:'confirmado',coupon:sel.coupon,...(f.planId?{planId:f.planId,planUsed:f.used,planValue:f.planValue}:{})};
  await claim(uid,b);
  await patch(uid,d=>{d.name=name;d.phone=phone;d.items=[...d.items.filter(x=>x.id!==b.id),b]});
  sel.edit=null;sel.time='';sel.svcs=[];toast('Agendamento confirmado!');location.hash='perfil'},
 async plan(id){if(!me){location.hash='entrar';return}
  const n=myDoc().name||$('#cn').value.trim(),p=myDoc().phone||$('#cp').value.trim();
  if(!n||p.replace(/\D/g,'').length<10){location.hash='perfil';toast('Salve seu nome e WhatsApp no perfil e peça o plano de novo.');return}
  await patch(uid,d=>{d.name=n;d.phone=p;d.planReq=id});toast('Pedido enviado.')},
 async activate(o){const d=books[o],p=cfg.plans.find(x=>x.id===d.planReq)||cfg.plans[0],end=new Date();end.setDate(end.getDate()+30);
  await write('subs/'+o,{id:uidGen(),planId:p.id,price:+p.price,cortes:+p.cortes,sobr:+p.sobr,start:iso(new Date()),end:iso(end),history:[...(subs[o]?.history||[]),{date:iso(new Date()),price:+p.price}]});await patch(o,x=>delete x.planReq);toast('Plano ativado por 30 dias.')},
 async endplan(o,el){if(!el.dataset.sure){el.dataset.sure=1;el.removeAttribute('aria-label');el.textContent='Confirmar';toast('Toque em Confirmar para encerrar o plano.');return false}
  const d=new Date();d.setDate(d.getDate()-1);await write('subs/'+o,{...subs[o],end:iso(d)});toast('Plano encerrado.')},
 async sent(id,el){await patch(el.dataset.o,d=>d.items.find(x=>x.id===id).reminded=true);toast('Marcado como enviado.')},
 async changepw(){const a=$('#pw0').value,n=$('#pw1').value;
  if(!a||!n)return toast('Preencha a senha atual e a nova.');
  if(n!==$('#pw2').value)return toast('As senhas novas não conferem.');
  await api('/api/password','POST',{atual:a,nova:n});['#pw0','#pw1','#pw2'].forEach(i=>$(i).value='');toast('Senha alterada. Os outros aparelhos foram desconectados.')},
 async profile(){const n=$('#pn').value.trim(),p=$('#pp').value.trim(),f=$('#pf').value;await patch(uid,d=>{d.name=n;d.phone=p;d.fav=f});sel.barber=f;$('#cn').value=n;$('#cp').value=p;toast('Perfil salvo.')},
 resched:id=>{const b=myDoc().items.find(x=>x.id===id);fill(b);sel.edit=id;goBook()},
 again:id=>{fill(myDoc().items.find(x=>x.id===id));sel.edit=null;goBook()},
 async cancel(id,el){if(!el.dataset.sure){el.dataset.sure=1;el.removeAttribute('aria-label');el.textContent='Confirmar cancelamento';toast('Toque em Confirmar cancelamento para cancelar o horário.');return false}
  await release(uid,id);await patch(uid,d=>d.items.find(x=>x.id===id).status='cancelado');if(sel.edit===id)sel.edit=null;toast('Agendamento cancelado.')},
 async review(id){const b=myDoc().items.find(x=>x.id===id),d=await read('reviews/'+uid);
  await write('reviews/'+uid,{items:[...(d.items||[]),{bk:id,barber:b.barber,stars:+$('#s-'+id).value,text:$('#t-'+id).value.trim(),date:iso(new Date())}]});toast('Avaliação publicada.')},
 async status(id,el){const{o,v}=el.dataset;if(v==='cancelado'||v==='faltou')await release(o,id);await patch(o,d=>d.items.find(x=>x.id===id).status=v);toast('Agenda atualizada.')},
 async remind(id,el){const b=flat().find(x=>x.id===id&&x.owner===el.dataset.o);const m=msg(b);
  try{await navigator.clipboard.writeText(m);toast('Lembrete copiado. Cole no WhatsApp.')}catch(e){toast(m)}return false},
 async walk(){const n=$('#wn').value.trim(),time=$('#wt').value,bid=$('#wb').value,s=svc($('#ws').value);if(!time||!s)return toast('Informe horário e serviço.');
  const b={id:uidGen(),date:adDate,time,barber:bid,svcs:[s.id],names:s.name,total:n?+s.price:0,dur:+s.dur,status:'confirmado',...(n?{walk:true,client:n}:{block:true,walk:true,client:''})};
  await claim(uid,b);await patch(uid,d=>d.items.push(b));toast('Horário adicionado.')},
 async note(id,el){await write('notes/'+id,{text:$('#'+el.dataset.v).value});toast('Anotação salva.')},
 async item(i,el){const k=el.dataset.v,l=structuredClone(cfg[k]),it=l[i]||{id:uidGen(),...(k==='cuts'?{art:'social'}:{})};
  for(const inp of el.closest('.form').querySelectorAll('input:not([type=file])')){const f=inp.id.split('-')[1];let v=inp.value.trim();
   if(inp.type==='number')v=Math.max(0,+v);if(f==='off')v=v.split(',').filter(x=>x!=='').map(Number);if(f==='code')v=v.toUpperCase();it[f]=v}
  if(!(it.name||it.code))return toast('Preencha o nome.');if(k==='services'&&!it.dur)return toast('A duração precisa ser maior que zero.');
  l[i]=it;await saveCfg({...cfg,[k]:l});toast('Salvo.')},
 async del(i,el){if(!el.dataset.sure){el.dataset.sure=1;el.removeAttribute('aria-label');el.textContent='Confirmar exclusão';toast('Toque em Confirmar exclusão para excluir.');return false}const k=el.dataset.v;await saveCfg({...cfg,[k]:cfg[k].filter((_,j)=>j!=i)});toast('Excluído.')},
 async settings(){const hours=DOW.map((_,i)=>{const a=$('#ho'+i).value,b=$('#hc'+i).value;return a&&b?[mins(a),mins(b)]:null});await saveCfg({...cfg,phone:$('#g-phone').value,address:$('#g-address').value,hours});toast('Ajustes salvos.')},
 async delrev(id,el){const o=el.dataset.o,d=await read('reviews/'+o);await write('reviews/'+o,{items:(d.items||[]).filter(r=>r.bk!==id)});toast('Avaliação removida.')},
 demo(){const items=[],slots=[];['João Pereira','Carlos Souza','André Lima','Bruno Alves','Pedro Rocha'].forEach((n,i)=>{const d=new Date();d.setDate(d.getDate()-(i<3?i+1:0));
   const b={id:'ex'+i,date:iso(d),time:hhmm(600+i*60),barber:cfg.barbers[i%cfg.barbers.length].id,svcs:['corte'],names:'Corte de cabelo',total:50,dur:30,status:i<3?'concluido':'confirmado',walk:true,client:n+' (exemplo)'};items.push(b);slots.push({id:b.id,barber:b.barber,date:b.date,start:mins(b.time),dur:30})});
  mem['bookings/exemplo']={items};mem['busy/exemplo']={slots};local.save();pull();toast('Exemplos carregados.')}};

let working=false;
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-act]');if(!el||working)return;working=true;
 try{if(await act[el.dataset.act](el.dataset.id,el)!==false){render()}}
 catch(err){toast(err.msg||'Não foi possível salvar. Verifique sua conexão e permissão de acesso.')}
 working=false});
document.addEventListener('focusout',()=>setTimeout(()=>{if(pending&&!document.activeElement?.matches('input,select')){pending=false;render()}},200));
document.addEventListener('change',async e=>{
 const t=e.target;
 if(t.id==='adDate'){adDate=t.value||adDate;render(true)}
 if(t.id==='cc'){sel.coupon=t.value.trim().toUpperCase();if(sel.coupon&&!cfg.coupons.some(c=>c.code===sel.coupon))toast('Cupom não encontrado.');renderBook()}
 if(t.dataset.photo&&t.files[0]){try{
  const img=await createImageBitmap(t.files[0]),k=Math.min(1,600/img.width),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  let url;if(DB){const assets=await claude.use('assets');const up=await assets.upload(await new Promise(r=>c.toBlob(r,'image/jpeg',.82)));url=up.url}else url=c.toDataURL('image/jpeg',.75);
  const cuts=structuredClone(cfg.cuts);cuts[t.dataset.photo].photo=url;await saveCfg({...cfg,cuts});toast('Foto atualizada.')}catch(err){toast('Não foi possível enviar essa imagem.')}}});
