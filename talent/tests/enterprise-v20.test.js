const assert=require('node:assert/strict'),C=require('../js/core/enterprise-v20');
assert.deepEqual(C.spaces({roles:['manager','employee'],employeeId:'a',status:'active'}),['manager','employee']);assert.deepEqual(C.spaces({roles:['system_admin'],status:'blocked'}),[]);
assert.deepEqual(C.team([{id:'a'},{id:'b'},{id:'c'},{id:'d'}],{b:'a',c:'b'},'a').map(x=>x.id),['b','c']);
assert.equal(C.gap(5,null),null);assert.equal(C.gap(3,5),-2);assert.equal(C.totals([{planHours:3,factHours:null}]).factHours,null);assert.equal(C.totals([{factHours:0}]).factHours,0);
assert.deepEqual(C.parseCSV('\uFEFFid;name\r\n1;"a;b"\r\n'),[{id:'1',name:'a;b'}]);assert.throws(()=>C.parseCSV('a;b\n1'));console.log('PASS v20 core');
