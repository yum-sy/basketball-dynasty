import test from "node:test";
import assert from "node:assert/strict";
import {requests,newRequests,rememberOffice} from "../src/office-inbox.js";

test("holding a request does not discard it or announce it again at the next result",()=>{
  let cache;
  const storage={localStorage:{getItem:()=>cache,setItem:(_,data)=>{cache=data;}}};
  const s={team:"ATL",season:2020,event:{kind:"sponsor"},history:[{}]};
  const old=requests(s,null,{kind:"rest",identityId:"guard"});
  rememberOffice(s,old,storage);
  const next={...s,history:[{},{}]};
  assert.deepEqual(newRequests(next,old,storage),[]);
  const rows=requests(next,{kind:"film"},{kind:"rest",identityId:"center"});
  assert.equal(newRequests(next,rows,storage).length,2);
  assert.equal(requests(next,{response:"talk"},{response:"trust"}).length,1);
  assert.equal(next.event.kind,"sponsor");
  assert.deepEqual(newRequests({...next,season:2021},old,storage),old);
  assert.deepEqual(newRequests(next,old,{}),old);
});
