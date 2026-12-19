/* armazenamento: banco compartilhado quando publicado; navegador quando aberto como arquivo */
let DB=null,uid='local',isAdmin=false,canWrite=true;
let cfg=DEF,busy={},books={},revs={},notes={},subs={};
const mem={};
const local={
 load(){try{Object.assign(mem,JSON.parse(localStorage.getItem('barbearia')||'{}'))}catch(e){}},
 save(){try{localStorage.setItem('barbearia',JSON.stringify(mem))}catch(e){toast('Armazenamento do navegador cheio ou bloqueado.')}}};
let me=null,people={};
const usuario=()=>me;
async function api(url,method='GET',body){
 const res=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:body&&JSON.stringify(body)});
 const data=await res.json().catch(()=>({}));if(!res.ok)throw{msg:data.msg||'Erro no servidor.'};return data}
async function reload(){
 const d=await api('/api/data');me=d.user;people=d.people||{};uid=me?.id||'anon';isAdmin=me?.role==='admin';
 for(const k in mem)delete mem[k];Object.assign(mem,d.docs);
 $('#navIn').hidden=!!me;$('#navOut').hidden=!me;pull()}
async function write(path,data){await api('/api/doc/'+path,'PUT',data);await reload()}
async function read(path){return structuredClone(mem[path]||{})}
function pull(){
 cfg={...DEF,...mem['config/main']};busy={};books={};revs={};notes={};subs={};
 for(const[p,d]of Object.entries(mem)){const[c,i]=p.split('/');({busy,bookings:books,reviews:revs,notes,subs}[c]||{})[i]=d}
 render()}
