/* regras de agenda */
const svc=id=>cfg.services.find(s=>s.id===id);
const barber=id=>cfg.barbers.find(b=>b.id===id);
const allBusy=()=>Object.values(busy).flatMap(d=>d.slots||[]);
const sel={svcs:[],barber:'any',date:iso(new Date()),time:'',month:new Date(),coupon:'',edit:null};
const activeSub=(o,date=iso(new Date()))=>{const p=subs[o];return p&&p.id&&date>=p.start&&date<=p.end?p:null};
function credits(o,date){const p=activeSub(o,date);if(!p)return null;
 const used=(books[o]?.items||[]).filter(b=>b.planId===p.id&&b.status!=='cancelado'&&b.id!==sel.edit).flatMap(b=>b.planUsed||[]);
 return{p,corte:p.cortes-used.filter(x=>x==='corte').length,sobr:p.sobr-used.filter(x=>x==='sobr').length}}
const totals=()=>{const l=sel.svcs.map(svc).filter(Boolean),cr=credits(uid,sel.date),used=cr?l.filter(s=>cr[s.id]>0).map(s=>s.id):[],c=cfg.coupons.find(c=>c.code===sel.coupon);
 const paid=l.filter(s=>!used.includes(s.id)).reduce((a,s)=>a+ +s.price,0);
 /* valor de cada uso do plano, proporcional ao preço: base da comissão */
 const full=cr?cr.p.cortes*(svc('corte')?.price||0)+cr.p.sobr*(svc('sobr')?.price||0):0;
 const planValue=full?used.reduce((a,id)=>a+cr.p.price*svc(id).price/full,0):0;
 return{list:l,dur:l.reduce((a,s)=>a+ +s.dur,0),pct:c?+c.pct:0,total:paid*(1-(c?c.pct:0)/100),used,planId:used.length?cr.p.id:null,planValue}};
function free(bid,date,start,dur,taken=allBusy()){
 const d=new Date(date+'T00:00'),h=cfg.hours[d.getDay()],b=barber(bid);
 if(!b||!h||(b.off||[]).includes(d.getDay())||start<h[0]||start+dur>h[1])return false;
 if(new Date(date+'T'+hhmm(start))<new Date())return false;
 return !taken.some(s=>s.barber===bid&&s.date===date&&s.id!==sel.edit&&start<s.start+s.dur&&s.start<start+dur)}
const who=(date,start,dur,taken)=>(sel.barber==='any'?cfg.barbers.map(b=>b.id):[sel.barber]).find(id=>free(id,date,start,dur,taken));
const rating=id=>{const r=Object.values(revs).flatMap(d=>d.items||[]).filter(r=>r.barber===id);return r.length?'<span aria-hidden="true">★ </span><span class="sr">Nota </span>'+(r.reduce((a,x)=>a+ +x.stars,0)/r.length).toFixed(1)+' ('+r.length+(r.length>1?' avaliações':' avaliação')+')':'Sem avaliações'};
const myDoc=()=>books[uid]||{items:[]};
