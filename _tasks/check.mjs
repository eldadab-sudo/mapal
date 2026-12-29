import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import app from './dist/server/index.js';
const db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0000_tasks.sql','utf8'));
const env={DB:{prepare(query){const st=db.prepare(query);return {bind(...a){return {run:()=>st.run(...a),first:()=>st.get(...a),all:()=>({results:st.all(...a)})}},first:()=>st.get()}}}};
const base='http://127.0.0.1:8341';
function call(id,method,route,origin=base){
 const headers={'Origin':origin,'Content-Type':'application/json'};
 if(id)headers['oai-authenticated-user-id']=id;
 return app.fetch(new Request(base+'/api/tasks',{method,headers,body:route?JSON.stringify({route}):undefined}),env)
}
const r='1-0-0-2-80';
assert.equal((await call('', 'GET')).status,401);
assert.equal((await call('a','POST',r,'https://example.org')).status,403);
assert.equal((await call('a','POST','1-99-0-2-80')).status,400);
assert.deepEqual(await (await call('a','POST',r)).json(),[r]);
assert.deepEqual(await (await call('b','DELETE',r)).json(),[]);
assert.deepEqual(await (await call('a','GET')).json(),[r]);
assert.deepEqual(await (await call('a','DELETE',r)).json(),[]);
console.log('Isolation OK');
createServer(async(req,res)=>{
 let body='';for await(const c of req)body+=c;
 const reply=req.url==='/'?await app.fetch(new Request(base),env):await call('demo',req.method,body?JSON.parse(body).route:null);
 res.writeHead(reply.status,Object.fromEntries(reply.headers));res.end(await reply.text());
}).listen(8341,'127.0.0.1');
