import {createClient} from '@/utils/supabase/server';
import {approvedSchema} from '@/lib/validation';
import {randomBytes,createHash} from 'node:crypto';
export async function POST(req:Request){try{
 const body=await req.json();const parsed=approvedSchema.safeParse(body);
 if(!parsed.success)return Response.json({error:'Review all valid fictional instructions before approval'},{status:400});
 if(!process.env.NEXT_PUBLIC_SUPABASE_URL)return Response.json({local:true});
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)return Response.json({error:'Sign in required'},{status:401});
 const p=parsed.data;const token=randomBytes(32).toString('hex');const sid=crypto.randomUUID();
 const snapshot={...p,approved:true,events:[],started:0,simulated:'device',sessionId:sid,revision:0};
 const {error}=await db.rpc('create_demo_plan',{doc:snapshot,sid,token_hash:createHash('sha256').update(token).digest('hex')});if(error)throw error;
 return Response.json({plan:snapshot,token},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'Could not save plan. Check anonymous auth and database migration.'},{status:503})}}
