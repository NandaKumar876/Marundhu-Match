import { PGlite } from "@electric-sql/pglite";
import {readFileSync,readdirSync} from "node:fs";
import assert from "node:assert/strict";

export async function setup(){
 const db=new PGlite();
 await db.exec(`create role service_role; create role authenticated; create role anon; create schema auth;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,is_anonymous boolean default false,deleted_at timestamptz,banned_until timestamptz);
 create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;`);
 for(const file of readdirSync("supabase/pilot").filter(f=>f.endsWith(".sql")).sort())
  await db.exec(readFileSync("supabase/pilot/"+file,"utf8"));
 const ids={};
 for(const name of ["owner","other","staff","visitor","family","pending"]){
  ids[name]=crypto.randomUUID();
  await db.query("insert into auth.users(id,email,email_confirmed_at) values($1,$2,$3)",[ids[name],name+"@example.invalid",name==="pending"?null:new Date()]);
 }
 async function call(who,area,op,payload={}){
  await db.exec("set role authenticated; set test.uid='"+ids[who]+"'");
  try{return (await db.query("select public.pilot_"+area+"($1,$2) as result",[op,payload])).rows[0].result}
  finally{await db.exec("reset role")}
 }
 const identity=(who,op,payload)=>call(who,"identity",op,payload);
 await assert.rejects(identity("pending","list"),/Confirmed/);
 const [{id:branch}]=await identity("owner","create",{name:"Training"});
 assert.deepEqual(await identity("other","list"),[]);
 const invite={branch,email:"staff@example.invalid",position:"pharmacist"};
 await assert.rejects(identity("other","add",invite),/Access denied/);
 await identity("owner","add",invite);
 async function visible(who){
  await db.exec("set role authenticated; set test.uid='"+ids[who]+"'");
  try{return (await db.query("select branch from public.pilot_changes")).rows}
  finally{await db.exec("reset role")}
 }
 assert.deepEqual(await visible("owner"),[{branch}]);
 assert.deepEqual(await visible("other"),[]);
 await identity("owner","suspend",invite);
 assert.deepEqual(await visible("staff"),[]);
 assert.deepEqual(await identity("staff","list"),[]);
 await identity("owner","restore",invite);
 await db.exec("set role authenticated");
 await assert.rejects(db.query("select * from pilot.memberships"),/permission denied/);
 await db.exec("reset role");
 const verify=()=>db.query("insert into pilot.pharmacists values($1,now()+interval '1 day','TEST')",[ids.staff]);
 return {db,branch,call,verify,ids};
}
if(import.meta.main) await (await setup()).db.close();
