import {test} from 'node:test';import assert from 'node:assert/strict';import {approvedSchema} from '../src/lib/validation.ts';
const plan=()=>({id:crypto.randomUUID(),expires:Date.now()+86400000,packs:[{id:crypto.randomUUID(),name:'Demo Alpha',shape:'circle',quantity:1,time:'morning',days:3,reviewed:true}]});
test('reviewed complete fictional plan is accepted',()=>assert.equal(approvedSchema.safeParse(plan()).success,true));
test('missing, unsupported, unreviewed and real medicine instructions are blocked',()=>{for(const patch of [{quantity:0},{time:'weekly'},{days:0},{reviewed:false},{name:'Real medicine'}]){const p=plan();Object.assign(p.packs[0],patch);assert.equal(approvedSchema.safeParse(p).success,false)}});
test('duplicate packets and expired plans are blocked',()=>{const p=plan();p.packs.push({...p.packs[0]});assert.equal(approvedSchema.safeParse(p).success,false);const q=plan();q.expires=0;assert.equal(approvedSchema.safeParse(q).success,false)});
