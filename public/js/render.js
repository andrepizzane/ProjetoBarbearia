function view(){const h=location.hash.slice(1);return h==='entrar'||(h==='perfil'&&!me)?'entrar':h==='perfil'?'perfil':h==='admin'&&isAdmin?'admin':'home'}
let pending=false;
function render(force){
 const v=view();
 for(const id of['home','perfil','admin','entrar'])$('#'+id).hidden=id!==v;
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash===location.hash));
 $('#navAdmin').hidden=!isAdmin;
 renderCuts();renderStatic();renderPlans();
 const typing=document.activeElement?.matches('#perfil input,#perfil select,#admin input,#admin select');
 if(typing&&!force){pending=true}else{renderProfile();renderAdmin()}
 renderBook()}
