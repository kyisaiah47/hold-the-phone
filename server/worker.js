import {validateRequest} from 'twilio/lib/webhooks/webhooks.js';
import {trial} from './trial.js';
export default {
 async fetch(req,env){
  if(new URL(req.url).pathname!=='/trial')return new Response('Not found',{status:404});
  if(!env.TWILIO_AUTH_TOKEN)return new Response('Trial is off',{status:503});
  const deny=()=>new Response('Rejected',{status:403});
  if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))return deny();
  try{
   const data=await req.clone().formData();
   const params=Object.fromEntries(data);
   if([...data].length!==Object.keys(params).length||!params.CallSid)return deny();
   if(!validateRequest(env.TWILIO_AUTH_TOKEN,req.headers.get('X-Twilio-Signature')||'',req.url,params))return deny();
   return trial(req);
  }catch{return deny()}
 }
}
