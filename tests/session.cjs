const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),ts=require('typescript');
const code=ts.transpileModule(fs.readFileSync('src/api.ts','utf8').replace('import.meta.env?.VITE_API_URL','undefined'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const values=new Map();
const storage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
function load(response){const c={exports:{},sessionStorage:storage,fetch:async()=>{if(response instanceof Error)throw response;return response;}};vm.runInNewContext(code,c);return c.exports;}
(async()=>{
 const good={ok:true,status:200,json:async()=>({username:'admin',is_platform_admin:true})};
 let api=load(good);assert.equal(await api.restoreAdminSession(),null);
 api.setSession('saved-token','');api=load(good);assert.equal((await api.restoreAdminSession()).username,'admin');
 api.setSession('','');assert.equal(load(good).getSession().token,'');
 for(const response of [{ok:false,status:401,json:async()=>({detail:'Invalid token'})},{ok:true,status:200,json:async()=>({is_platform_admin:false})}]){
  api=load(response);api.setSession('invalid','');await assert.rejects(api.restoreAdminSession());assert.equal(values.has('wbm.admin.session'),false);
 }
 api=load(new Error('Network unavailable'));api.setSession('retry-token','');await assert.rejects(api.restoreAdminSession());assert.equal(load(good).getSession().token,'retry-token');
 console.log('Admin session checks passed: refresh, logout, revoked token, removed admin access and network retry.');
})().catch(error=>{console.error(error);process.exitCode=1});
