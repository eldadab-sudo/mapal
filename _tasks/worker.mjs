const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
const json=(body,status=200)=>Response.json(body,{status,headers});
export default {async fetch(req,env){
 const url=new URL(req.url);
 if(url.pathname==='/health') {
  try {await env.DB.prepare('SELECT 1 FROM tasks LIMIT 1').first();return json({ready:true})}
  catch{return json({ready:false},503)}
 }
 const owner=req.headers.get('oai-authenticated-user-id');
 if(url.pathname==='/')return new Response(page,{headers:{...headers,'Content-Type':'text/html;charset=utf-8'}});
 if(url.pathname!=='/api/tasks')return json({},404);
 if(!owner)return json({},401);
 const db=env.DB;
 if(req.method!=='GET'){
  if(!['POST','DELETE'].includes(req.method)||req.headers.get('Origin')!==url.origin||req.headers.get('Content-Type')!=='application/json')return json({},403);
  const route=(await req.json().catch(()=>null))?.route;
  if(typeof route!=='string'||!/^([1-9]|1[0-2])-(0|[1-9]\d?)-(0|[1-9]\d?)-[123]-(60|80|100)$/.test(route))return json({},400);
  const [g,s,t]=route.split('-').map(Number);
  if(!catalog[g-1]?.subjects[s]?.topics[t])return json({},400);
  if(req.method==='POST'){
   await db.prepare('INSERT OR IGNORE INTO tasks(owner,route,created) SELECT ?,?,? WHERE (SELECT count(*) FROM tasks WHERE owner=?)<100').bind(owner,route,Date.now(),owner).run();
   if(!await db.prepare('SELECT 1 FROM tasks WHERE owner=? AND route=?').bind(owner,route).first())return json({},409);
  }else await db.prepare('DELETE FROM tasks WHERE owner=? AND route=?').bind(owner,route).run();
 }
 const {results}=await db.prepare('SELECT route FROM tasks WHERE owner=? ORDER BY created DESC LIMIT 100').bind(owner).all();
 return json(results.map(row=>row.route));
}};
