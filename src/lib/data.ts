import Dexie,{type Table} from 'dexie';
export type Pack={id:string;name:string;shape:string;quantity:number;time:string;days:number;reviewed?:boolean;source?:string;missing?:string[];reviewRequired?:boolean};
export type Event={id:string;task:string;correct:boolean;attempt:number;at:number;revision?:number};
export type Plan={id:string;packs:Pack[];approved:boolean;events:Event[];started:number;expires:number;simulated:string;sessionId?:string;revision?:number};
class Store extends Dexie{pending!:Table<{id:string;sessionId:string;event:Event},string>;state!:Table<{id:string;plan:Plan},string>;audio!:Table<{id:string;blob:Blob},string>;constructor(){super('marundhu');this.version(1).stores({state:'id',audio:'id'});this.version(2).stores({state:'id',audio:'id',pending:'id'})}}
export const db=new Store();
export function sample(second=false):Plan{return {id:crypto.randomUUID(),approved:false,events:[],started:Date.now(),expires:Date.now()+86400000,simulated:'device',packs:[{id:crypto.randomUUID(),name:'Demo Alpha',shape:'circle',quantity:second?2:1,time:second?'afternoon':'morning',days:3},{id:crypto.randomUUID(),name:'Demo Beta',shape:'triangle',quantity:second?1:2,time:second?'morning':'night',days:3}]}}
export {prompts} from './prompts';
import {prompts} from './prompts';

let active:HTMLAudioElement|undefined;let finish:(()=>void)|undefined;
export function cancelAudio(){active?.pause();active=undefined;finish?.();finish=undefined;if('speechSynthesis'in window)speechSynthesis.cancel()}
export async function speak(key:string){cancelAudio();const cached=await db.audio.get(key);if(cached){await new Promise<void>(resolve=>{const url=URL.createObjectURL(cached.blob);const a=new Audio(url);active=a;const done=()=>{URL.revokeObjectURL(url);resolve()};finish=done;a.onended=done;a.onerror=done;a.play().catch(done)});return}if('speechSynthesis'in window){const voice=speechSynthesis.getVoices().find(v=>v.lang.startsWith('ta'));if(voice&&prompts[key])await new Promise<void>(resolve=>{const u=new SpeechSynthesisUtterance(prompts[key]);u.voice=voice;u.lang='ta-IN';u.onend=()=>resolve();u.onerror=()=>resolve();finish=resolve;speechSynthesis.speak(u)})}}
