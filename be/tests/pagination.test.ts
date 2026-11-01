import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pageQuery, pageResult } from '../src/pagination';

test('pagination validates bounded pages, allowed sizes and search text', () => {
  assert.deepEqual(pageQuery.parse({}), {q:'',page:1,pageSize:20,sort:'createdAt',direction:'desc'});
  assert.deepEqual(pageQuery.parse({q:'  Batch  ',page:'2',pageSize:'10'}), {q:'Batch',page:2,pageSize:10,sort:'createdAt',direction:'desc'});
  for(const query of [{page:0},{page:-1},{page:1.5},{pageSize:1000},{q:'x'.repeat(161)}]) assert.equal(pageQuery.safeParse(query).success,false);
  assert.equal(pageResult([],0,1,20).pages,1);
  assert.equal(pageResult([],21,1,20).pages,2);
});
