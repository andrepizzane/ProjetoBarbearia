/* telas do cliente */
function renderCuts(){
 const html=cfg.cuts.map(c=>`<article class="cut"><div class="art">${c.photo?`<img src="${esc(c.photo)}" alt="Corte ${esc(c.name)}">`:`<div class="ph" aria-hidden="true">${esc(c.name)}</div>`}</div><div class="t"><div><h3>${esc(c.name)}</h3><div class="mut">${esc(c.desc)}</div></div><button type="button" class="sm" data-act="cut" data-id="${esc(c.id)}" aria-label="Quero este corte: ${esc(c.name)}">Quero este corte</button></div></article>`).join('');
 const car=$('#car');if(car.dataset.h!==html){car.innerHTML=html+html.replaceAll('<article class="cut"','<article aria-hidden="true" inert class="cut"');car.dataset.h=html}}
function renderBook(){
 const t=totals(),dur=t.dur||30,m=sel.month,first=new Date(m.getFullYear(),m.getMonth(),1),n=new Date(m.getFullYear(),m.getMonth()+1,0).getDate();
 const today=iso(new Date());
 let days=DOW.map(d=>`<small class="mut" aria-hidden="true">${d}</small>`).join('')+'<span></span>'.repeat(first.getDay());
 for(let i=1;i<=n;i++){const d=new Date(m.getFullYear(),m.getMonth(),i),k=iso(d);
  days+=`<button type="button" class="day ${k===sel.date?'on':''}" data-act="day" data-id="${k}" aria-pressed="${k===sel.date}" aria-label="${d.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})}" ${k<today||!cfg.hours[d.getDay()]?'disabled':''}>${i}</button>`}
 const h=cfg.hours[new Date(sel.date+'T00:00').getDay()];let slots='',nSlots=0;
 if(h)for(let s=h[0];s+dur<=h[1];s+=30){if(!who(sel.date,s,dur))continue;const k=hhmm(s);nSlots++;slots+=`<button type="button" class="slot ${k===sel.time?'on':''}" data-act="time" data-id="${k}" aria-pressed="${k===sel.time}">${k}</button>`}
 const aviso=nSlots?`${nSlots} ${nSlots>1?'horários livres':'horário livre'} em ${br(sel.date)}.`:`Sem horários livres em ${br(sel.date)}.`;if($('#bookStatus').textContent!==aviso)$('#bookStatus').textContent=aviso;
 if(sel.time&&!who(sel.date,mins(sel.time),dur))sel.time='';
 const me=myDoc(),keep={n:$('#cn')?.value||me.name||'',p:$('#cp')?.value||me.phone||'',c:$('#cc')?.value??sel.coupon,f:document.activeElement?.id};
 $('#book').innerHTML=`<div role="group" aria-labelledby="h-svc"><h3 id="h-svc">1. Serviços</h3>${cfg.services.map(s=>`<button type="button" class="opt ${sel.svcs.includes(s.id)?'on':''}" aria-pressed="${sel.svcs.includes(s.id)}" data-act="svc" data-id="${esc(s.id)}"><span>${esc(s.name)}<br><span class="mut">${money(s.price)} · ${+s.dur} min</span></span><span class="gt" aria-hidden="true">${sel.svcs.includes(s.id)?'✓':'+'}</span></button>`).join('')}</div>
<div role="group" aria-labelledby="h-bar"><h3 id="h-bar">2. Barbeiro</h3>${[{id:'any',name:'Qualquer um'},...cfg.barbers].map(b=>`<button type="button" class="opt ${sel.barber===b.id?'on':''}" aria-pressed="${sel.barber===b.id}" data-act="barber" data-id="${esc(b.id)}"><span class="row"><span class="av" aria-hidden="true">${esc(b.name[0])}</span><span>${esc(b.name)}<br><span class="mut">${b.id==='any'?'Primeiro disponível':rating(b.id)}${me.fav===b.id?' · favorito':''}</span></span></span></button>`).join('')}</div>
<div role="group" aria-labelledby="h-dat"><h3 id="h-dat">3. Data e hora</h3><div class="row sp"><button type="button" class="sm" data-act="month" data-id="-1" aria-label="Mês anterior">‹</button><span aria-live="polite">${m.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</span><button type="button" class="sm" data-act="month" data-id="1" aria-label="Próximo mês">›</button></div><div class="cal" role="group" aria-label="Dias do mês. Use as setas para mover entre os dias.">${days}</div><div class="slots" role="group" aria-label="Horários livres">${slots}</div>${slots?'':'<p class="mut">Sem horários neste dia. Escolha outra data.</p>'}</div>
<div role="group" aria-labelledby="h-conf"><h3 id="h-conf">4. ${sel.edit?'Remarcar':'Confirmar'}</h3><dl><dt>Serviços</dt><dd>${esc(t.list.map(s=>s.name).join(', ')||'—')}</dd><dt>Data</dt><dd>${br(sel.date)}</dd><dt>Horário</dt><dd>${sel.time||'—'}</dd><dt>Duração</dt><dd>${t.dur} min</dd><dt>Total</dt><dd class="gt">${money(t.total)}${t.pct?` (-${t.pct}%)`:''}${t.used.length?' · plano aplicado':''}</dd></dl>
<label>Nome<input id="cn" value="${esc(keep.n)}" autocomplete="name" enterkeyhint="next"></label><label>WhatsApp com DDD<input id="cp" type="tel" inputmode="tel" value="${esc(keep.p)}" autocomplete="tel" enterkeyhint="next"></label><label>Cupom<input id="cc" value="${esc(keep.c)}" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done"></label>
<p><button type="button" class="gold" data-act="confirm" ${canWrite?'':'disabled'}>${sel.edit?'Salvar novo horário':'Confirmar agendamento'}</button></p><div class="mut">${canWrite?'Pagamento na barbearia.':'Para agendar, entre na sua conta e peça acesso de colaborador à barbearia.'}</div></div>`;
 calRoving();
 if(['cn','cp','cc'].includes(keep.f))$('#'+keep.f).focus()}
const planDesc=p=>`${+p.cortes} cortes + ${+p.sobr} sobrancelhas por mês`;
const soon=b=>b.status==='confirmado'&&when(b)>new Date()&&when(b)-Date.now()<864e5;
/* lembrete do WhatsApp: muda conforme o horário do envio, o dia e o agendamento */
const msg=b=>{
 const h=new Date().getHours(),ola=h<12?'Bom dia':h<18?'Boa tarde':'Boa noite';
 const amanha=new Date();amanha.setDate(amanha.getDate()+1);
 const quando=b.date===iso(new Date())?'é *HOJE*! 🔥':b.date===iso(amanha)?'é *AMANHÃ*! ⏳':'está chegando! 🗓️';
 const dia=when(b).toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'2-digit'});
 const end=cfg.address;
 return['💈 *BARBEARIA EXCLUSIVA* 💈','━━━━━━━━━━━━━━','',
  `${ola}, *${String(b.client||'').trim().split(' ')[0]}*! 👋`,`Seu momento de dar aquele trato no visual ${quando}`,'',
  `> 📅 *${dia[0].toUpperCase()+dia.slice(1)}*`,`> 🕒 *${b.time}*`,`> ✂️ Com *${barber(b.barber)?.name||'nossa equipe'}*`,
  ...(b.names?[`> 💈 ${b.names}`]:[]),...(b.planUsed?.length&&!b.total?['> ⭐ Incluso no seu plano']:b.total?[`> 💰 ${money(b.total)}`]:[]),'',
  ...(end?[`📍 *Onde estamos:* ${end}`,`https://maps.google.com/?q=${encodeURIComponent(end)}`,'']:[]),
  'Responda com:','*1* ✅ Confirmo presença','*2* 🔄 Quero remarcar','',
  '_Chegue 5 minutinhos antes. Até já!_ 👊'].join('\n')};
function renderPlans(){const me=myDoc(),cr=credits(uid);
 $('#plans').innerHTML=cfg.plans.map(p=>`<div class="panel"><h3>${esc(p.name)}</h3><div class="stat"><b>${money(p.price)}</b></div><p>${planDesc(p)}</p>${cr&&cr.p.planId===p.id?`<p class="ok">Ativo até ${br(cr.p.end)}. Saldo: cortes ${cr.corte}, sobrancelhas ${cr.sobr}.</p>`:me.planReq===p.id&&!cr?'<p class="mut">Pedido enviado. O plano ativa após o pagamento na barbearia.</p>':`<button type="button" class="gold" data-act="plan" data-id="${esc(p.id)}" ${cr||!canWrite?'disabled':''}>Quero este plano</button>`}</div>`).join('');
 $('#aviso').innerHTML=(me.items||[]).filter(b=>!b.walk&&soon(b)).map(b=>`<div class="panel" style="margin-top:16px;border-left:4px solid var(--gold)"><b>Seu corte está chegando:</b> ${br(b.date)} às ${b.time} com ${esc(barber(b.barber)?.name||'')}.</div>`).join('')}
function renderStatic(){
 $('#hoursTxt').textContent='Atendimento: '+cfg.hours.map((h,i)=>h?`${DOW[i]} ${hhmm(h[0])}–${hhmm(h[1])}`:DOW[i]+' fechado').join(' · ');
 const r=Object.values(revs).flatMap(d=>d.items||[]).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6);
 $('#revs').innerHTML=r.map(r=>`<div class="panel"><div class="gt">${stars(r.stars)}</div><p>${esc(r.text)}</p><div class="mut">Atendimento com ${esc(barber(r.barber)?.name||'nossa equipe')}</div></div>`).join('')||'<p class="mut">As avaliações aparecem aqui depois dos primeiros atendimentos.</p>';
 const q=encodeURIComponent(cfg.address||''),foot=`<div><div class="logo">BARBEARIA <b>EXCLUSIVA</b></div><p class="mut">Mais que um corte, uma experiência.</p></div><div><h2 class="h3">Contato</h2><div>${esc(cfg.phone)}</div></div><div><h2 class="h3">Onde estamos</h2><p class="mut">${esc(cfg.address)}</p><div class="row"><a class="btn sm mapbtn" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${q}">Abrir no Google Maps</a><a class="btn sm mapbtn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${q}">Como chegar</a></div></div><div class="mapa" id="mapa"></div>`;
 if($('#foot').dataset.h!==foot){$('#foot').innerHTML=foot;$('#foot').dataset.h=foot;
  /* o mapa só é recriado quando o endereço muda, para não piscar a cada atualização */
  if(cfg.address)$('#mapa').innerHTML=`<iframe title="Mapa com a localização da barbearia" src="https://www.google.com/maps?q=${q}&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>`}}
function renderProfile(){
 const me=myDoc(),list=[...(me.items||[])].filter(b=>!b.block&&!b.walk).sort((a,b)=>when(b)-when(a));
 const mine=(revs[uid]?.items)||[];
 const card=b=>{const future=b.status==='confirmado'&&when(b)>new Date(),can=when(b)-Date.now()>72e5;
  return `<div class="panel"><div class="row sp"><b>${br(b.date)} às ${b.time}</b><span class="tag ${ST[b.status]}">${b.status}</span></div><p>${esc(b.names)}<br><span class="mut">${esc(barber(b.barber)?.name||'')} · ${money(b.total)}</span></p><div class="row">
 ${future?(can?`<button type="button" class="sm" data-act="resched" data-id="${b.id}" aria-label="Remarcar horário de ${br(b.date)} às ${b.time}">Remarcar</button><button type="button" class="sm bad" data-act="cancel" data-id="${b.id}" aria-label="Cancelar horário de ${br(b.date)} às ${b.time}">Cancelar</button>`:'<span class="mut">Faltam menos de 2h: ligue para alterar.</span>'):`<button type="button" class="sm" data-act="again" data-id="${b.id}" aria-label="Agendar de novo: ${esc(b.names)}">Agendar de novo</button>`}</div>
 ${b.status==='concluido'&&!mine.some(r=>r.bk===b.id)?`<div class="form"><label>Nota de 1 a 5<select id="s-${b.id}"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></label><label>Comentário<input id="t-${b.id}" maxlength="200"></label><button type="button" class="sm" data-act="review" data-id="${b.id}" aria-label="Publicar avaliação do horário de ${br(b.date)}">Publicar avaliação</button></div>`:''}</div>`};
 const done=list.filter(b=>b.status==='concluido').length;
 $('#perfil').innerHTML=`<section><h1 class="t">Meu perfil</h1><div class="panel form"><label>Nome<input id="pn" value="${esc(me.name)}" autocomplete="name"></label><label>WhatsApp com DDD<input id="pp" type="tel" inputmode="tel" value="${esc(me.phone)}" autocomplete="tel"></label><label>Barbeiro favorito<select id="pf"><option value="any">Sem preferência</option>${cfg.barbers.map(b=>`<option value="${esc(b.id)}" ${me.fav===b.id?'selected':''}>${esc(b.name)}</option>`).join('')}</select></label><button type="button" class="gold" data-act="profile">Salvar perfil</button></div>
${contaHtml()}
<p>Cartão fidelidade: <span class="gt" role="img" aria-label="${done%10} de 10 atendimentos">${'●'.repeat(done%10)}${'○'.repeat(10-done%10)}</span> <span class="mut">a cada 10 atendimentos, o próximo corte é por conta da casa.</span></p>
<h2 class="h3" id="h-meus">Meus agendamentos</h2><div class="grid">${list.map(card).join('')||'<p class="mut">Você ainda não tem horários. <a class="gt" href="#agendar">Agendar agora</a></p>'}</div></section>`}

/* dados da conta (CPF/CNPJ) e troca de senha, mostrados no perfil */
function contaHtml(){
 const u=usuario();if(!u)return'';
 const emp=u.empresa;
 return `<div class="panel" style="margin-top:12px"><h2 class="h3">Dados da conta</h2><dl>
  <dt>${u.tipo==='cnpj'?'CNPJ':'CPF'}</dt><dd>${esc(u.doc||'não informado')}</dd>
  <dt>E-mail</dt><dd>${esc(u.email)}</dd>
  ${emp?`<dt>Razão social</dt><dd>${esc(emp.razao)}</dd><dt>Receita Federal</dt><dd class="${u.verificado?'ok':'mut'}">${u.verificado?'Verificado: '+esc(emp.situacao):'Não verificado'}</dd>`:''}</dl>
  <h2 class="h3">Alterar senha</h2><div class="form"><label>Senha atual<input id="pw0" type="password" autocomplete="current-password"></label>
  <label>Nova senha<input id="pw1" type="password" minlength="8" autocomplete="new-password"></label>
  <label>Confirmar nova senha<input id="pw2" type="password" minlength="8" autocomplete="new-password"></label>
  <label class="check versenha"><input type="checkbox" data-todas="pw0 pw1 pw2"> Mostrar senhas</label>
  <button type="button" data-act="changepw">Alterar senha</button></div></div>`}
