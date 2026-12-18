"use client";
import {useState,useEffect} from "react";
import {request,symbols,type Plan} from "@/lib/workspace";
export default function Family(){
 const [plans,set]=useState<Plan[]>([]);
 const [message,show]=useState("Checking access…");
 useEffect(()=>{
  let live=true;
  function hide(){set([]);show("Connect to check access.")}
  async function refresh(){
   if(!navigator.onLine||document.hidden){hide();return}
   try{
    const list=await request<Plan[]>("family","shared");
    if(live&&navigator.onLine&&!document.hidden){set(list);show(list.length?"Read only":"No current shares.")}
   }catch{if(live){set([]);show("Sign in and check your connection.")}}
  }
  void refresh();
  const timer=setInterval(refresh,5000);
  window.addEventListener("offline",hide);
  document.addEventListener("visibilitychange",refresh);
  return ()=>{live=false;clearInterval(timer);window.removeEventListener("offline",hide);document.removeEventListener("visibilitychange",refresh)}
 },[]);
 return <main className="max-w-lg mx-auto p-6"><a href="/workspace" className="button">Sign in</a><h1>Shared schedules</h1><p>Training only · {message}</p>
 {plans.map(p=><section key={p.id} className="bg-white rounded-xl p-5 my-5">
 <h2>Access until {new Date(p.expires!).toLocaleString()}</h2>
 {p.items.map(i=><p key={i.id}>{symbols[i.symbol]} {i.label} · {i.quantity} whole tablet(s) every {i.slot}, {i.food}, {i.days} day(s) from approval</p>)}</section>)}</main>
}
