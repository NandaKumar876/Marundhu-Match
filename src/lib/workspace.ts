import Papa from "papaparse";
import {z} from "zod";

export async function request<T=unknown>(area:string,op:string,payload:object={}):Promise<T>{
 const r=await fetch("/api/workspace",{method:"POST",headers:{"Content-Type":"application/json"},
  body:JSON.stringify({area,op,payload}),signal:AbortSignal.timeout(15000)});
 const data=await r.json();
 if(!r.ok) throw Error(data.error || "Request failed");
 return data;
}
export type Branch={id:string;name:string;branch:string;position:string};
export type Medicine={id:string;code:string;generic:string;brand?:string;strength:string;form:string;route:string;verified_at?:string;barcode?:string};
export type Batch={id:string;reference:string;version:string;withdrawn?:string};
export type Item={id:string;label:string;symbol:string;quantity:number;slot:string;days:number;food:string;packet:string};
export type Plan={id:string;alias:string;revision:number;items:Item[];approved_at:string|null;expires:string|null;revoked:string|null};
export const symbols:Record<string,string>={circle:"●",triangle:"▲",square:"■",star:"★"};
export const slots:Record<string,string>={morning:"🌅",afternoon:"☀️",night:"🌙"};
const text=z.string().trim().min(1);
const schema=z.object({code:text,generic:text,strength:text,form:text,route:text}).catchall(z.string());
export function preview(csv:string){
 const parsed=Papa.parse<Record<string,string>>(csv,{header:true,skipEmptyLines:"greedy",transform:v=>v.trim()});
 if(parsed.errors.length || !parsed.data.length || parsed.data.length>500) throw Error("Provide 1–500 valid CSV rows.");
 const codes=new Set<string>();
 return parsed.data.map((row,i)=>{
  const result=schema.safeParse(row);
  if(!result.success) throw Error("Missing field at row "+(i+2)+" — "+result.error.issues[0].path.join("."));
  const code=row.code.toLowerCase();
  if(codes.has(code)) throw Error("Duplicate code at row "+(i+2));
  codes.add(code);
  return result.data;
 });
}
