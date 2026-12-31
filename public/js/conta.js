/* conta: cadastro com CPF ou CNPJ, consulta na Receita, esqueci a senha e nova senha */
function preencher(v,pat){let o='',i=0;for(const ch of pat){if(i>=v.length)break;o+=ch==='x'?v[i++]:ch}return o}
const mascaraDoc=(v,tipo)=>tipo==='cpf'?preencher(v.replace(/\D/g,'').slice(0,11),'xxx.xxx.xxx-xx')
 :preencher(v.toUpperCase().replace(/[^0-9A-Z]/g,'').slice(0,14),'xx.xxx.xxx/xxxx-xx');
const mascaraTel=v=>{const d=v.replace(/\D/g,'').slice(0,11);return preencher(d,d.length>10?'(xx) xxxxx-xxxx':'(xx) xxxx-xxxx')};
const tipoCadastro=()=>document.querySelector('#fReg [name=tipo]:checked').value;
let cnpjConsultado='';

function trocarTipo(){
 const t=tipoCadastro(),doc=$('#rDoc');
 $('#lDoc').textContent=t==='cpf'?'CPF':'CNPJ';
 $('#lNome').textContent=t==='cpf'?'Nome completo':'Razão social ou nome fantasia';
 doc.value='';doc.maxLength=t==='cpf'?14:18;doc.placeholder=t==='cpf'?'000.000.000-00':'00.000.000/0000-00';
 doc.inputMode=t==='cpf'?'numeric':'text';
 $('#cnpjRow').hidden=t==='cpf';limparEmpresa();
}
function limparEmpresa(){cnpjConsultado='';$('#empresa').hidden=true;$('#empresa').innerHTML='';$('#cnpjMsg').textContent=''}

async function buscarCnpj(){
 const n=$('#rDoc').value.replace(/[^0-9A-Za-z]/g,'').toUpperCase();
 if(n.length!==14){$('#cnpjMsg').textContent='Digite os 14 caracteres do CNPJ.';return}
 if(n===cnpjConsultado)return;
 const msg=$('#cnpjMsg'),box=$('#empresa');msg.textContent='Consultando a Receita Federal...';msg.className='mut';
 try{
  const d=await api('/api/cnpj/'+n);cnpjConsultado=n;msg.textContent='';
  const ativa=(d.situacao||'').toUpperCase()==='ATIVA';
  box.hidden=false;
  box.innerHTML=`<b>${esc(d.razao)}</b>${d.fantasia?`<div class="mut">${esc(d.fantasia)}</div>`:''}
   <div class="${ativa?'ok':'bad'}">Situação cadastral: ${esc(d.situacao||'não informada')}</div>
   ${d.atividade?`<div class="mut">${esc(d.atividade)}</div>`:''}${d.endereco?`<div class="mut">${esc(d.endereco)}</div>`:''}`;
  $('#rNome').value=(d.fantasia||d.razao).slice(0,80);
  if(d.telefone&&!$('#rTel').value)$('#rTel').value=mascaraTel(d.telefone);
  if(d.email&&!$('#rMail').value)$('#rMail').value=d.email;
  if(!ativa)toast('Este CNPJ não está ativo na Receita Federal e não poderá ser cadastrado.');
 }catch(e){cnpjConsultado='';box.hidden=true;msg.textContent=e.msg||'Não foi possível consultar agora.';msg.className='bad'}
}

document.querySelectorAll('#fReg [name=tipo]').forEach(r=>r.addEventListener('change',trocarTipo));
$('#rDoc').addEventListener('input',e=>{
 e.target.value=mascaraDoc(e.target.value,tipoCadastro());
 if(tipoCadastro()==='cnpj'){if(e.target.value.replace(/[^0-9A-Z]/g,'').length===14)buscarCnpj();else limparEmpresa()}
});
$('#bCnpj').onclick=buscarCnpj;
$('#rTel').addEventListener('input',e=>{e.target.value=mascaraTel(e.target.value)});
$('#fReg').addEventListener('reset',()=>setTimeout(trocarTipo));

$('#fReg').onsubmit=e=>{
 e.preventDefault();const f=e.target;
 if(f.password.value!==f.password2.value)return toast('As senhas não conferem.');
 auth('/api/register',f)};

$('#fForgot').onsubmit=async e=>{
 e.preventDefault();const f=e.target,out=$('#forgotMsg');
 try{const d=await api('/api/forgot','POST',{login:f.login.value});out.textContent=d.msg;out.hidden=false;f.reset()}
 catch(err){toast(err.msg||'Sem conexão com o servidor.')}};

$('#fReset').onsubmit=async e=>{
 e.preventDefault();const f=e.target,token=location.hash.split('/')[1]||'';
 if(f.password.value!==f.password2.value)return toast('As senhas não conferem.');
 try{const d=await api('/api/reset','POST',{token,password:f.password.value});f.reset();toast(d.msg);location.hash='entrar'}
 catch(err){toast(err.msg||'Sem conexão com o servidor.')}};

/* mostrar/ocultar senha: uma caixa abaixo de cada campo de senha do formulário */
document.addEventListener('change',e=>{
 if(!e.target.matches('.versenha input'))return;
 const tipo=e.target.checked?'text':'password';
 (e.target.dataset.todas||e.target.getAttribute('aria-controls')).split(' ').forEach(id=>document.getElementById(id).type=tipo)});
document.addEventListener('reset',e=>e.target.querySelectorAll('.versenha input').forEach(c=>(c.dataset.todas||c.getAttribute('aria-controls')).split(' ').forEach(id=>document.getElementById(id).type='password')));
