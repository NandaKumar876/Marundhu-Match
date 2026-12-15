import test from 'node:test'
import assert from 'node:assert/strict'
import {learningKey,prompts,requiredPrompts} from '../src/lib/prompts.ts'

const alpha={name:'Demo Alpha',shape:'circle',quantity:1,time:'morning',days:3}
const beta={name:'Demo Beta',shape:'triangle',quantity:2,time:'night',days:3}
test('MM-001 speaks both approved schedules in order',()=>{
 const keys=requiredPrompts([alpha,beta])
 assert.match(prompts[keys[0]],/ஆல்ஃபா.*வட்டம்.*மூன்று நாட்களுக்கு.*காலையில் ஒரு முழு மாத்திரை/)
 assert.match(prompts[keys[1]],/பீட்டா.*முக்கோணம்.*மூன்று நாட்களுக்கு.*இரவில் இரண்டு முழு மாத்திரைகள்/)
})
test('changing only the duration requires a new reviewed clip',()=>{
 const changed=learningKey({...alpha,days:5})
 assert.notEqual(changed,learningKey(alpha))
 assert.match(prompts[changed],/ஐந்து நாட்களுக்கு/)
 assert.equal(prompts[learningKey({...alpha,days:0})],undefined)
})
