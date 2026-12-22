/* acessibilidade: menu do celular, "pular para o conteúdo", foco e teclado */
document.documentElement.classList.add('js');
const reduzMovimento=matchMedia('(prefers-reduced-motion: reduce)');
const TITULOS={perfil:'Meu perfil',admin:'Painel',entrar:'Entrar',esqueci:'Esqueci minha senha',redefinir:'Nova senha',privacidade:'Política de Privacidade'};

/* leva o foco a um elemento que não é focável por padrão (tela, seção) */
function irPara(el){if(!el)return;if(!el.hasAttribute('tabindex'))el.tabIndex=-1;el.focus({preventScroll:true})}

/* o título da aba diz em que tela o cliente está */
function atualizarTitulo(){const v=view(),t=(v==='home'?'':TITULOS[v]+' · ')+'Barbearia Exclusiva';if(document.title!==t)document.title=t}

/* ao trocar de tela, o foco vai para ela (leitor de tela anuncia a mudança e o Tab continua dali) */
addEventListener('hashchange',()=>setTimeout(()=>{
 const v=view(),id=location.hash.slice(1).split('/')[0];
 irPara(v!=='home'?document.getElementById(v):document.getElementById(id)||$('#home'))},0));

/* o cabeçalho fixo não pode cobrir o item focado nem o destino dos links */
{const topo=$('header'),medir=()=>document.documentElement.style.setProperty('--hdr',(getComputedStyle(topo).position==='sticky'?topo.offsetHeight:0)+'px');
 if('ResizeObserver'in window)new ResizeObserver(medir).observe(topo);addEventListener('resize',medir);medir()}

/* menu recolhido no celular: abre com botão, fecha com Esc, ao escolher um link ou ao tocar fora */
{const btn=$('#menuBtn'),menu=$('#menu'),abrir=a=>{menu.classList.toggle('aberto',a);btn.setAttribute('aria-expanded',a)};
 btn.onclick=()=>abrir(!menu.classList.contains('aberto'));
 menu.addEventListener('click',e=>{if(e.target.closest('a'))abrir(false)});
 document.addEventListener('click',e=>{if(!e.target.closest('header'))abrir(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.classList.contains('aberto')){abrir(false);btn.focus()}});
 /* se o foco sair do menu aberto pelo Tab, ele fecha sozinho */
 $('header').addEventListener('focusout',e=>{if(menu.classList.contains('aberto')&&!$('header').contains(e.relatedTarget))abrir(false)})}

/* pular para o conteúdo: o destino muda conforme a tela aberta */
$('.skip').addEventListener('click',e=>{e.preventDefault();irPara(document.querySelector('main:not([hidden])'))});

/* as telas são redesenhadas com frequência (agenda atualiza sozinha):
   guardamos qual item tinha o foco e devolvemos depois, senão o teclado "cai" no topo da página */
function focoChave(el){
 if(!el||el===document.body)return null;
 if(el.id)return'#'+CSS.escape(el.id);
 const d=el.dataset||{};if(!d.act)return null;
 const q=v=>String(v).replace(/["\\]/g,'\\$&');
 return'[data-act="'+q(d.act)+'"]'+['id','v','o'].filter(k=>d[k]!==undefined).map(k=>'[data-'+k+'="'+q(d[k])+'"]').join('')}
function focoRestaurar(chave){
 if(!chave)return;const a=document.activeElement;if(a&&a!==document.body&&document.contains(a))return;
 const t=document.querySelector(chave);if(t&&!t.disabled)t.focus({preventScroll:true})}

/* calendário: só um dia fica na ordem do Tab (o escolhido); setas movem entre os dias
   (←→ um dia, ↑↓ uma semana, Home/End primeiro e último do mês) */
function calRoving(){
 const dias=[...document.querySelectorAll('.cal .day:not(:disabled)')],atual=dias.find(d=>d.classList.contains('on'))||dias[0];
 document.querySelectorAll('.cal .day').forEach(d=>d.tabIndex=d===atual?0:-1)}
document.addEventListener('keydown',e=>{
 const d=e.target.closest?.('.cal .day');if(!d)return;
 const dias=[...document.querySelectorAll('.cal .day')],ativos=dias.filter(x=>!x.disabled);
 if(e.key==='Home'||e.key==='End'){e.preventDefault();ativos.at(e.key==='Home'?0:-1)?.focus();return}
 const passo={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];if(!passo)return;
 let i=dias.indexOf(d)+passo;
 while(i>=0&&i<dias.length&&dias[i].disabled)i+=Math.sign(passo);
 if(dias[i]){e.preventDefault();dias[i].focus()}});
document.addEventListener('focusin',e=>{
 const d=e.target.closest?.('.cal .day');
 if(d)document.querySelectorAll('.cal .day').forEach(x=>x.tabIndex=x===d?0:-1)});

/* o aviso de horários livres só vira "ao vivo" depois da primeira interação, para não falar sozinho ao abrir a página */
['click','keydown'].forEach(t=>document.addEventListener(t,()=>$('#bookStatus').setAttribute('aria-live','polite'),{once:true}));
