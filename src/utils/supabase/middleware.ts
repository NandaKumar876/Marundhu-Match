import {createServerClient} from '@supabase/ssr';
import {NextResponse,type NextRequest} from 'next/server';
export async function updateSession(request:NextRequest){
 let response=NextResponse.next({request});
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key)return response;
 const supabase=createServerClient(url,key,{cookies:{
 getAll(){return request.cookies.getAll()},
 setAll(values){
 values.forEach(({name,value})=>request.cookies.set(name,value));
 response=NextResponse.next({request});
 values.forEach(({name,value,options})=>response.cookies.set(name,value,options));
 response.headers.set('Cache-Control','private, no-store');
 response.headers.set('Pragma','no-cache');
 response.headers.set('Expires','0');
 }
 }});
 try{await supabase.auth.getClaims()}catch{/* Local educational demo remains available if auth is unreachable. */}
 return response;
}
export {updateSession as createClient};
