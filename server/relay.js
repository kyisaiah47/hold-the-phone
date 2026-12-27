import {Guide} from '../public/flow.js';
import {Repair} from '../public/repair.js';

// One instance per authenticated call. Only feed readings from its paired camera.
// Kept offline until the number and Twilio handshake are available.
export class Relay {
 #flow; #send; #paused=false;
 constructor(send,key){this.#send=send;this.key=key}
 compare(result){if(!this.#paused&&this.#flow instanceof Guide)this.#say(this.#flow.compare(result))}
 #say(token){
  if(token && !this.#paused)this.#send({type:'text',token,last:true,interruptible:true});
 }
 receive(event){
  if(event.type==='setup'&&!this.#flow){
   this.#flow=this.key?new Guide(this.key):new Repair();this.#say(this.#flow.message);return;
  }
  if(!this.#flow)return;
  if(event.type==='interrupt'){
   this.#paused=true;
   this.#flow.input('stop');
  }
  if(event.type==='prompt'&&event.last===true&&typeof event.voicePrompt==='string'){
   this.#paused=false;
   if(this.#flow instanceof Guide && /^match[.!]?$/i.test(event.voicePrompt.trim()))this.#say(this.#flow.compare(null,true));
   else this.#say(this.#flow.input(event.voicePrompt)||this.#flow.message);
  }
 }
 camera(kind,stamp){
  if(!this.#paused && ['detail','dark','unclear'].includes(kind))this.#say(this.#flow?.frame?.(kind,stamp));
 }
 close(){this.#flow=null;this.#paused=true}
}
