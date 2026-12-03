import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

test('five roles, stock reservation, samples, direct and hub delivery, ratings and persistence',async t=>{
  const folder=await mkdtemp(join(tmpdir(),'agriprofit-'));
  const port=3017;
  const url='http://127.0.0.1:'+port+'/api';
  let server;
  async function start(){
    server=spawn(process.execPath,['server/index.js'],{env:{...process.env,PORT:String(port),AGRIPROFIT_DB:join(folder,'test.sqlite'),AGRIPROFIT_DEMO:'1'},stdio:'ignore'});
    for(let i=0;i<60;i++){
      try{if((await fetch(url+'/health')).ok)return;}catch{}
      await wait(50);
    }
    throw new Error('Test API did not start.');
  }
  async function stop(){
    if(server?.exitCode===null&&server.signalCode===null) await new Promise(resolve=>{server.once('exit',resolve);server.kill();});
  }
  t.after(async()=>{await stop();await rm(folder,{recursive:true,force:true});});
  await start();
  async function req(path,token,body,status=200,method=body?'POST':'GET'){
    const res=await fetch(url+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
    const json=await res.json();
    assert.equal(res.status,status,path+' '+JSON.stringify(json));
    return json.data;
  }
  const users={};
  for(const role of ['farmer','wholesaler','deliveryPartner','hubManager','government']){
    const result=await req('/auth/login',null,{email:role.toLowerCase()+'@demo.agriprofit.test',password:'AgriDemo2026!'});
    assert.equal(result.user.role,role);
    users[role]=result.token;
  }
  const {farmer,wholesaler,deliveryPartner,hubManager,government}=users;
  await req('/auth/register',null,{role:'government'},403);
  await req('/analytics/government',wholesaler,undefined,403);
  const updated=await req('/profiles/me',farmer,{role:'government',profile:{farmName:'Updated Demo Farm'}},200,'PATCH');
  assert.equal(updated.role,'farmer');
  assert.equal(updated.profile.farmName,'Updated Demo Farm');
  assert.equal((await req('/profiles/wholesaler',farmer)).profile.receivingAddress,undefined);
  assert.ok((await req('/mandi-prices',farmer)).every(o=>o.isSimulated&&o.source==='demo'));
  const compare=await req('/optimizer/profit',farmer,{listingId:'onion',quantityKg:1000});
  assert.equal(compare.recommendedOptionId,'hub');
  assert.equal(compare.options[0].netPaise,2550000);
  assert.equal(compare.options.find(o=>o.id==='local').netPaise,2350000);
  assert.equal((await req('/optimizer/profit',farmer,{listingId:'onion',quantityKg:10000})).recommendedOptionId,null);
  const listing=await req('/listings',farmer,{cropName:'Okra',category:'Vegetables',batchCode:'QA-101',qualityGrade:'A',availableKg:1000,pricePerKgPaise:3000,district:'Nashik',state:'Maharashtra'},201);
  const sample=await req('/samples',wholesaler,{listingId:listing.id},201);
  for(const [status,token] of [['accepted',farmer],['sent',farmer],['approved',wholesaler]]) await req('/samples/'+sample.id+'/status',token,{status});
  assert.equal((await req('/orders',wholesaler)).length,0);
  const order=await req('/orders',wholesaler,{listingId:listing.id,quantityKg:700,sampleId:sample.id},201);
  await req('/orders',government,{listingId:listing.id,quantityKg:500},409);
  assert.equal((await req('/listings/'+listing.id,farmer)).availableKg,300);
  await req('/orders/'+order.id,government,undefined,403);
  await req('/orders/'+order.id+'/complete',wholesaler,{},409);
  const confirm=await req('/orders/'+order.id+'/confirm',farmer,{routeId:'direct'});
  async function deliver(job){
    const path='/delivery-jobs/'+job.id;
    await req(path+'/accept',deliveryPartner,{});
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
  const hubOrder=await req('/orders',government,{listingId:'onion',quantityKg:1000},201);
  const hubConfirmed=await req('/orders/'+hubOrder.id+'/confirm',farmer,{routeId:'hub'});
  await req('/hub/dispatch',hubManager,{orderId:hubOrder.id},404);
  await deliver(hubConfirmed.jobs[0]);
  await req('/orders/'+hubOrder.id+'/complete',government,{},409);
  await req('/hub/receive',hubManager,{orderId:hubOrder.id,quantityKg:999,qualityStatus:'accepted'},400);
  await req('/hub/receive',hubManager,{orderId:hubOrder.id,quantityKg:1000,qualityStatus:'accepted'});
  const dispatched=await req('/hub/dispatch',hubManager,{orderId:hubOrder.id});
  await req('/hub/dispatch',hubManager,{orderId:hubOrder.id},409);
  await deliver(dispatched.job);
  await req('/orders/'+hubOrder.id+'/complete',government,{});
  const cancelled=await req('/orders',wholesaler,{listingId:listing.id,quantityKg:300},201);
  await req('/orders/'+cancelled.id+'/cancel',wholesaler,{});
  await req('/orders/'+cancelled.id+'/cancel',wholesaler,{},409);
  assert.equal((await req('/listings/'+listing.id,farmer)).availableKg,300);
  await req('/requirements',government,{cropName:'Millet',quantityKg:1200,district:'Pune',deadline:'2099-12-31'},201);
  await stop();await start();
  assert.equal((await req('/orders/'+hubOrder.id,government)).status,'completed');
  assert.equal((await req('/profiles/farmer',wholesaler)).ratingAverage,5);
  assert.equal((await req('/analytics/government',government)).completedOrders,2);
  assert.ok((await req('/requirements',farmer)).some(r=>r.cropName==='Millet'));
});
