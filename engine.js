// SafarSetu engine: SRS Part 6, 8, 9. Browser aur Node dono mein chalta hai.
(function (g) {
const CATS = {
  HATCHBACK:{name:"Hatchback",pax:3,pts:5,kg:40, one:[250,10],round:[400,9]},
  SEDAN:    {name:"Sedan",    pax:4,pts:8,kg:60, one:[300,12],round:[500,11]},
  SUV:      {name:"SUV",      pax:6,pts:12,kg:80, one:[800,17],round:[800,15]},
  PREMIUM:  {name:"Premium SUV",pax:7,pts:15,kg:100,one:[1000,21],round:[1000,19]},
  TRAVELLER:{name:"Tempo Traveller",pax:12,pts:28,kg:175,one:[1500,26],round:[1500,24]}
};
const SPECIAL = {wheelchair:4, stroller:3, sports:3, instrument:2};
const CFG = {gst:0.05, minKmDay:250, minKmOne:50, allowDay:300, allowNight:250, halt:300,
             longOneWayKm:300, surgeA:0.35, surgeCap:1.8, version:1};
const surge = (ratio, cfg=CFG, peak=0) => Math.round(Math.min(cfg.surgeCap, Math.max(1, 1 + cfg.surgeA*Math.max(0,ratio-1) + peak))*100)/100;
const waiting = (min, type="pickup") => { const [free,rate] = type=="stop" ? [5,4] : [10,3]; return Math.max(0, min-free)*rate; };
const chargeableKm = (type, km, days, cfg=CFG) => type=="round" ? Math.max(km, cfg.minKmDay*days) : Math.max(km, cfg.minKmOne);
const isNight = (hour, km) => { for (let h=0; h<=Math.min(23, km/50); h++) { const x=(hour+h)%24; if (x>=22||x<5) return true; } return false; };
function allowance(type, km, days, hour, cfg=CFG) {
  if (type=="round") return days*cfg.allowDay + (days-1)*cfg.halt;
  return (km>cfg.longOneWayKm ? cfg.allowDay : 0) + (isNight(hour,km) ? cfg.allowNight : 0);
}
// q: {cat,type,km,days,hour,tolls,permit,mult,waitMin,coupon}
function quote(q, cats=CATS, cfg=CFG) {
  const [base, rate] = cats[q.cat][q.type=="round"?"round":"one"];
  const km = chargeableKm(q.type, q.km, q.days||1, cfg);
  const distance = km*rate;
  const allow = allowance(q.type, q.km, q.days||1, q.hour, cfg);
  const surgeAmt = Math.round((base+distance)*((q.mult||1)-1));
  const wait = waiting(q.waitMin||0);
  const taxable = base+distance+allow+surgeAmt+wait;
  const gst = Math.round(taxable*cfg.gst);
  const discount = q.coupon=="SAFAR500" && taxable>=5000 ? 500 : 0;
  const total = taxable+gst+(q.tolls||0)+(q.permit||0)-discount;
  return {km,base,distance,allow,surge:surgeAmt,wait,taxable,gst,tolls:q.tolls||0,permit:q.permit||0,discount,total,version:cfg.version};
}
function eligible(cat, r, cats=CATS) {
  const c = cats[cat];
  const pts = r.small + 2*r.medium + 3*r.large + (r.special||[]).reduce((a,s)=>a+SPECIAL[s],0);
  if (r.pax > c.pax) return {ok:false, reason:"PAX"};
  if (pts > c.pts) return {ok:false, reason:"LUGGAGE"};
  if ((r.kg||0) > c.kg) return {ok:false, reason:"WEIGHT"};
  const use = Math.max(r.pax/c.pax, pts/c.pts);
  return {ok:true, use, warn:use>=0.9, pts};
}
function findVehicles(list, cat, states, endDate) {
  return list.filter(v => v.cat==cat && v.kyc=="APPROVED" && v.online && v.docsValidTill>=endDate && states.every(s=>v.permits.includes(s)))
             .sort((a,b) => (b.rating*10-b.eta/5) - (a.rating*10-a.eta/5));
}
function cancelFee(q, hoursBefore, arrived) {
  const bd = q.base+q.distance;
  if (arrived || hoursBefore<4) return Math.round(bd*0.25);
  return hoursBefore>24 ? 0 : Math.round(bd*0.10);
}
const E = {CATS,SPECIAL,CFG,surge,waiting,chargeableKm,allowance,quote,eligible,findVehicles,cancelFee};
if (typeof module!="undefined") module.exports = E; else g.E = E;
})(this);
