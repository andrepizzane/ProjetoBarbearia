const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const money=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const uidGen=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const br=s=>s.split('-').reverse().join('/');
const mins=t=>{const[h,m]=t.split(':');return h*60+ +m};
const hhmm=m=>String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const when=b=>new Date(b.date+'T'+b.time+':00');
const DOW=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const ST={confirmado:'gt',concluido:'ok',faltou:'bad',cancelado:'mut'};
/* o aviso fica sempre no DOM (aria-live): zera e preenche de novo para o leitor de tela anunciar mesmo mensagem repetida */
function toast(t){const e=$('#toast');clearTimeout(e.t);clearTimeout(e.u);e.classList.remove('show');e.textContent='';
 e.u=setTimeout(()=>{e.textContent=t;e.classList.add('show')},60);
 e.t=setTimeout(()=>{e.classList.remove('show');e.textContent=''},6000)}
const stars=n=>`<span role="img" aria-label="Nota ${+n} de 5">${'★'.repeat(+n)}</span>`;

const DEF={phone:'(11) 99999-9999',address:'Rua das Estrelas, 123 - São Paulo/SP',
hours:[null,[540,1200],[540,1200],[540,1200],[540,1200],[540,1200],[540,1200]],
services:[{id:'corte',name:'Corte de cabelo',price:50,dur:30},{id:'barba',name:'Barba',price:40,dur:30},{id:'combo',name:'Corte + barba',price:80,dur:60},{id:'sobr',name:'Sobrancelha',price:20,dur:15},{id:'full',name:'Corte + barba + sobrancelha',price:100,dur:75}],
barbers:[{id:'lucas',name:'Lucas Ferreira',com:50,off:[]},{id:'gabriel',name:'Gabriel Santos',com:50,off:[]},{id:'rafael',name:'Rafael Lima',com:45,off:[]},{id:'matheus',name:'Matheus Alves',com:45,off:[]}],
cuts:[{id:'c1',name:'Degradê',desc:'Laterais em fade e topo texturizado.',art:'fade'},{id:'c2',name:'Social',desc:'Clássico, alinhado e fácil de manter.',art:'social'},{id:'c3',name:'Buzz cut',desc:'Máquina baixa em toda a cabeça.',art:'buzz'},{id:'c4',name:'Topete',desc:'Volume na frente, penteado para trás.',art:'top'},{id:'c5',name:'Crespo com fade',desc:'Cachos definidos com laterais baixas.',art:'curl'},{id:'c6',name:'Mullet moderno',desc:'Curto na frente, comprimento na nuca.',art:'mullet'}],
coupons:[{code:'BEMVINDO10',pct:10}],
plans:[{id:'mensal',name:'Plano mensal',price:80,cortes:2,sobr:2}]};

/* rótulos das colunas para as tabelas virarem cartões no celular */
function stackTables(root){
  root.querySelectorAll('table').forEach(t=>{
    const heads=[...t.querySelectorAll('tr:first-child th')].map(h=>h.textContent.trim());
    if(!heads.length)return;t.classList.add('stack');
    /* no celular a tabela vira cartões (display:block): os papéis mantêm a leitura como tabela */
    t.setAttribute('role','table');t.querySelectorAll('tr').forEach(r=>r.setAttribute('role','row'));
    t.querySelectorAll('th').forEach(h=>{h.setAttribute('role','columnheader');h.scope='col'});
    t.querySelectorAll('td').forEach(c=>c.setAttribute('role','cell'));
    t.querySelectorAll('tr').forEach(r=>[...r.children].forEach((c,i)=>{if(c.tagName==='TD'&&heads[i]){c.dataset.label=heads[i];if(!c.firstElementChild||c.firstElementChild.tagName!=='DIV'||c.children.length>1)c.innerHTML='<div>'+c.innerHTML+'</div>'}}));
  });
}
