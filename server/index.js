import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID, randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mongoStore } from './mongo.js';

const app = express();
app.set('trust proxy', 'loopback');
app.disable('x-powered-by');
app.use(express.json({limit:'24kb'}));
const uri=process.env.MONGODB_URI;
const mongo=uri?mongoStore(uri,process.env.MONGODB_DB):null;
const deployment=Boolean(process.env.VERCEL);
const file=process.env.AGRIPROFIT_DB||'data/agriprofit.sqlite';
let db;
if(!mongo&&!deployment){
  mkdirSync(resolve(file,'..'),{recursive:true});
  db=new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
  CREATE TABLE IF NOT EXISTS records (kind TEXT, id TEXT, body TEXT NOT NULL, PRIMARY KEY(kind,id));`);
}
function read(kind,id){
  if(mongo)return mongo.read(kind,id);
  const row=db.prepare('SELECT body FROM records WHERE kind=? AND id=?').get(kind,id);
  return row&&JSON.parse(row.body);
}
function all(kind){
  if(mongo)return mongo.all(kind);
  return db.prepare('SELECT body FROM records WHERE kind=? ORDER BY rowid DESC').all(kind).map(row=>JSON.parse(row.body));
}
function save(kind,record){
  if(mongo)return mongo.save(kind,record);
  db.prepare('INSERT INTO records VALUES (?,?,?) ON CONFLICT(kind,id) DO UPDATE SET body=excluded.body').run(kind,record.id,JSON.stringify(record));
  return record;
}
function remove(kind,id){
  if(mongo)return mongo.remove(kind,id);
  db.prepare('DELETE FROM records WHERE kind=? AND id=?').run(kind,id);
}
const now = () => new Date().toISOString();
const create = (kind,body) => save(kind,{...body,id:randomUUID(),createdAt:now()});
const digest = value => createHash('sha256').update(value).digest('hex');
function hash(password,salt=randomBytes(16).toString('hex')) {
  return salt+':'+scryptSync(password,salt,64).toString('hex');
}
function transaction(work,options) {
  if(mongo)return mongo.transaction(work,options);
  db.exec('BEGIN IMMEDIATE');
  try { const result=work(); db.exec('COMMIT'); return result; }
  catch(error) { db.exec('ROLLBACK'); throw error; }
}
export const roles = ['farmer','wholesaler','deliveryPartner','hubManager','government'];
const buyer = user => ['wholesaler','government'].includes(user.role);
const profiles = {
  farmer:{farmName:'Patil Family Farm',crops:'Onion, Tomato, Pigeon pea',farmAreaHectares:4},
  wholesaler:{organizationName:'Konkan Fresh Wholesale',businessType:'Produce wholesaler',receivingAddress:'Pune Wholesale Yard'},
  deliveryPartner:{vehicleType:'Light commercial truck',capacityKg:3500,serviceArea:'Nashik, Pune, Mumbai'},
  hubManager:{hubId:'sahyadri'},
  government:{organizationName:'Demo Procurement Office',department:'Food Supply',receivingAddress:'Pune Distribution Centre'},
};
const demoMode=process.env.AGRIPROFIT_DEMO==='1'||(!deployment&&process.env.AGRIPROFIT_DEMO!=='0');
function seed(){
  if (read('config','seed')) return;
  save('hubs',{id:'sahyadri',name:'Sahyadri Agro Hub',district:'Pune',capacityKg:12000,active:true});
  if (demoMode) {
    ['Rajesh Patil','Aditi Kulkarni','Vikram Jadhav','Neha Deshmukh','Meera Shah'].forEach((displayName,index)=>{
      const role=roles[index];
      save('users',{id:role,email:role.toLowerCase()+'@demo.agriprofit.test',passwordHash:hash('AgriDemo2026!'),role,displayName,district:index===0?'Nashik':'Pune',state:'Maharashtra',profile:profiles[role],createdAt:now()});
    });
    const crops=[
      ['Nashik Red Onion','Vegetables','LOT-402','A',2000,2500,'Nashik','onion'],
      ['Hybrid Roma Tomato','Vegetables','LOT-419','A',1200,3200,'Nashik','tomato'],
      ['Unpolished Toor Dal','Pulses','LOT-436','A',1500,8800,'Nashik','dal'],
      ['Ratnagiri Alphonso Mango','Fruits','LOT-510','A',850,14000,'Ratnagiri','mango'],
      ['1121 Basmati Rice','Grains','LOT-593','A',3200,7600,'Pune','rice']
    ];
    crops.slice().reverse().forEach(([cropName,category,batchCode,qualityGrade,availableKg,pricePerKgPaise,district,photo])=>
      save('listings',{id:photo,cropName,category,batchCode,qualityGrade,availableKg,pricePerKgPaise,district,state:'Maharashtra',photo,farmerId:'farmer',createdAt:now()}));
    save('requirements',{id:'REQ-DEMO',buyerId:'government',cropName:'Basmati rice',quantityKg:1000,district:'Pune',deadline:'2027-01-15',createdAt:now()});
  }
  save('config',{id:'seed'});
}
let initialized;
function initialize(){
  if(!db&&!mongo)throw Object.assign(new Error('MongoDB is not configured.'),{status:503});
  initialized??=Promise.resolve().then(()=>transaction(seed)).catch(error=>{initialized=undefined;throw error;});
  return initialized;
}

function check(condition,message,status=400){if(!condition) throw Object.assign(new Error(message),{status});}
function str(value,label,max=120,optional=false){
  if(optional && (value==null || value==='')) return '';
  check(typeof value==='string' && value.trim() && value.trim().length<=max,'Enter a valid '+label+'.');
  return value.trim();
}
function int(value,label,min=1,max=10000000){
  check(Number.isSafeInteger(value)&&value>=min&&value<=max,'Enter a valid '+label+'.');
  return value;
}
function get(kind,id){const value=read(kind,id);check(value,'Record not found.',404);return value;}
const guard = (user,...allowed) => check(allowed.includes(user.role),'This action is unavailable for your role.',403);
const own = (expected,id) => check(expected===id,'You do not have access to this record.',403);
const state = (actual,expected) => check(actual===expected,'This record is no longer '+expected+'.',409);
const participant = (order,id) => order.buyerId===id || order.farmerId===id;
const reviewRows = id => all('reviews').filter(r=>r.recipientId===id);
function person(id,privateView=false) {
  const u=get('users',id);
  const {receivingAddress,hubId,...profile}=u.profile;
  const reviews=reviewRows(id);
  const completedCount=all('orders').filter(o=>o.status==='completed' && (participant(o,id)||[o.firstPartnerId,o.lastPartnerId].includes(id))).length;
  return {
    id,role:u.role,displayName:u.displayName,district:u.district,state:u.state,bio:u.bio||'',avatarUrl:u.avatarUrl||'',
    profile:privateView?u.profile:profile,
    ratingAverage:reviews.length?reviews.reduce((sum,r)=>sum+r.stars,0)/reviews.length:null,
    ratingCount:reviews.length,completedCount,
    ...(privateView?{email:u.email,phone:u.phone||'',createdAt:u.createdAt}:{})
  };
}
const bearer=req=>req.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
function authenticate(req) {
  const token=bearer(req);
  const session=token&&read('sessions',digest(token));
  check(session && session.expires>Date.now(),'Sign in to continue.',401);
  return get('users',session.userId);
}
function session(user){
  const token=randomBytes(32).toString('hex');
  save('sessions',{id:digest(token),userId:user.id,expires:Date.now()+86400000});
  return {user:person(user.id,true),token};
}
function route(method,path,work,options={}) {
  app[method]('/api'+path,async (req,res,next)=>{
    try {
      await initialize();
      const run=()=>work(req,options.public?null:authenticate(req),req.body||{});
      const token=bearer(req);
      const result=await (mongo||method!=='get'?transaction(run,{write:method!=='get',sessionId:token?digest(token):undefined}):run());
      if(Array.isArray(result)){
        const page=Math.max(1,Number.parseInt(req.query.page)||1);
        const limit=Math.min(50,Math.max(1,Number.parseInt(req.query.limit)||20));
        return res.json({data:result.slice((page-1)*limit,page*limit),meta:{page,limit,total:result.length}});
      }
      res.status(options.created?201:200).json({data:result});
    }catch(error){next(error);}
  });
}
const rate = new Map();
app.use('/api',(req,res,next)=>{
  res.set('Cache-Control','no-store');
  if(req.method==='GET') return next();
  const time=Date.now();
  if(rate.size>10000) for(const [key,value] of rate) if(value.until<time) rate.delete(key);
  const login=['/auth/login','/auth/register'].includes(req.path);
  const key=(login?'auth:':'write:')+req.ip;
  const entry=rate.get(key);
  if(!entry||entry.until<time) rate.set(key,{count:1,until:time+60000});
  else if(++entry.count>(login?25:120)) return res.status(429).json({error:{code:'RATE_LIMIT',message:'Please try again in a minute.'}});
  next();
});
route('get','/health',()=>({status:'ok',database:mongo?'mongodb':'sqlite',demoMode}),{public:true});
route('post','/auth/login',(_r,_u,b)=>{
  const email=str(b.email,'email').toLowerCase();
  const password=str(b.password,'password',128);
  const u=all('users').find(record=>record.email===email);
  const candidate=hash(password,u?.passwordHash.split(':')[0]||'00000000000000000000000000000000');
  check(u&&timingSafeEqual(Buffer.from(candidate),Buffer.from(u.passwordHash)),'Invalid email or password.',401);
  return session(u);
},{public:true});
route('post','/auth/register',(_r,_u,b)=>{
  check(['farmer','wholesaler','deliveryPartner'].includes(b.role),'Choose a public account type.',403);
  const email=str(b.email,'email',254).toLowerCase();
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'Enter a valid email.');
  check(!all('users').some(u=>u.email===email),'An account already uses this email.',409);
  const password=str(b.password,'password',128);
  check(password.length>=8,'Use at least 8 characters.');
  return session(create('users',{email,passwordHash:hash(password),role:b.role,displayName:str(b.displayName,'display name'),district:str(b.district,'district'),state:str(b.state,'state'),profile:{}}));
},{public:true,created:true});
route('get','/auth/me',(_r,u)=>person(u.id,true));
route('post','/auth/logout',(r)=>{remove('sessions',digest(bearer(r)));return {ok:true};});
route('patch','/profiles/me',(_r,u,b)=>{
  for(const key of ['displayName','district','state','bio','phone','avatarUrl']) {
    if(key in b) u[key]=str(b[key],key,key==='bio'?500:300,['bio','phone','avatarUrl'].includes(key));
  }
  for(const key of Object.keys(profiles[u.role])) {
    if(key==='hubId'||b.profile?.[key]===undefined) continue;
    u.profile[key]=['capacityKg','farmAreaHectares'].includes(key)?int(b.profile[key],key):str(b.profile[key],key,250,true);
  }
  save('users',u);
  return person(u.id,true);
});
route('get','/profiles/:id',(r)=>person(r.params.id));
route('get','/profiles/:id/reviews',(r)=>reviewRows(r.params.id).map(({stars,comment,createdAt})=>({stars,comment,createdAt})));

const listingView=l=>({...l,status:l.status||'active',farmer:person(l.farmerId)});
route('get','/listings',(r,u)=>all('listings').filter(l=>{
  const q=String(r.query.cropName||'').toLowerCase();
  return (r.query.mine==='true'?l.farmerId===u.id:l.status!=='closed')&&(!r.query.category||r.query.category===l.category)&&(!r.query.district||r.query.district===l.district)&&l.cropName.toLowerCase().includes(q);
}).map(listingView));
route('get','/listings/:id',r=>listingView(get('listings',r.params.id)));
route('post','/listings',(_r,u,b)=>{
  guard(u,'farmer');
  const batchCode=str(b.batchCode,'batch code',40);
  check(!all('listings').some(l=>l.farmerId===u.id&&l.batchCode===batchCode),'This batch code already exists.',409);
  return listingView(create('listings',{...listingFields(b),batchCode,availableKg:int(b.availableKg,'available quantity',1,1000000),farmerId:u.id}));
},{created:true});
function listingFields(b) {
  return {cropName:str(b.cropName,'crop name'),category:str(b.category,'category'),qualityGrade:str(b.qualityGrade,'quality grade',30),pricePerKgPaise:int(b.pricePerKgPaise,'price',1),district:str(b.district,'district'),state:str(b.state,'state')};
}
route('patch','/listings/:id',(r,u,b)=>{
  guard(u,'farmer');
  const l=get('listings',r.params.id); own(l.farmerId,u.id);
  if(b.status!==undefined)check(['active','closed'].includes(b.status),'Invalid listing status.');
  return listingView(save('listings',{...l,...listingFields({...l,...b}),status:b.status||l.status||'active'}));
});
const place=(value,district,state='Maharashtra')=>typeof value==='object'&&value?value:{label:value,district:district||value,state};
function destinationInput(value,fallback){
  if(typeof value!=='object'||!value)return place(str(value||fallback,'destination'));
  return {label:str(value.label,'destination'),district:str(value.district,'destination district'),state:str(value.state,'destination state')};
}
const observations=[
  {cropName:'Red Onion',market:'Lasalgaon APMC',pricePerKgPaise:2500},
  {cropName:'Red Onion',market:'Pune APMC',pricePerKgPaise:2800},
  {cropName:'Tomato',market:'Nashik APMC',pricePerKgPaise:3200},
  {cropName:'Toor Dal',market:'Pune APMC',pricePerKgPaise:8800},
].map((p,index)=>({...p,marketName:p.market,id:'price-'+index,state:'Maharashtra',observedAt:'2026-12-03T04:30:00Z',source:'demo',isSimulated:true}));
route('get','/mandi-prices',(r)=>observations.filter(p=>(!r.query.cropName||p.cropName.toLowerCase().includes(String(r.query.cropName).toLowerCase()))&&(!r.query.state||p.state===r.query.state)));
const inventoryView=v=>({...v,createdAt:v.receivedAt,status:v.dispatchedAt?'dispatched':v.qualityStatus==='accepted'?'received':'blocked',buyerDestination:place(get('orders',v.orderId).destination)});
const hubStock=()=>all('inventory').filter(v=>!v.dispatchedAt).reduce((sum,v)=>sum+v.quantityKg,0);
const plannedHubStock=()=>hubStock()+all('orders').filter(o=>o.routeQuote?.routeType==='hub'&&['confirmed','inTransit'].includes(o.status)&&!read('inventory',o.id)).reduce((sum,o)=>sum+o.quantityKg,0);
function quote(l,quantityKg,destination,compare=false,deadline) {
  const kg=int(quantityKg,'quantity (kg)',1,1000000);
  const origin=l.district.toLowerCase();
  const nearby=origin==='pune'||destination.toLowerCase().includes(origin);
  const localKm=origin==='nashik'?45:origin==='ratnagiri'?70:35;
  const regionalKm=nearby?65:origin==='ratnagiri'?295:210;
  const hub=get('hubs','sahyadri');
  const onion=/onion/i.test(l.cropName);
  const regionalPrice=compare&&onion?2800:l.pricePerKgPaise;
  const options=[];
  function add(id,label,routeType,distanceKm,transportPaise,handlingPaise,price,estimatedMinutes,capacityKg){
    const grossPaise=price*kg;
    const totalCostPaise=transportPaise+handlingPaise;
    const reason=kg>l.availableKg?'Requested quantity exceeds available stock.':kg>capacityKg?'Route capacity exceeded.':routeType==='hub'&&!hub.active?'Hub is inactive.':deadline&&Date.parse(deadline)<Date.now()+estimatedMinutes*60000?'Route misses the delivery deadline.':null;
    options.push({id,label,routeType,hubId:routeType==='hub'?hub.id:null,grossPaise,totalCostPaise,netPaise:grossPaise-totalCostPaise,estimatedMinutes,distanceKm,transportPaise,handlingPaise,feasible:!reason,reason,isSimulated:true});
  }
  if(compare) add('local','Lasalgaon APMC · direct','direct',localKm,37500+2500*localKm,0,compare&&onion?2500:l.pricePerKgPaise,90,3500);
  add('direct',destination+' · direct','direct',regionalKm,80000+2000*regionalKm,0,regionalPrice,nearby?120:260,3500);
  const handlingPaise=50*kg;
  const hubRate=nearby?150000:200000;
  add('hub',destination+' · via Sahyadri Agro Hub','hub',regionalKm+22,hubRate,handlingPaise,regionalPrice,nearby?270:360,Math.min(3500,hub.capacityKg-plannedHubStock()));
  options.sort((a,b)=>Number(b.feasible)-Number(a.feasible)||b.netPaise-a.netPaise||a.estimatedMinutes-b.estimatedMinutes||a.id.localeCompare(b.id));
  return {options,recommendedOptionId:options.find(o=>o.feasible)?.id||null,isSimulated:true};
}
route('post','/optimizer/profit',(_r,u,b)=>{
  guard(u,'farmer');const l=get('listings',b.listingId);own(l.farmerId,u.id);
  return quote(l,b.quantityKg,'Pune APMC',true,b.deadline);
});
route('post','/optimizer/routes',(_r,u,b)=>{
  guard(u,'farmer','wholesaler','government');
  return quote(get('listings',b.listingId),b.quantityKg,destinationInput(b.destination).district,false,b.deadline);
});
function orderView(o) {
  const jobs=all('jobs').filter(j=>j.orderId===o.id).map(jobView);
  const inspection=read('inventory',o.id);
  const hubInspection=inspection?{status:inspection.qualityStatus,receivedKg:inspection.quantityKg}:null;
  return {...o,jobs,hubInspection,destination:place(o.destination,o.destinationDistrict,o.destinationState),totalPaise:o.grossPaise,buyerRole:get('users',o.buyerId).role,routeType:o.routeQuote?.routeType,settlementStatus:o.settlement?'simulated':'pending',farmer:person(o.farmerId),buyer:person(o.buyerId),ratings:all('reviews').filter(r=>r.orderId===o.id).map(({reviewerId,recipientId,contextKey})=>({reviewerId,recipientId,contextKey}))};
}
route('get','/orders',(r,u)=>all('orders').filter(o=>participant(o,u.id)&&(!r.query.status||o.status===r.query.status)).map(orderView));
route('get','/orders/:id',(r,u)=>{const o=get('orders',r.params.id);check(participant(o,u.id)||all('jobs').some(j=>j.orderId===o.id&&j.partnerId===u.id),'Access denied.',403);return orderView(o);});
route('post','/orders',(_r,u,b)=>{
  check(buyer(u),'Only buyers can place orders.',403);
  check(u.profile.receivingAddress,'Add a receiving address in your profile first.');
  const l=get('listings',b.listingId);
  const quantityKg=int(b.quantityKg,'quantity (kg)',1,1000000);
  check(l.status!=='closed','This listing is closed.',409);
  check(l.availableKg>=quantityKg,'There is insufficient stock for this order.',409);
  if(b.sampleId){
    const sample=get('samples',b.sampleId);own(sample.buyerId,u.id);
    check(sample.listingId===l.id&&sample.status==='approved','Choose an approved sample for this batch.');
  }
  const destination=destinationInput(b.destination,u.profile.receivingAddress);
  const deadline=b.deadline?parseDate(b.deadline,'delivery deadline'):null;
  save('listings',{...l,availableKg:l.availableKg-quantityKg});
  return orderView(create('orders',{listingId:l.id,cropName:l.cropName,batchCode:l.batchCode,farmerId:l.farmerId,buyerId:u.id,
    origin:l.district,destination:destination.label,destinationDistrict:destination.district,destinationState:destination.state,deadline,quantityKg,pricePerKgPaise:l.pricePerKgPaise,grossPaise:quantityKg*l.pricePerKgPaise,status:'pending',sampleId:b.sampleId||null}));
},{created:true});
function parseDate(value,label){
  const timestamp=Date.parse(value);
  check(Number.isFinite(timestamp)&&timestamp>Date.now(),'Choose a future '+label+'.');
  return new Date(timestamp).toISOString();
}
function jobView(j){
  return {...j,legType:j.type,pickup:place(j.origin,j.originDistrict),destination:place(j.destination,j.destinationDistrict),partner:j.partnerId?person(j.partnerId):null};
}
function job(o,type,origin,destination,feePaise) {
  return create('jobs',{orderId:o.id,type,origin,destination,feePaise,quantityKg:o.quantityKg,cropName:o.cropName,batchCode:o.batchCode,status:'available',distanceKm:o.routeQuote.distanceKm,originDistrict:type==='lastMile'?'Pune':o.origin,destinationDistrict:type==='firstMile'?'Pune':o.destinationDistrict,hubId:o.routeQuote.hubId});
}
for(const action of ['confirm','reject','cancel','complete']){
  route('post','/orders/:id/'+action,(r,u,b)=>{
    const o=get('orders',r.params.id);
    own(['confirm','reject'].includes(action)?o.farmerId:o.buyerId,u.id);
    state(o.status,action==='complete'?'delivered':'pending');
    if(action==='confirm'){
      const l=get('listings',o.listingId);
      const result=quote({...l,pricePerKgPaise:o.pricePerKgPaise,availableKg:o.quantityKg},o.quantityKg,o.destinationDistrict||o.destination,false,o.deadline);
      const option=result.options.find(v=>v.id===(b.routeId||result.recommendedOptionId)&&v.feasible);
      check(option,'No feasible route matches this order. Check capacity and deadline.',409);
      o.routeQuote=option;
      o.status='confirmed';
      if(option.routeType==='direct') job(o,'direct',o.origin,o.destination,option.transportPaise);
      else job(o,'firstMile',o.origin,get('hubs',option.hubId).name,Math.floor(option.transportPaise/2));
    }else if(action==='complete'){
      o.status='completed';
      o.settlement={isSimulated:true,grossPaise:o.grossPaise,farmerNetPaise:o.routeQuote.netPaise,settledAt:now()};
    }else{
      const l=get('listings',o.listingId);
      save('listings',{...l,availableKg:l.availableKg+o.quantityKg});
      o.status=action==='reject'?'rejected':'cancelled';
    }
    return orderView(save('orders',o));
  });
}
route('get','/delivery-jobs',(r,u)=>{
  guard(u,'deliveryPartner');
  return all('jobs').filter(j=>r.query.mine==='true'?j.partnerId===u.id:j.status==='available'&&j.quantityKg<=(u.profile.capacityKg||0)).map(jobView);
});
route('post','/delivery-jobs/:id/accept',(r,u)=>{
  guard(u,'deliveryPartner');
  const j=get('jobs',r.params.id);state(j.status,'available');
  check(j.quantityKg<=(u.profile.capacityKg||0),'Your vehicle capacity is too low.',409);
  return jobView(save('jobs',{...j,partnerId:u.id,status:'accepted',acceptedAt:now()}));
});
route('post','/delivery-jobs/:id/status',(r,u,b)=>{
  guard(u,'deliveryPartner');
  const j=get('jobs',r.params.id);own(j.partnerId,u.id);
  check(['pickedUp','delivered'].includes(b.status),'Invalid delivery status.');
  state(j.status,b.status==='pickedUp'?'accepted':'pickedUp');
  const o=get('orders',j.orderId);
  if(b.status==='pickedUp') o.status='inTransit';
  if(b.status==='delivered'){
    j.deliveredAt=now();
    if(j.type!=='lastMile') o.firstPartnerId=u.id;
    if(j.type!=='firstMile'){o.lastPartnerId=u.id;o.status='delivered';}
  }
  save('orders',o);
  return jobView(save('jobs',{...j,status:b.status}));
});
route('get','/hubs',()=>all('hubs').filter(h=>h.active));
function manager(u,hubId) {guard(u,'hubManager');if(hubId) own(u.profile.hubId,hubId);}
route('get','/hub/inventory',(_r,u)=>{manager(u);return all('inventory').filter(v=>v.hubId===u.profile.hubId).map(inventoryView);});
route('get','/hub/incoming',(_r,u)=>{manager(u);return all('jobs').filter(j=>j.hubId===u.profile.hubId&&j.type==='firstMile'&&!read('inventory',j.orderId)).map(jobView);});
route('post','/hub/receive',(_r,u,b)=>{
  const o=get('orders',b.orderId);
  manager(u,o.routeQuote?.hubId);
  const incoming=all('jobs').find(j=>j.orderId===o.id&&j.type==='firstMile');
  check(incoming?.status==='delivered'&&!read('inventory',o.id),'This shipment is not awaiting verification.',409);
  check(['accepted','rejected'].includes(b.qualityStatus),'Select an inspection result.');
  const quantityKg=int(b.quantityKg,'received quantity',0,o.quantityKg);
  check(quantityKg===o.quantityKg||b.qualityStatus==='rejected','A quantity discrepancy requires rejection.');
  return save('inventory',{id:o.id,orderId:o.id,hubId:o.routeQuote.hubId,cropName:o.cropName,batchCode:o.batchCode,quantityKg,qualityStatus:b.qualityStatus,receivedAt:now()});
});
route('post','/hub/dispatch',(_r,u,b)=>{
  const v=get('inventory',b.orderId);manager(u,v.hubId);
  check(v.qualityStatus==='accepted'&&!v.dispatchedAt,'This shipment cannot be dispatched.',409);
  const o=get('orders',v.orderId);
  const incoming=all('jobs').find(j=>j.orderId===o.id&&j.type==='firstMile');
  const outgoing=job(o,'lastMile',get('hubs',v.hubId).name,o.destination,o.routeQuote.transportPaise-incoming.feePaise);
  return {inventory:save('inventory',{...v,dispatchedAt:now()}),job:outgoing};
});
route('get','/samples',(_r,u)=>all('samples').filter(s=>participant(s,u.id)));
route('post','/samples',(_r,u,b)=>{
  check(buyer(u),'Only buyers can request samples.',403);
  const l=get('listings',b.listingId);
  check(l.status!=='closed'&&l.availableKg>0,'This batch is out of stock.',409);
  check(!all('samples').some(s=>s.buyerId===u.id&&s.listingId===l.id&&['requested','accepted','sent'].includes(s.status)),'A sample request is already open for this batch.',409);
  return create('samples',{buyerId:u.id,farmerId:l.farmerId,listingId:l.id,batchCode:l.batchCode,cropName:l.cropName,note:str(b.note,'note',500,true),status:'requested'});
},{created:true});
route('post','/samples/:id/status',(r,u,b)=>{
  const s=get('samples',r.params.id);
  const transitions={accepted:['requested','farmerId'],sent:['accepted','farmerId'],approved:['sent','buyerId'],rejected:['sent','buyerId']};
  check(Object.hasOwn(transitions,b.status),'Invalid sample status.');
  const [previous,owner]=transitions[b.status];own(s[owner],u.id);state(s.status,previous);
  return save('samples',{...s,status:b.status});
});
export function ratingTargets(o,id) {
  const targets=[];
  if(o.farmerId===id){targets.push([o.buyerId,'trade']);if(o.firstPartnerId)targets.push([o.firstPartnerId,o.routeQuote.routeType==='direct'?'direct':'firstMile']);}
  if(o.buyerId===id){targets.push([o.farmerId,'trade']);if(o.lastPartnerId)targets.push([o.lastPartnerId,o.routeQuote.routeType==='direct'?'direct':'lastMile']);}
  if(o.firstPartnerId===id)targets.push([o.farmerId,o.routeQuote.routeType==='direct'?'direct':'firstMile']);
  if(o.lastPartnerId===id)targets.push([o.buyerId,o.routeQuote.routeType==='direct'?'direct':'lastMile']);
  return targets;
}
route('get','/reviews/eligible',(_r,u)=>all('orders').filter(o=>o.status==='completed').flatMap(o=>ratingTargets(o,u.id)
  .filter(([id,key])=>!all('reviews').some(r=>r.orderId===o.id&&r.reviewerId===u.id&&r.recipientId===id&&r.contextKey===key))
  .map(([id,contextKey])=>({orderId:o.id,cropName:o.cropName,recipient:person(id),contextKey}))));
route('post','/reviews',(_r,u,b)=>{
  const o=get('orders',b.orderId);state(o.status,'completed');
  const leg=all('jobs').find(j=>j.orderId===o.id&&j.id===b.contextKey);
  const contextKey=b.contextKey===o.id?'trade':leg?.type||b.contextKey;
  check(ratingTargets(o,u.id).some(([id,key])=>id===b.recipientId&&key===contextKey),'This transaction does not qualify for a review.',403);
  check(!all('reviews').some(r=>r.orderId===o.id&&r.reviewerId===u.id&&r.recipientId===b.recipientId&&r.contextKey===contextKey),'This review already exists.',409);
  return create('reviews',{orderId:o.id,reviewerId:u.id,recipientId:b.recipientId,contextKey,stars:int(b.stars,'rating',1,5),comment:str(b.comment,'comment',500,true)});
},{created:true});
route('get','/requirements',()=>all('requirements').filter(r=>Date.parse(r.deadline)>Date.now()));
route('post','/requirements',(_r,u,b)=>{
  guard(u,'government');
  return create('requirements',{buyerId:u.id,cropName:str(b.cropName,'crop name'),quantityKg:int(b.quantityKg,'quantity',1,1000000),district:str(b.district,'district'),deadline:parseDate(b.deadline,'deadline')});
},{created:true});
route('get','/analytics/government',(_r,u)=>{
  guard(u,'government');
  const orders=all('orders').filter(o=>o.status==='completed');
  const total=(rows,key)=>rows.reduce((sum,o)=>sum+o[key],0);
  const groups=key=>Array.from(new Set(orders.map(o=>o[key]))).map(label=>{
    const rows=orders.filter(o=>o[key]===label);
    return {label,volumeKg:total(rows,'quantityKg'),tradePaise:total(rows,'grossPaise')};
  });
  return {completedOrders:orders.length,totalVolumeKg:total(orders,'quantityKg'),totalTradePaise:total(orders,'grossPaise'),procurementPaise:total(orders.filter(o=>o.buyerId===u.id),'grossPaise'),byCrop:groups('cropName'),byDistrict:groups('origin'),isSimulated:true};
});
app.use('/api',(_r,res)=>res.status(404).json({error:{code:'NOT_FOUND',message:'Endpoint not found.'}}));
app.use(express.static(resolve('frontend/dist')));
app.use('/downloads',express.static(resolve('downloads'),{fallthrough:false}));
app.get(/.*/,(_r,res)=>res.sendFile(resolve('frontend/dist/index.html')));
app.use((error,_req,res,_next)=>{
  const status=error.status||500;
  if(status>=500) console.error('AgriProfit API:',error.name,error.code||status);
  const code={400:'VALIDATION_ERROR',401:'UNAUTHENTICATED',403:'FORBIDDEN',404:'NOT_FOUND',409:'CONFLICT'}[status]||'SERVER_ERROR';
  res.status(status).json({error:{code,message:status>=500?'Something went wrong. Please try again.':error.message}});
});
export default app;
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const port=process.env.PORT||3000;
  app.listen(port,'0.0.0.0',()=>console.log('AgriProfit listening on port '+port));
}
