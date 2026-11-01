import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allocate,catalogSchema,selectionSchema,recipeSchema } from '../src/operations-domain';

test('FIFO ignores expired lots and rejects overselling atomically',()=>{
 const lots=[{id:'old',quantity:'10',cost:'10',expiresAt:'2020-01-01'},{id:'a',quantity:'100',cost:'200',expiresAt:'2099-01-01'},{id:'b',quantity:'100',cost:'400'}];
 assert.deepEqual(allocate(lots,[],'150','2026-11-01'),[{id:'a',quantity:'100',cost:'200.00'},{id:'b',quantity:'50',cost:'200.00'}]);
 assert.throws(()=>allocate(lots,[{id:'a',quantity:'100',cost:'200'}],'101','2026-11-01'),/cukup/);
});
test('cumulative FIFO rounding preserves exact total when exhausted',()=>{
 const lots=[{id:'a',quantity:'3',cost:'1'}];const used=[];
 for(let i=0;i<3;i++)used.push(...allocate(lots,used,'1','2026-11-01'));
 assert.deepEqual(used.map(x=>x.cost),['0.33','0.34','0.33']);
 assert.throws(()=>allocate(lots,used,'1','2026-11-01'));
});
test('strict schemas reject private public fields, fractional counts and duplicate ingredients',()=>{
 assert.equal(selectionSchema.safeParse({mode:'jar',container:'hexa',cookies:['a'],quantity:1.5}).success,false);
 assert.equal(catalogSchema.safeParse({version:'x',cookies:[],jars:[],variants:[],parcels:[],cost:100}).success,false);
 const itemId='12345678-1234-4234-8234-123456789abc';
 assert.equal(recipeSchema.safeParse({cookieId:'a',name:'r',yieldGrams:'100',ingredients:[{itemId,quantity:'1'},{itemId,quantity:'2'}]}).success,false);
});
