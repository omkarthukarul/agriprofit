import { parseArgs } from 'node:util';

const fields=['role','email','display-name','district','state','hub-id','organization-name','department','receiving-address'];

async function provision(){
  let values;
  try{
    ({values}=parseArgs({options:Object.fromEntries(fields.map(field=>[field,{type:'string'}]))}));
  }catch{
    throw new Error('Pass account metadata as named options and supply the password via standard input.');
  }
  if(!process.env.MONGODB_URI&&!process.env.AGRIPROFIT_DB){
    throw new Error('Set MONGODB_URI or supply an explicit AGRIPROFIT_DB path.');
  }
  if(process.stdin.isTTY){
    throw new Error('Supply the account password via standard input.');
  }
  process.stdin.setEncoding('utf8');
  let password='';
  for await(const chunk of process.stdin){
    password+=chunk;
    if(password.length>512)throw new Error('Password exceeds the input limit.');
  }
  let closeStore;
  try{
    const platform=await import('./index.js');
    closeStore=platform.closeStore;
    const user=await platform.provisionPrivilegedAccount({
      role:values.role,email:values.email,password:password.replace(/\r?\n$/,''),
      displayName:values['display-name'],district:values.district,state:values.state,
      hubId:values['hub-id'],organizationName:values['organization-name'],
      department:values.department,receivingAddress:values['receiving-address'],
    });
    console.log('Created '+user.role+' account '+user.id+'.');
  } catch(error){
    if(error.status&&error.status<500)throw error;
    throw new Error('Could not write to the configured database.');
  } finally{
    await closeStore?.();
  }
}

provision().catch(error=>{
  console.error(error.message);
  process.exitCode=1;
});
