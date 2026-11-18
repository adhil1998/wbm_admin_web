export type Plan = {id:string;period_days:number;is_trial:boolean;name:string;rate_minor:number;currency:string;billing_interval:string;max_contacts:number;active:boolean};
export type Workspace = {id:string;subscription_started_at:string|null;subscription_ends_at:string|null;subscription_plan:string|null;plan_details:Plan|null;name:string;plan:string;max_contacts:number;approved_spend_minor:number;reserved_spend_minor:number;settled_spend_minor:number;currency:string;subscription_status:string;connection_status:string;suspended:boolean;billing_mode:string};
export type User = {username:string;is_platform_admin:boolean;memberships:{role:string;workspace:Workspace}[]};
export type Customer = {id:string;name:string;phone:string;email:string;company:string;tags:string[];consent:string;suppressed:boolean;notes:string;created_at:string};
export type Campaign = {id:string;name:string;template_name:string;body:string;status:string;budget_minor:number;recipient_count:number;created_at:string};
export type Conversation = {id:string;customer:Customer;status:string;updated_at:string};
export type Message = {id:string;body:string;direction:string;status:string;created_at:string};
export type Activity = {id:string;action:string;actor:string;created_at:string};
export type Dashboard = {workspace:Workspace;role:string;metrics:{contacts:number;consented:number;campaigns:number;open_conversations:number};recent_contacts:Customer[];activity:Activity[]};
const base = import.meta.env?.VITE_API_URL || '/api/v1';
const sessionKey = 'wbm.admin.session';
function readSession():string {
  try {return sessionStorage.getItem(sessionKey) || '';} catch {return '';}
}
let token = readSession();
let workspace = '';
export function getSession() {return {token};}
export function setSession(value:string, id:string) {
  token=value;workspace=id;
  try {
    if(value) sessionStorage.setItem(sessionKey,value);
    else sessionStorage.removeItem(sessionKey);
  } catch { /* Keep the current login usable if browser storage is unavailable. */ }
}
export class ApiError extends Error {
  constructor(message:string, public status:number) {super(message);}
}
export async function restoreAdminSession():Promise<User|null> {
  if(!token)return null;
  try {
    const user=await api<User>('/auth/me/');
    if(!user.is_platform_admin)throw new ApiError('Platform administrator access is required.',403);
    return user;
  } catch(error) {
    if(error instanceof ApiError && (error.status===401 || error.status===403))setSession('','');
    throw error;
  }
}
export async function api<T>(path:string, method='GET', body?:unknown):Promise<T> {
  const response = await fetch(`${base}${path}`, {method, headers:{'Content-Type':'application/json', ...(token?{Authorization:`Token ${token}`} : {}), ...(workspace?{'X-Workspace':workspace}:{})}, ...(body===undefined?{}:{body:JSON.stringify(body)})});
  if (!response.ok) {
    const error = await response.json().catch(()=>({detail:'The server could not complete this request.'}));
    throw new ApiError(typeof error.detail==='string'?error.detail:JSON.stringify(error),response.status);
  }
  return response.status===204?undefined as T:response.json();
}
export async function downloadCustomers() {
  const response = await fetch(`${base}/customers/export/`, {headers:{Authorization:`Token ${token}`,'X-Workspace':workspace}});
  if (!response.ok) throw new Error('Export failed. Your role may not permit exporting.');
  const url=URL.createObjectURL(await response.blob());
  const link=document.createElement('a');link.href=url;link.download='customers.csv';link.click();URL.revokeObjectURL(url);
}
