const TELAS=['home','perfil','admin','entrar','esqueci','redefinir','privacidade'];
function view(){const h=location.hash.slice(1).split('/')[0];if(['esqueci','redefinir','privacidade'].includes(h))return h;return h==='entrar'||(h==='perfil'&&!me)?'entrar':h==='perfil'?'perfil':h==='admin'&&isAdmin?'admin':'home'}
let pending=false;
function render(force){
 const v=view(),foco=focoChave(document.activeElement);
 for(const id of TELAS)$('#'+id).hidden=id!==v;
 document.querySelectorAll('nav a').forEach(a=>{const on=a.hash===location.hash;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 atualizarTitulo();
 $('#navAdmin').hidden=!isAdmin;
 renderCuts();renderStatic();renderPlans();
 const typing=document.activeElement?.matches('#perfil input,#perfil select,#admin input,#admin select');
 if(typing&&!force){pending=true}else{renderProfile();renderAdmin()}
 renderBook();
 focoRestaurar(foco)}
