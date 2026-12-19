const TELAS=['home','perfil','admin','entrar','esqueci','redefinir','privacidade'];
function view(){const h=location.hash.slice(1).split('/')[0];if(['esqueci','redefinir','privacidade'].includes(h))return h;return h==='entrar'||(h==='perfil'&&!me)?'entrar':h==='perfil'?'perfil':h==='admin'&&isAdmin?'admin':'home'}
let pending=false;
function render(force){
 const v=view();
 for(const id of TELAS)$('#'+id).hidden=id!==v;
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash===location.hash));
 $('#navAdmin').hidden=!isAdmin;
 renderCuts();renderStatic();renderPlans();
 const typing=document.activeElement?.matches('#perfil input,#perfil select,#admin input,#admin select');
 if(typing&&!force){pending=true}else{renderProfile();renderAdmin()}
 renderBook()}
