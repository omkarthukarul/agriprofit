import { AsyncLocalStorage } from 'node:async_hooks';
import { MongoClient } from 'mongodb';

export function mongoStore(uri, databaseName = 'agriprofit') {
  const client = new MongoClient(uri,{maxPoolSize:10,serverSelectionTimeoutMS:6000});
  const context = new AsyncLocalStorage();
  let connected;
  const key = (kind,id) => kind + ':' + id;

  function collections(){
    if(!connected) connected = client.connect().then(async () => {
      const database = client.db(databaseName);
      const records = database.collection('records');
      const revisions = database.collection('revisions');
      await records.createIndex({expiresAt:1},{expireAfterSeconds:0});
      await revisions.updateOne({_id:'platform'},{$setOnInsert:{version:0}},{upsert:true});
      return {records,revisions};
    }).catch(error => {
      connected = undefined;
      throw error;
    });
    return connected;
  }

  async function transaction(work, {write=true,sessionId}={}){
    const {records,revisions}=await collections();
    return client.withSession(session=>session.withTransaction(async()=>{
      if(write) await revisions.updateOne({_id:'platform'},{$inc:{version:1}},{session});
      const rows=await records.find({
        $or:[{kind:{$ne:'sessions'}},...sessionId?[{_id:key('sessions',sessionId)}]:[]]
      },{session}).sort({insertedAt:-1,_id:1}).toArray();
      const state={records:new Map(rows.map(row=>[row._id,row])),changes:new Map()};
      const result=context.run(state,work);
      if(state.changes.size){
        const operations=Array.from(state.changes,([_id,row])=>row
          ? {replaceOne:{filter:{_id},replacement:row,upsert:true}}
          : {deleteOne:{filter:{_id}}});
        await records.bulkWrite(operations,{session});
      }
      return result;
    },{readConcern:{level:'snapshot'},writeConcern:{w:'majority'}}));
  }

  return {
    transaction,
    close:()=>client.close(),
    read(kind,id){return structuredClone(context.getStore().records.get(key(kind,id))?.body);},
    all(kind){
      return Array.from(context.getStore().records.values())
        .filter(row=>row.kind===kind).sort((a,b)=>b.insertedAt-a.insertedAt)
        .map(row=>structuredClone(row.body));
    },
    save(kind,body){
      const {records,changes}=context.getStore();
      const _id=key(kind,body.id);
      const row={_id,kind,body:structuredClone(body),insertedAt:records.get(_id)?.insertedAt||new Date(),
        ...(kind==='sessions'?{expiresAt:new Date(body.expires)}:{})};
      records.set(_id,row);
      changes.set(_id,row);
      return body;
    },
    remove(kind,id){
      const {records,changes}=context.getStore();
      records.delete(key(kind,id));
      changes.set(key(kind,id),null);
    },
  };
}
