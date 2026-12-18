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
