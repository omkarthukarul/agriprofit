import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { MongoClient } from 'mongodb';

const qaMongoUri=process.env.AGRIPROFIT_QA_MONGODB_URI||'';

test('role flows, stock reservations, delivery, ratings and restart persistence ('+(qaMongoUri?'MongoDB':'SQLite')+')',async t=>{
  const folder=await mkdtemp(join(tmpdir(),'agriprofit-'));
  const database='agriprofit_qa_'+randomBytes(12).toString('hex');
  const port=Number(process.env.AGRIPROFIT_QA_PORT)||3017;
  const url='http://127.0.0.1:'+port+'/api';
  const account = {email:'test-operations@example.invalid',password:randomBytes(24).toString('hex')};
  let server;
  async function start(configureAdmin=true){
    let startupErrors='';
    server=spawn(process.execPath,['server/index.js'],{env:{...process.env,MONGODB_URI:qaMongoUri,MONGODB_DB:database,VERCEL:'',DATA_GOV_API_KEY:'',OPENROUTESERVICE_API_KEY:'',PORT:String(port),AGRIPROFIT_DB:join(folder,'test.sqlite'),AGRIPROFIT_DEMO:'1',AGP_ADMIN_EMAIL:configureAdmin?account.email:'',AGP_ADMIN_PASSWORD:configureAdmin?account.password:''},stdio:['ignore','ignore','pipe']});
    server.stderr.on('data',chunk=>{startupErrors=(startupErrors+chunk).slice(-1200);});
    for(let i=0;i<(qaMongoUri?360:60);i++){
      if(server.exitCode!==null)break;
      try{if((await fetch(url+'/health',{signal:AbortSignal.timeout(1000)})).ok)return;}catch{}
      await wait(50);
    }
    throw new Error('Test API did not start. '+startupErrors);
  }
  async function stop(){
    if(server?.exitCode===null&&server.signalCode===null) await new Promise(resolve=>{server.once('exit',resolve);server.kill();});
  }
  t.after(async()=>{
    await stop();
    try{
      if(qaMongoUri){
        const cleanup=new MongoClient(qaMongoUri,{serverSelectionTimeoutMS:6000});
        try{ await cleanup.db(database).dropDatabase(); }finally{ await cleanup.close(); }
      }
    }finally{ await rm(folder,{recursive:true,force:true}); }
  });
  await start();
  async function request(path,token,body,method=body?'POST':'GET'){
    const res=await fetch(url+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
    return {status:res.status,json:await res.json()};
  }
  async function req(path,token,body,status=200,method=body?'POST':'GET'){
    const response=await request(path,token,body,method);
    assert.equal(response.status,status,path+' '+JSON.stringify(response.json));
    return response.json.data;
  }
  const users={};
  for(const role of ['farmer','wholesaler','deliveryPartner','hubManager','government']){
    const result=await req('/auth/login',null,{email:role.toLowerCase()+'@demo.agriprofit.test',password:'AgriDemo2026!'});
    assert.equal(result.user.role,role);
    users[role]=result.token;
  }
  const {farmer,wholesaler,deliveryPartner,hubManager,government}=users;
  await req('/auth/register',null,{role:'government'},403);
  await req('/auth/register',null,{role:'admin'},403);
  await req('/operations/overview',null,undefined,401);
  await req('/operations/overview',farmer,undefined,404);
  await req('/auth/login',null,{...account,password:'wrong-password'},401);
  const admin=await req('/auth/login',null,account);
  assert.equal(admin.user.role,'admin');
  assert.equal(admin.user.passwordHash,undefined);
  const overview=await req('/operations/overview',admin.token);
  assert.equal(overview.accounts,5);
  assert.ok(overview.listings>0);
  assert.ok(overview.recentAccounts.every(user=>!user.email&&!user.passwordHash&&user.role!=='admin'));
  await req('/profiles/'+admin.user.id,farmer,undefined,404);
  await req('/analytics/government',wholesaler,undefined,403);
  const updated=await req('/profiles/me',farmer,{role:'government',profile:{farmName:'Updated Demo Farm',crops:['Okra','Tomato'],farmAreaHectares:3.5}},200,'PATCH');
  assert.equal(updated.role,'farmer');
  assert.equal(updated.profile.farmName,'Updated Demo Farm');
  assert.deepEqual(updated.profile.crops,['Okra','Tomato']);
  assert.equal(updated.profile.farmAreaHectares,3.5);
  assert.equal((await req('/profiles/wholesaler',farmer)).profile.receivingAddress,undefined);
  assert.ok((await req('/mandi-prices',farmer)).every(o=>o.isSimulated&&o.source==='demo'));
  const compare=await req('/optimizer/profit',farmer,{listingId:'onion',quantityKg:1000});
  assert.equal(compare.recommendedOptionId,'hub');
  assert.equal(compare.options[0].netPaise,2550000);
  assert.equal(compare.options.find(o=>o.id==='local').netPaise,2350000);
  assert.equal((await req('/optimizer/profit',farmer,{listingId:'onion',quantityKg:10000})).recommendedOptionId,null);
  const listing=await req('/listings',farmer,{cropName:'Okra',category:'Vegetables',batchCode:'QA-101',qualityGrade:'A',availableKg:1000,pricePerKgPaise:3000,district:'Nashik',state:'Maharashtra',imageUrl:'https://example.com/okra.jpg'},201);
  assert.equal(listing.imageUrl,'https://example.com/okra.jpg');
  assert.deepEqual((await req('/listings?search=QA-101&category=vegetables&district=nashik&minQuantityKg=950',wholesaler)).map(({id})=>id),[listing.id]);
  assert.ok((await req('/listings/districts',wholesaler)).includes('Nashik'));
  const firstSample=await req('/samples',wholesaler,{listingId:listing.id},201);
  await req('/samples/'+firstSample.id+'/status',wholesaler,{status:'rejected'},409);
  await req('/samples/'+firstSample.id+'/status',farmer,{status:'rejected'});
  const sample=await req('/samples',wholesaler,{listingId:listing.id},201);
  for(const [status,token] of [['accepted',farmer],['sent',farmer],['approved',wholesaler]]) await req('/samples/'+sample.id+'/status',token,{status});
  assert.equal((await req('/orders',wholesaler)).length,0);
  const order=await req('/orders',wholesaler,{listingId:listing.id,quantityKg:700,sampleId:sample.id,destination:{label:'Private receiving dock',district:'Pune',state:'Maharashtra'}},201);
  await req('/orders',government,{listingId:listing.id,quantityKg:500},409);
  assert.equal((await req('/listings/'+listing.id,farmer)).availableKg,300);
  await req('/orders/'+order.id,government,undefined,403);
  await req('/orders/'+order.id+'/complete',wholesaler,{},409);
  await req('/orders/'+order.id+'/route-options',wholesaler,undefined,403);
  await req('/listings/'+listing.id,farmer,{pricePerKgPaise:4500},200,'PATCH');
  const preview=await req('/orders/'+order.id+'/route-options',farmer);
  assert.deepEqual(preview.options.map(({id})=>id).sort(),['direct','hub']);
  assert.ok(preview.options.every(option=>option.feasible&&option.grossPaise===700*3000));
  const confirm=await req('/orders/'+order.id+'/confirm',farmer,{routeId:'direct'});
  await req('/orders/'+order.id+'/route-options',farmer,undefined,409);
  const unassigned=await req('/delivery-jobs',deliveryPartner);
  assert.ok(unassigned.some(({id})=>id===confirm.jobs[0].id));
  assert.ok(!JSON.stringify(unassigned).includes('Private receiving dock'));
  async function deliver(job){
    const path='/delivery-jobs/'+job.id;
    const accepted=await req(path+'/accept',deliveryPartner,{});
    if(job.id===confirm.jobs[0].id) assert.equal(accepted.destination.label,'Private receiving dock');
    await req(path+'/accept',deliveryPartner,{},409);
    await req(path+'/status',deliveryPartner,{status:'delivered'},409);
    await req(path+'/status',deliveryPartner,{status:'pickedUp'});
    await req(path+'/status',deliveryPartner,{status:'delivered'});
  }
  await deliver(confirm.jobs[0]);
  assert.equal((await req('/orders/'+order.id+'/complete',wholesaler,{})).settlement.isSimulated,true);
  for(const [token,recipientId,contextKey] of [[farmer,'wholesaler','trade'],[wholesaler,'deliveryPartner','direct'],[deliveryPartner,'farmer','direct']]){
    const body={orderId:order.id,recipientId,contextKey,stars:5};
    await req('/reviews',token,body,201);
    await req('/reviews',token,body,409);
  }
  await req('/reviews',farmer,{orderId:order.id,recipientId:'farmer',contextKey:'trade',stars:5},403);
  await req('/reviews',government,{orderId:order.id,recipientId:'farmer',contextKey:'trade',stars:5},403);
  const hubOrder=await req('/orders',government,{listingId:'onion',quantityKg:1000},201);
  const hubConfirmed=await req('/orders/'+hubOrder.id+'/confirm',farmer,{routeId:'hub'});
  await req('/hub/dispatch',hubManager,{orderId:hubOrder.id},404);
  await deliver(hubConfirmed.jobs[0]);
  await req('/orders/'+hubOrder.id+'/cancel',government,{},409);
  await req('/orders/'+hubOrder.id+'/complete',government,{},409);
  await req('/hub/receive',hubManager,{orderId:hubOrder.id,quantityKg:999,qualityStatus:'accepted'},400);
  const held=await req('/hub/receive',hubManager,{orderId:hubOrder.id,quantityKg:990,qualityStatus:'rejected',inspectionNote:'Short shipment'});
  assert.equal(held.status,'blocked');
  assert.equal((await req('/orders/'+hubOrder.id,government)).hubInspection.receivedKg,990);
  await req('/hub/dispatch',hubManager,{orderId:hubOrder.id},409);
  await req('/hub/reinspect',hubManager,{orderId:hubOrder.id,quantityKg:990,inspectionNote:'Still short'},400);
  const released=await req('/hub/reinspect',hubManager,{orderId:hubOrder.id,quantityKg:1000,inspectionNote:'Remaining stock delivered and checked'});
  assert.equal(released.status,'received');
  assert.equal(released.inspectionHistory.length,1);
  const dispatched=await req('/hub/dispatch',hubManager,{orderId:hubOrder.id});
  await req('/hub/dispatch',hubManager,{orderId:hubOrder.id},409);
  await deliver(dispatched.job);
  await req('/orders/'+hubOrder.id+'/complete',government,{});
  const cancelled=await req('/orders',wholesaler,{listingId:listing.id,quantityKg:300},201);
  await req('/orders/'+cancelled.id+'/cancel',wholesaler,{});
  await req('/orders/'+cancelled.id+'/cancel',wholesaler,{},409);
  assert.equal((await req('/listings/'+listing.id,farmer)).availableKg,300);
  const reservationResults=await Promise.all([
    request('/orders',wholesaler,{listingId:listing.id,quantityKg:200}),
    request('/orders',government,{listingId:listing.id,quantityKg:200}),
  ]);
  assert.deepEqual(reservationResults.map(({status})=>status).sort(),[201,409]);
  const reservation=reservationResults.find(({status})=>status===201).json.data;
  const confirmedReservation=await req('/orders/'+reservation.id+'/confirm',farmer,{routeId:'direct'});
  const secondPartner=await req('/auth/register',null,{role:'deliveryPartner',email:'driver2@example.invalid',password:'SecondDriver2026!',displayName:'Second QA Driver',district:'Pune',state:'Maharashtra'},201);
  await req('/profiles/me',secondPartner.token,{profile:{capacityKg:1000}},200,'PATCH');
  const claimPath='/delivery-jobs/'+confirmedReservation.jobs[0].id+'/accept';
  const claims=await Promise.all([request(claimPath,deliveryPartner,{}),request(claimPath,secondPartner.token,{})]);
  assert.deepEqual(claims.map(({status})=>status).sort(),[200,409]);
  await req('/orders/'+reservation.id+'/cancel',reservation.buyerId==='government'?government:wholesaler,{});
  assert.equal((await req('/listings/'+listing.id,farmer)).availableKg,300);
  await req('/auth/logout',secondPartner.token,{});
  await req('/auth/me',secondPartner.token,undefined,401);
  await req('/requirements',wholesaler,{cropName:'Millet',quantityKg:1200,district:'Pune',deadline:'2099-12-31'},403);
  await req('/requirements',government,{cropName:'Millet',quantityKg:1200,district:'Pune',deadline:'2099-12-31'},201);
  await stop();await start(false);
  const persistedAdmin=await req('/auth/login',null,account);
  assert.equal(persistedAdmin.user.id,admin.user.id);
  assert.equal((await req('/operations/overview',persistedAdmin.token)).completedOrders,2);
  assert.equal((await req('/orders/'+hubOrder.id,government)).status,'completed');
  assert.equal((await req('/profiles/farmer',wholesaler)).ratingAverage,5);
  assert.equal((await req('/analytics/government',government)).completedOrders,2);
  assert.ok((await req('/requirements',farmer)).some(r=>r.cropName==='Millet'));
});
