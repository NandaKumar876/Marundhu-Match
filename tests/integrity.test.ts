import {test,expect} from "vitest";
import {createHmac} from "node:crypto";
import {verifySignature} from "../src/lib/razorpay";
import {preview} from "../src/lib/workspace";
import {readFileSync} from "node:fs";
test("callback bytes and secret must match",()=>{
 const raw='{"event":"test"}';
 const signature=createHmac("sha256","fixture").update(raw).digest("hex");
 expect(verifySignature(raw,signature,"fixture")).toBe(true);
 expect(verifySignature(raw+" ",signature,"fixture")).toBe(false);
 expect(verifySignature(raw,signature,"wrong")).toBe(false);
 expect(verifySignature(raw,"bad","fixture")).toBe(false);
});
test("CSV preview rejects missing and duplicate entries",()=>{
 const csv=readFileSync("public/training.csv","utf8");
 expect(preview(csv)).toHaveLength(2);
 expect(()=>preview(csv.replace("TRAIN-B","train-a"))).toThrow(/Duplicate/);
 expect(()=>preview(csv.replace("Test B",""))).toThrow(/strength/);
});
import {checkPin,hashPin,gatherInput,gatherXml} from "../src/lib/exotel";
test("PIN hashing and gateway contract",async()=>{
 const record=await hashPin("593826");
 expect(await checkPin("593826",record)).toBe(true);
 expect(await checkPin("000000",record)).toBe(false);
 const key="k".repeat(32),time=String(Date.now()),body="CallSid=training&DigitsPressed=1&CallFrom=ignored";
 const signature=createHmac("sha256",key).update(time+"."+body).digest("hex");
 expect(gatherInput(body,time,signature,key)).toEqual({call:"training",digits:"1"});
 expect(()=>gatherInput(body,time,signature,key,Number(time)+61000)).toThrow();
 expect(()=>gatherInput(body+"2",time,signature,key)).toThrow();
 expect(gatherXml("https://example.invalid/input","https://example.invalid/audio?a=2&b=4",1)).toContain("&amp;b=4");
});
