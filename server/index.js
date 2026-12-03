import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID, randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mongoStore } from './mongo.js';
import { getMandiPrices } from './market-data.js';
import { loadRoadMetrics } from './road-routing.js';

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
const demoMode=!deployment&&(process.env.AGRIPROFIT_DEMO==='1'||(!mongo&&process.env.AGRIPROFIT_DEMO!=='0'));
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
function provisionInitialAdmin(){
  if(read('config','adminInitialized'))return;
  const email=process.env.AGP_ADMIN_EMAIL?.trim().toLowerCase();
  const password=process.env.AGP_ADMIN_PASSWORD?.trim();
  if(!email||!password)return;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||password.length<16||password.length>128){
    console.warn('AgriProfit account setup: invalid credentials configuration.');
    return;
  }
  if(all('users').some(user=>user.email===email)){
    console.warn('AgriProfit account setup: the configured account already exists.');
    return;
  }
  create('users',{email,passwordHash:hash(password),role:'admin',displayName:'Operations',
    district:'',state:'',profile:{}});
  save('config',{id:'adminInitialized',createdAt:now()});
}
let initialized;
function initialize(){
  if(!db&&!mongo)throw Object.assign(new Error('MongoDB is not configured.'),{status:503});
  initialized??=Promise.resolve().then(()=>transaction(()=>{seed();provisionInitialAdmin();})).catch(error=>{initialized=undefined;throw error;});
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
function emailAddress(value){
  const email=str(value,'email',254).toLowerCase();
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'Enter a valid email.');
  return email;
}
function imageAddress(value,label){
  const address=str(value,label,2048,true);
  if(!address)return '';
  const url=URL.parse(address);
  check(url&&['https:','http:'].includes(url.protocol)&&!url.username&&!url.password,'Enter an HTTP or HTTPS URL for '+label+'.');
  return address;
}
export async function provisionPrivilegedAccount({email,password,role,displayName,district,state,hubId,organizationName,department,receivingAddress}){
  check(['hubManager','government'].includes(role),'Choose government or hubManager.');
  const normalizedEmail=emailAddress(email);
  const secret=str(password,'password',128);
  check(secret.length>=12,'Use a password with at least 12 characters.');
  await initialize();
  return transaction(()=>{
    check(!all('users').some(user=>user.email===normalizedEmail),'An account already uses this email.',409);
    let profile;
    if(role==='hubManager'){
      const hub=get('hubs',hubId||'sahyadri');
      check(hub.active,'Select an active hub.');
      profile={hubId:hub.id};
    }else{
      profile={
        organizationName:str(organizationName,'organization name',250,true),
        department:str(department,'department',250,true),
        receivingAddress:str(receivingAddress,'receiving address',250,true),
      };
    }
    const user=create('users',{
      email:normalizedEmail,passwordHash:hash(secret),role,
      displayName:str(displayName,'display name'),district:str(district,'district'),state:str(state,'state'),profile,
    });
    return {id:user.id,role:user.role};
  });
}
export async function closeStore(){
  if(mongo)await mongo.close();
  else db?.close();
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
      const token=bearer(req);
      const sessionId=token?digest(token):undefined;
      const actor=()=>options.public?null:authenticate(req);
      const body=req.body||{};
      let external;
      if(options.prepare){
        const prepare=()=>options.prepare(req,actor(),body);
        const fetchData=await (mongo?transaction(prepare,{write:false,sessionId}):prepare());
        if(fetchData)external=await fetchData();
      }
      const run=()=>work(req,actor(),body,external);
      const result=await (mongo||method!=='get'?transaction(run,{write:method!=='get',sessionId}):run());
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
route('get','/health',()=>({
  status:'ok',database:mongo?'mongodb':'sqlite',demoMode,
  providers:{
    mandi:Boolean(process.env.DATA_GOV_API_KEY?.trim()),
    roadRouting:Boolean(process.env.OPENROUTESERVICE_API_KEY?.trim()),
  },
}),{public:true});
route('post','/auth/login',(_r,_u,b)=>{
  const email=str(b.email,'email',254).toLowerCase();
  const password=str(b.password,'password',128);
  const u=all('users').find(record=>record.email===email);
  const candidate=hash(password,u?.passwordHash.split(':')[0]||'00000000000000000000000000000000');
  check(u&&timingSafeEqual(Buffer.from(candidate),Buffer.from(u.passwordHash)),'Invalid email or password.',401);
  return session(u);
},{public:true});
route('post','/auth/register',(_r,_u,b)=>{
  check(['farmer','wholesaler','deliveryPartner'].includes(b.role),'Choose a public account type.',403);
  const email=emailAddress(b.email);
  check(!all('users').some(u=>u.email===email),'An account already uses this email.',409);
  const password=str(b.password,'password',128);
  check(password.length>=8,'Use at least 8 characters.');
  return session(create('users',{email,passwordHash:hash(password),role:b.role,displayName:str(b.displayName,'display name'),district:str(b.district,'district'),state:str(b.state,'state'),profile:{}}));
},{public:true,created:true});
route('get','/auth/me',(_r,u)=>person(u.id,true));
route('post','/auth/logout',(r)=>{remove('sessions',digest(bearer(r)));return {ok:true};});
route('patch','/profiles/me',(_r,u,b)=>{
  for(const key of ['displayName','district','state','bio','phone']) {
    if(key in b) u[key]=str(b[key],key,key==='bio'?500:300,['bio','phone'].includes(key));
  }
  if('avatarUrl' in b)u.avatarUrl=imageAddress(b.avatarUrl,'avatar');
  for(const key of Object.keys(profiles[u.role]||{})) {
    const value=b.profile?.[key];
    if(key==='hubId'||value===undefined) continue;
    if(key==='crops'){
      const crops=typeof value==='string'?value.split(',').map(crop=>crop.trim()).filter(Boolean):value;
      check(Array.isArray(crops)&&crops.length<=30,'Enter up to 30 crops.');
      u.profile.crops=crops.map(crop=>str(crop,'crop name',80));
    }else if(key==='farmAreaHectares'){
      check(Number.isFinite(value)&&value>0&&value<=10000000,'Enter a positive farm area.');
      u.profile.farmAreaHectares=value;
    }else{
      u.profile[key]=key==='capacityKg'?int(value,'vehicle capacity'):str(value,key,250,true);
    }
  }
  save('users',u);
  return person(u.id,true);
});
route('get','/profiles/:id',(r)=>{
  check(get('users',r.params.id).role!=='admin','Record not found.',404);
  return person(r.params.id);
});
route('get','/profiles/:id/reviews',(r)=>{
  check(get('users',r.params.id).role!=='admin','Record not found.',404);
  return reviewRows(r.params.id).map(({stars,comment,createdAt})=>({stars,comment,createdAt}));
});

const listingView=(l,farmer=person(l.farmerId))=>({...l,status:l.status||'active',farmer});
route('get','/listings',(r,u)=>{
  const {mine,status,search,cropName,category,district,minPricePaise,maxPricePaise,minQuantityKg,minRating}=r.query;
  const q=String(search||'').toLowerCase().trim();
  const crop=String(cropName||'').toLowerCase();
  const targetCategory=String(category||'').toLowerCase();
  const targetDistrict=String(district||'').toLowerCase();
  const minPrice=minPricePaise===undefined?0:int(Number(minPricePaise),'minimum price',0);
  const maxPrice=maxPricePaise===undefined?Infinity:int(Number(maxPricePaise),'maximum price',0);
  const minQty=minQuantityKg===undefined?0:int(Number(minQuantityKg),'minimum quantity',0);
  const rating=minRating===undefined?0:Number(minRating);
  check(Number.isFinite(rating)&&rating>=0&&rating<=5,'Enter a rating between 0 and 5.');
  const farmers=new Map();
  return all('listings').flatMap(listing=>{
    const listingStatus=listing.status||'active';
    const {cropName,district,category,availableKg,pricePerKgPaise,farmerId,batchCode}=listing;
    if(mine==='true'?farmerId!==u.id:listingStatus!=='active')return [];
    if((status&&status!==listingStatus)||(targetDistrict&&district.toLowerCase()!==targetDistrict)||(targetCategory&&category.toLowerCase()!==targetCategory))return [];
    if(!cropName.toLowerCase().includes(crop)||availableKg<minQty||pricePerKgPaise<minPrice||pricePerKgPaise>maxPrice)return [];
    if(!farmers.has(farmerId))farmers.set(farmerId,person(farmerId));
    const farmer=farmers.get(farmerId);
    const searchable=[cropName,district,batchCode,farmer.displayName].join(' ').toLowerCase();
    return searchable.includes(q)&&(farmer.ratingAverage||0)>=rating?[listingView(listing,farmer)]:[];
  });
});
route('get','/listings/districts',()=>Array.from(new Set(
  all('listings').filter(l=>l.status!=='closed').map(l=>l.district)
)).sort((a,b)=>a.localeCompare(b,'en-IN')));
route('get','/listings/:id',r=>listingView(get('listings',r.params.id)));
route('post','/listings',(_r,u,b)=>{
  guard(u,'farmer');
  const batchCode=str(b.batchCode,'batch code',40);
  check(!all('listings').some(l=>l.farmerId===u.id&&l.batchCode===batchCode),'This batch code already exists.',409);
  return listingView(create('listings',{...listingFields(b),batchCode,availableKg:int(b.availableKg,'available quantity',1,1000000),farmerId:u.id}));
},{created:true});
function listingFields(b) {
  const fields={cropName:str(b.cropName,'crop name'),category:str(b.category,'category'),qualityGrade:str(b.qualityGrade,'quality grade',30),pricePerKgPaise:int(b.pricePerKgPaise,'price',1),district:str(b.district,'district'),state:str(b.state,'state')};
  if(b.imageUrl!==undefined)fields.imageUrl=imageAddress(b.imageUrl,'listing image');
  return fields;
}
route('patch','/listings/:id',(r,u,b)=>{
  guard(u,'farmer');
  const l=get('listings',r.params.id); own(l.farmerId,u.id);
  if(b.status!==undefined)check(['active','closed'].includes(b.status),'Invalid listing status.');
  return listingView(save('listings',{...l,...listingFields({...l,...b}),status:b.status||l.status||'active'}));
});
const place=(value,district,state='Maharashtra')=>typeof value==='object'&&value?value:{label:value,district:district||value,state};
function destinationInput(value,fallback,district,state){
  if(typeof value!=='object'||!value)return place(str(value||fallback,'destination'),district,state);
  return {label:str(value.label,'destination'),district:str(value.district,'destination district'),state:str(value.state,'destination state')};
}
const observations=[
  {cropName:'Red Onion',market:'Lasalgaon APMC',district:'Nashik',pricePerKgPaise:2500},
  {cropName:'Red Onion',market:'Pune APMC',district:'Pune',pricePerKgPaise:2800},
  {cropName:'Tomato',market:'Nashik APMC',district:'Nashik',pricePerKgPaise:3200},
  {cropName:'Toor Dal',market:'Pune APMC',district:'Pune',pricePerKgPaise:8800},
].map((p,index)=>({...p,marketName:p.market,id:'price-'+index,state:'Maharashtra',observedAt:'2026-12-03T04:30:00Z',source:'demo',isSimulated:true}));
const marketFixtures=demoMode||process.env.AGRIPROFIT_MARKET_FIXTURES==='1'?observations:[];
route('get','/mandi-prices',(_r,_u,_b,prices)=>prices,{
  prepare:r=>()=>getMandiPrices({cropName:r.query.cropName,state:r.query.state},{fixtures:marketFixtures}),
});
function orderDestination(order){
  const customer=get('users',order.buyerId);
  const district=order.destinationDistrict!==order.destination?order.destinationDistrict:null;
  return place(order.destination,district||customer.district,order.destinationState||customer.state);
}
function inventoryView(record){
  const status=record.dispatchedAt?'dispatched':record.qualityStatus==='accepted'?'received':'blocked';
  const order=get('orders',record.orderId);
  return {...record,status,expectedQuantityKg:order.quantityKg,createdAt:record.receivedAt,buyerDestination:orderDestination(order)};
}
const hubStock=()=>all('inventory').filter(v=>!v.dispatchedAt).reduce((sum,v)=>sum+v.quantityKg,0);
const plannedHubStock=()=>hubStock()+all('orders').filter(o=>o.routeQuote?.routeType==='hub'&&['confirmed','inTransit'].includes(o.status)&&!read('inventory',o.id)).reduce((sum,o)=>sum+o.quantityKg,0);
const routeDate=value=>value?parseDate(value,'delivery deadline'):undefined;
const distanceKey=(origin,destination)=>JSON.stringify([origin.district,origin.state,destination.district,destination.state]);
function roadLookup(origin,destination) {
  const hub=get('hubs','sahyadri');
  const key=distanceKey(origin,destination);
  return async ()=>({
    ...await loadRoadMetrics({origin,destination,hub:{district:hub.district,state:hub.state||'Maharashtra'}}),
    key,
  });
}
function quote(l,quantityKg,target,{deadline,roads,price,prefix='',directOnly=false}={}) {
  const kg=int(quantityKg,'quantity (kg)',1,1000000);
  const district=l.district.toLowerCase();
  const nearby=target.district.toLowerCase()===district;
  const regionalKm=nearby?(district==='nashik'?45:district==='ratnagiri'?70:35):district==='ratnagiri'?295:210;
  const hub=get('hubs','sahyadri');
  const ranked=[];
  const validRoad=roads?.key===distanceKey(l,target)?roads:null;
  const askingPrice=price||{pricePerKgPaise:l.pricePerKgPaise,source:'listing',isSimulated:false};
  function add(id,routeType,fixtureKm,fixtureTransport,handlingPaise,fixtureMinutes,capacityKg){
    const metric=validRoad?.[routeType];
    const estimatedMinutes=metric?metric.estimatedMinutes+(routeType==='hub'?30:0):fixtureMinutes;
    const grossPaise=askingPrice.pricePerKgPaise*kg;
    const verifiedLegs=metric?.legs?.length===2;
    const estimatedLegs=routeType==='hub'?(verifiedLegs?metric.legs:[
      {distanceKm:(metric?.distanceKm??fixtureKm)/2,estimatedMinutes:Math.ceil(estimatedMinutes/2)},
      {distanceKm:(metric?.distanceKm??fixtureKm)/2,estimatedMinutes:Math.floor(estimatedMinutes/2)},
    ]):[];
    const legs=estimatedLegs.map((leg,index)=>({
      ...leg,distanceSource:verifiedLegs?metric.distanceSource:'fixture',
      feePaise:metric?40000+Math.round(leg.distanceKm*800):(index?Math.ceil(fixtureTransport/2):Math.floor(fixtureTransport/2)),
    }));
    const transportPaise=legs.length?legs.reduce((total,leg)=>total+leg.feePaise,0):metric?80000+Math.round(metric.distanceKm*2000):fixtureTransport;
    const totalCostPaise=transportPaise+handlingPaise;
    const reason=kg>l.availableKg?'Requested quantity exceeds available stock.':kg>capacityKg?'Route capacity exceeded.':routeType==='hub'&&!hub.active?'Hub is inactive.':deadline&&Date.parse(deadline)<Date.now()+estimatedMinutes*60000?'Route misses the delivery deadline.':null;
    ranked.push({
      id:prefix+id,label:target.label+(routeType==='hub'?' · via '+hub.name:' · direct'),
      routeType,hubId:routeType==='hub'?hub.id:null,grossPaise,totalCostPaise,netPaise:grossPaise-totalCostPaise,estimatedMinutes,
      distanceKm:metric?.distanceKm??fixtureKm,distanceSource:metric?.distanceSource||'fixture',
      distanceBasis:metric?.distanceBasis||'illustrative',distanceReason:metric?null:(validRoad?.reason||'districtResolution'),
      distanceCalculatedAt:metric?.calculatedAt,transportSource:'illustrativeTariff',transportPaise,handlingPaise,legs,
      marketPriceSource:askingPrice.source,marketPriceIsSimulated:askingPrice.isSimulated,marketPriceObservedAt:askingPrice.observedAt,
      marketPriceSourceUrl:askingPrice.sourceUrl,marketPricePerKgPaise:askingPrice.pricePerKgPaise,
      feasible:!reason,reason,isSimulated:true,
    });
  }
  const directFee=nearby?37500+2500*regionalKm:80000+2000*regionalKm;
  add(directOnly?'local':'direct','direct',regionalKm,directFee,0,nearby?90:260,3500);
  if(!directOnly)add('hub','hub',regionalKm+22,nearby?150000:200000,50*kg,nearby?270:360,Math.min(3500,hub.capacityKg-plannedHubStock()));
  return ranked;
}
function rankedQuote(options,marketPriceStatus='notRequested',distanceReason=null){
  options.sort((a,b)=>Number(b.feasible)-Number(a.feasible)||b.netPaise-a.netPaise||a.estimatedMinutes-b.estimatedMinutes||a.id.localeCompare(b.id));
  return {options,recommendedOptionId:options.find(o=>o.feasible)?.id||null,marketPriceStatus,distanceReason,isSimulated:true};
}
const marketDestination=(district='Pune',state='Maharashtra',label=district)=>({district,state,label});
function ownListing(user,id){
  guard(user,'farmer');
  const listing=get('listings',id);
  own(listing.farmerId,user.id);
  return listing;
}
function profitPreparation(_r,user,b){
  const listing=ownListing(user,b.listingId);
  int(b.quantityKg,'quantity (kg)',1,1000000);
  routeDate(b.deadline);
  const target=b.destination?destinationInput(b.destination):marketDestination('Pune','Maharashtra','Pune APMC');
  const targetRoad=roadLookup(listing,target);
  const hub=get('hubs','sahyadri');
  return async ()=>{
    const [roads,prices]=await Promise.all([
      targetRoad(),
      getMandiPrices({cropName:listing.cropName,state:listing.state},{fixtures:marketFixtures}),
    ]);
    const reported=prices.filter(price=>!price.isSimulated&&price.isStale===false&&price.district);
    const fixtures=prices.filter(price=>price.isSimulated&&price.district);
    // Keep the newest report per market before ranking market prices.
    const latestByMarket=new Map();
    for(const price of reported){
      const key=price.district+'/'+price.marketName;
      if(!latestByMarket.has(key))latestByMarket.set(key,price);
    }
    const uniqueMarkets=[...latestByMarket.values()].sort((a,b)=>b.pricePerKgPaise-a.pricePerKgPaise).slice(0,3);
    const markets=await Promise.all(uniqueMarkets.map(async price=>{
      const destination=marketDestination(price.district,price.state,price.marketName);
      const road=await loadRoadMetrics({origin:listing,destination,hub:{district:hub.district,state:hub.state||'Maharashtra'}});
      return {price,destination,roads:{...road,key:distanceKey(listing,destination)}};
    }));
    return {target,roads,fixtures,markets,cropName:listing.cropName,state:listing.state};
  };
}
route('post','/optimizer/profit',(_r,u,b,prepared)=>{
  const listing=ownListing(u,b.listingId);
  const {target,roads}=prepared;
  const deadline=routeDate(b.deadline);
  const sameCrop=listing.cropName===prepared.cropName&&listing.state===prepared.state;
  const markets=sameCrop?prepared.markets:[];
  const fixtures=sameCrop?prepared.fixtures:[];
  const regional=fixtures.find(price=>price.district.toLowerCase()===target.district.toLowerCase());
  const options=quote(listing,b.quantityKg,target,{
    deadline,roads,prefix:regional?'marketplace-':'',
  });
  for(const [index,{destination,price,roads:marketRoads}] of markets.entries()){
    options.push(...quote(listing,b.quantityKg,destination,{deadline,price,roads:marketRoads,prefix:'mandi-'+index+'-'}));
  }
  for(const [index,price] of fixtures.entries()){
    const destination=marketDestination(price.district,price.state,price.marketName);
    const sameDistrict=price.district.toLowerCase()===listing.district.toLowerCase();
    options.push(...quote(listing,b.quantityKg,destination,{
      deadline,price,directOnly:sameDistrict,prefix:price===regional||sameDistrict?'':'fixture-'+index+'-',
    }));
  }
  return rankedQuote(options,markets.length?'live':fixtures.length?'fixture':'unavailable',roads.reason);
},{prepare:profitPreparation});
route('post','/optimizer/routes',(_r,_u,b,prepared)=>{
  const listing=get('listings',b.listingId);
  const {target,roads}=prepared;
  return rankedQuote(quote(listing,b.quantityKg,target,{roads,deadline:routeDate(b.deadline)}),'notRequested',roads.reason);
},{prepare:(_r,u,b)=>{
  guard(u,'farmer','wholesaler','government');
  const listing=get('listings',b.listingId);
  int(b.quantityKg,'quantity (kg)',1,1000000);
  routeDate(b.deadline);
  const destination=destinationInput(b.destination,undefined,undefined,u.state);
  const target=marketDestination(destination.district,destination.state);
  const lookup=roadLookup(listing,target);
  return async ()=>({target,roads:await lookup()});
}});
function orderView(o,partnerId) {
  const assigned=all('jobs').filter(j=>j.orderId===o.id&&(!partnerId||j.partnerId===partnerId));
  const jobs=assigned.map(j=>jobView(j));
  const inspection=read('inventory',o.id);
  const hubInspection=inspection?{status:inspection.qualityStatus,receivedKg:inspection.quantityKg,expectedQuantityKg:o.quantityKg,inspectionNote:inspection.inspectionNote||'',receivedAt:inspection.receivedAt,reinspectedAt:inspection.reinspectedAt}:null;
  const destination=orderDestination(o);
  if(partnerId&&!assigned.some(j=>['direct','lastMile'].includes(j.type)))destination.label=destination.district;
  return {...o,destinationDistrict:destination.district,jobs,hubInspection,destination,totalPaise:o.grossPaise,buyerRole:get('users',o.buyerId).role,routeType:o.routeQuote?.routeType,settlementStatus:o.settlement?'simulated':'pending',farmer:person(o.farmerId),buyer:person(o.buyerId),ratings:all('reviews').filter(r=>r.orderId===o.id&&(!partnerId||r.reviewerId===partnerId)).map(({reviewerId,recipientId,contextKey})=>({reviewerId,recipientId,contextKey}))};
}
route('get','/orders',(r,u)=>all('orders').filter(o=>participant(o,u.id)&&(!r.query.status||o.status===r.query.status)).map(o=>orderView(o)));
route('get','/orders/:id',(r,u)=>{
  const order=get('orders',r.params.id);
  if(participant(order,u.id))return orderView(order);
  check(all('jobs').some(j=>j.orderId===order.id&&j.partnerId===u.id&&j.status!=='cancelled'),'Access denied.',403);
  return orderView(order,u.id);
});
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
  const destination=destinationInput(b.destination,u.profile.receivingAddress,u.district,u.state);
  const deadline=b.deadline?parseDate(b.deadline,'delivery deadline'):null;
  save('listings',{...l,availableKg:l.availableKg-quantityKg});
  return orderView(create('orders',{listingId:l.id,cropName:l.cropName,batchCode:l.batchCode,farmerId:l.farmerId,buyerId:u.id,
    origin:l.district,originState:l.state,destination:destination.label,destinationDistrict:destination.district,destinationState:destination.state,deadline,quantityKg,pricePerKgPaise:l.pricePerKgPaise,grossPaise:quantityKg*l.pricePerKgPaise,status:'pending',sampleId:b.sampleId||null}));
},{created:true});
function parseDate(value,label){
  const timestamp=Date.parse(value);
  check(Number.isFinite(timestamp)&&timestamp>Date.now(),'Choose a future '+label+'.');
  return new Date(timestamp).toISOString();
}
function pendingFarmerOrder(request,user){
  const order=get('orders',request.params.id);
  own(order.farmerId,user.id);
  state(order.status,'pending');
  return order;
}
function prepareOrderRoutes(request,user){
  const order=pendingFarmerOrder(request,user);
  const destination=orderDestination(order);
  const origin={district:order.origin,state:order.originState||get('listings',order.listingId).state};
  return roadLookup(origin,marketDestination(destination.district,destination.state));
}
function quoteOrder(order,roads){
  const listing=get('listings',order.listingId);
  const destination=orderDestination(order);
  const origin={district:order.origin,state:order.originState||listing.state};
  const target=marketDestination(destination.district,destination.state);
  return rankedQuote(quote({
    ...listing,...origin,pricePerKgPaise:order.pricePerKgPaise,availableKg:order.quantityKg,
  },order.quantityKg,target,{deadline:order.deadline,roads}),'notRequested',roads?.reason);
}
route('get','/orders/:id/route-options',(r,u,_b,roads)=>quoteOrder(pendingFarmerOrder(r,u),roads),{
  prepare:prepareOrderRoutes,
});
function jobView(j,showAddress=true){
  const order=get('orders',j.orderId);
  const buyerDestination=orderDestination(order);
  const originDistrict=j.originDistrict||order.origin;
  const destinationDistrict=j.type==='firstMile'?(j.destinationDistrict||'Pune'):buyerDestination.district;
  const origin=showAddress?j.origin:originDistrict;
  const destination=showAddress?j.destination:destinationDistrict;
  return {...j,origin,originDistrict,destinationDistrict,legType:j.type,pickup:place(origin,originDistrict,j.originState||order.originState),destination:place(destination,destinationDistrict,j.destinationState||(j.type==='firstMile'?'Maharashtra':buyerDestination.state)),partner:j.partnerId?person(j.partnerId):null};
}
function job(o,type,origin,destination,feePaise) {
  const quote=o.routeQuote;
  const hub=quote.hubId?get('hubs',quote.hubId):null;
  const leg=type==='direct'?quote:quote.legs?.[type==='firstMile'?0:1];
  return create('jobs',{
    orderId:o.id,type,origin,destination,feePaise:leg?.feePaise??feePaise,quantityKg:o.quantityKg,
    cropName:o.cropName,batchCode:o.batchCode,status:'available',distanceKm:leg?.distanceKm??quote.distanceKm,
    estimatedMinutes:leg?.estimatedMinutes??quote.estimatedMinutes,distanceSource:leg?.distanceSource||'fixture',
    originDistrict:type==='lastMile'?hub.district:o.origin,originState:type==='lastMile'?hub.state||'Maharashtra':o.originState,
    destinationDistrict:type==='firstMile'?hub.district:o.destinationDistrict,
    destinationState:type==='firstMile'?hub.state||'Maharashtra':o.destinationState,hubId:quote.hubId,
  });
}
for(const action of ['confirm','reject','cancel','complete']){
  route('post','/orders/:id/'+action,(r,u,b,roads)=>{
    const o=get('orders',r.params.id);
    own(['confirm','reject'].includes(action)?o.farmerId:o.buyerId,u.id);
    if(action==='cancel'){
      check(['pending','confirmed'].includes(o.status),'Only orders awaiting pickup can be cancelled.',409);
      for(const j of all('jobs').filter(job=>job.orderId===o.id)){
        check(['available','accepted'].includes(j.status),'This order has already been picked up.',409);
        save('jobs',{...j,status:'cancelled',cancelledAt:now()});
      }
    }else{
      state(o.status,action==='complete'?'delivered':'pending');
    }
    if(action==='confirm'){
      const result=quoteOrder(o,roads);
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
  },action==='confirm'?{prepare:(r,u,b)=>{
    if(b.routeId!==undefined)check(['direct','hub'].includes(b.routeId),'Choose a valid route.');
    return prepareOrderRoutes(r,u);
  }}:{});
}
route('get','/delivery-jobs',(r,u)=>{
  guard(u,'deliveryPartner');
  const mine=r.query.mine==='true';
  return all('jobs')
    .filter(j=>(!r.query.status||j.status===r.query.status)&&(mine?j.partnerId===u.id:j.status==='available'&&j.quantityKg<=(u.profile.capacityKg||0)))
    .map(j=>jobView(j,mine&&j.status!=='cancelled'));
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
route('get','/hub/incoming',(_r,u)=>{manager(u);return all('jobs').filter(j=>j.hubId===u.profile.hubId&&j.type==='firstMile'&&j.status!=='cancelled'&&!read('inventory',j.orderId)).map(j=>jobView(j));});
route('post','/hub/receive',(_r,u,b)=>{
  manager(u);
  const o=get('orders',b.orderId);
  manager(u,o.routeQuote?.hubId);
  const incoming=all('jobs').find(j=>j.orderId===o.id&&j.type==='firstMile');
  check(incoming?.status==='delivered'&&!read('inventory',o.id),'This shipment is not awaiting verification.',409);
  check(['accepted','rejected'].includes(b.qualityStatus),'Select an inspection result.');
  const quantityKg=int(b.quantityKg,'received quantity',0,o.quantityKg);
  check(quantityKg===o.quantityKg||b.qualityStatus==='rejected','A quantity discrepancy requires rejection.');
  const inspectionNote=str(b.inspectionNote,'inspection note',500,true);
  return inventoryView(save('inventory',{id:o.id,orderId:o.id,hubId:o.routeQuote.hubId,cropName:o.cropName,batchCode:o.batchCode,quantityKg,qualityStatus:b.qualityStatus,inspectionNote,receivedAt:now()}));
});
route('post','/hub/reinspect',(_r,u,b)=>{
  manager(u);
  const record=get('inventory',b.orderId);
  manager(u,record.hubId);
  check(record.qualityStatus==='rejected'&&!record.dispatchedAt,'Only blocked inventory can be reinspected.',409);
  const order=get('orders',record.orderId);
  state(order.status,'inTransit');
  const quantityKg=int(b.quantityKg,'received quantity',0,order.quantityKg);
  check(quantityKg===order.quantityKg,'Confirm the full order quantity before clearing the hold.');
  const inspectionNote=str(b.inspectionNote,'reinspection note',500);
  const inspectionHistory=[...(record.inspectionHistory||[]),{
    quantityKg:record.quantityKg,
    qualityStatus:record.qualityStatus,
    inspectionNote:record.inspectionNote||'',
    receivedAt:record.receivedAt,
  }];
  return inventoryView(save('inventory',{...record,quantityKg,qualityStatus:'accepted',inspectionNote,inspectionHistory,reinspectedAt:now()}));
});
route('post','/hub/dispatch',(_r,u,b)=>{
  manager(u);
  const v=get('inventory',b.orderId);manager(u,v.hubId);
  check(v.qualityStatus==='accepted'&&!v.dispatchedAt,'This shipment cannot be dispatched.',409);
  const o=get('orders',v.orderId);
  const incoming=all('jobs').find(j=>j.orderId===o.id&&j.type==='firstMile');
  const outgoing=job(o,'lastMile',get('hubs',v.hubId).name,o.destination,o.routeQuote.transportPaise-incoming.feePaise);
  return {inventory:inventoryView(save('inventory',{...v,dispatchedAt:now()})),job:jobView(outgoing)};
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
  const rejection=u.id===s.farmerId?['requested','farmerId']:['sent','buyerId'];
  const transitions={accepted:['requested','farmerId'],sent:['accepted','farmerId'],approved:['sent','buyerId'],rejected:rejection};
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
  const o=get('orders',b.orderId);
  check(participant(o,u.id)||[o.firstPartnerId,o.lastPartnerId].includes(u.id),'This transaction does not qualify for a review.',403);
  state(o.status,'completed');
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
route('get','/operations/overview',(_r,user)=>{
  check(user.role==='admin','Record not found.',404);
  const accounts=all('users').filter(account=>account.role!=='admin');
  const listings=all('listings');
  const orders=all('orders');
  const orderCounts=Object.fromEntries(
    ['pending','confirmed','inTransit','delivered','completed','cancelled','rejected'].map(
      status=>[status,orders.filter(order=>order.status===status).length],
    ),
  );
  return {
    accounts:accounts.length,
    listings:listings.filter(listing=>listing.status!=='closed').length,
    openOrders:orderCounts.pending+orderCounts.confirmed+orderCounts.inTransit+orderCounts.delivered,
    completedOrders:orderCounts.completed,
    roleCounts:Object.fromEntries(roles.map(role=>[role,accounts.filter(account=>account.role===role).length])),
    orderCounts,
    recentAccounts:accounts.slice(0,10).map(({id,displayName,role,createdAt})=>({id,displayName,role,createdAt})),
    recentOrders:orders.slice(0,10).map(({id,cropName,quantityKg,grossPaise,status,createdAt})=>
      ({id,cropName,quantityKg,grossPaise,status,createdAt})),
  };
});
app.use('/api',(_r,res)=>res.status(404).json({error:{code:'NOT_FOUND',message:'Endpoint not found.'}}));
app.use(express.static(resolve('frontend/dist')));
app.use('/downloads',express.static(resolve('downloads'),{fallthrough:false}));
app.get(/.*/,(_r,res)=>res.sendFile(resolve('frontend/dist/index.html')));
app.use((error,_req,res,_next)=>{
  const status=error.status||500;
  if(status>=500) console.error('AgriProfit API:',error.name,error.code||status);
  const code={400:'VALIDATION_ERROR',401:'UNAUTHENTICATED',403:'FORBIDDEN',404:'NOT_FOUND',409:'CONFLICT'}[status]||'SERVER_ERROR';
  res.status(status).json({error:{code,message:status>=500?'Something went wrong. Please try again.':error.message,fields:error.fields||{}}});
});
export default app;
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const port=process.env.PORT||3000;
  app.listen(port,'0.0.0.0',()=>console.log('AgriProfit listening on port '+port));
}
