const car=$('#car');let paused=false,held=0,pos=0,last=0;
const loop=()=>car.children.length?car.children[car.children.length/2].offsetLeft-car.firstElementChild.offsetLeft:0;
function tick(t){const dt=Math.min(50,t-(last||t));last=t;const w=loop();
 if(w&&!paused&&t>held&&view()==='home'){if(Math.abs(car.scrollLeft-pos)>2)pos=car.scrollLeft;pos=(pos+dt*.05)%w;car.scrollLeft=pos}
 requestAnimationFrame(tick)}
requestAnimationFrame(tick);
const slide=d=>{const w=loop(),step=car.firstElementChild.offsetWidth+14;held=performance.now()+1500;if(d<0&&car.scrollLeft<step)car.scrollLeft+=w;car.scrollBy({left:d*step,behavior:'smooth'})};
$('#prev').onclick=()=>slide(-1);$('#next').onclick=()=>slide(1);
$('#pause').onclick=e=>{paused=!paused;e.target.textContent=paused?'Continuar':'Pausar';e.target.setAttribute('aria-pressed',paused)};
car.onkeydown=e=>{if(e.key==='ArrowRight')slide(1);if(e.key==='ArrowLeft')slide(-1)};
car.ontouchstart=car.onwheel=()=>{held=performance.now()+2500};
car.onpointerover=e=>{if(e.pointerType==='mouse'&&e.target.closest('button'))held=Infinity};
car.onpointerout=()=>{held=0};
addEventListener('hashchange',()=>{render(true);if(['perfil','admin'].includes(location.hash.slice(1)))scrollTo(0,0);else document.getElementById(location.hash.slice(1))?.scrollIntoView()});

{const d=new Date();if(d.getHours()>=19)d.setDate(d.getDate()+1);if(!d.getDay())d.setDate(d.getDate()+1);sel.date=iso(d);sel.month=d}
setInterval(()=>render(),60000);
async function auth(url,form){
 try{const d=await api(url,'POST',Object.fromEntries(new FormData(form)));form.reset();await reload();location.hash=d.role==='admin'?'admin':'agendar'}catch(e){toast(e.msg||'Sem conexão com o servidor.')}}
$('#fLogin').onsubmit=e=>{e.preventDefault();auth('/api/login',e.target)};
$('#fReg').onsubmit=e=>{e.preventDefault();auth('/api/register',e.target)};
$('#navOut').onclick=async e=>{e.preventDefault();await api('/api/logout','POST',{});sel.svcs=[];['#cn','#cp','#cc'].forEach(i=>{if($(i))$(i).value=''});await reload();location.hash='inicio'};
setInterval(()=>{if(!document.activeElement?.matches('input,select'))reload().catch(()=>{})},30000);
reload().catch(()=>toast('Não foi possível falar com o servidor.'));
