import {useState, type FormEvent} from 'react';
import {type Plan, type Workspace} from './api';
import {WorkspaceReminders} from './WorkspaceReminders';

export type Details = {
  workspace: Workspace & {created_at:string};
  metrics: {contacts:number; consented:number; campaigns:number; open_conversations:number};
  members: {id:string; username:string; email:string; role:string}[];
  subscriptions: {id:string;plan_name:string;rate_minor:number;currency:string;max_contacts:number;started_at:string;ends_at:string|null;closed_at:string|null;close_reason:string}[];
  activity: {id:string; action:string; actor:string|null; created_at:string; detail:unknown}[];
};

export function WorkspaceDetails({details, plans, busy, save, adjustValidity, close}:{details:Details; plans:Plan[]; busy:boolean; save:(data:Record<string,unknown>)=>void; adjustValidity:(data:Record<string,unknown>)=>void; close:()=>void}) {
  const [tab,setTab]=useState<'overview'|'activity'|'reminders'>('overview');
  const w=details.workspace;
  const currentSubscription=details.subscriptions.find(s=>!s.closed_at);
  function localDate(value:string){const date=new Date(value);return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);}
  function changeValidity(event:FormEvent<HTMLFormElement>){
    event.preventDefault();const data=new FormData(event.currentTarget);
    adjustValidity({subscription_id:currentSubscription?.id,ends_at:new Date(String(data.get('ends_at'))).toISOString(),reason:data.get('reason')});
  }
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const form=new FormData(e.currentTarget);
    const data:Record<string,unknown>={...Object.fromEntries(form),suspended:form.get('suspended')==='on'};
    if(data.subscription_plan===w.subscription_plan)delete data.subscription_plan;
    save(data);
  }
  return <section className="panel workspace-details" aria-label="Workspace details">
    <button className="secondary" disabled={busy} onClick={close}>Back to workspaces</button>
    <header className="workspace-heading"><div><h2>{w.name}</h2><p className="workspace-id">{w.id}</p></div><span className="workspace-status">{w.suspended?'Suspended':'Active'}</span></header>
    <nav className="admin-tabs" aria-label="Workspace sections"><button aria-pressed={tab==='overview'} onClick={()=>setTab('overview')}>Overview</button><button aria-pressed={tab==='reminders'} onClick={()=>setTab('reminders')}>Purchases and reminders</button><button aria-pressed={tab==='activity'} onClick={()=>setTab('activity')}>Recent activity</button></nav>
    {tab==='overview'?<><div className="workspace-metrics">
      <div><span>Contacts</span><strong>{details.metrics.contacts} <small>/ {w.max_contacts}</small></strong></div>
      <div><span>Consented contacts</span><strong>{details.metrics.consented}</strong></div>
      <div><span>Campaigns</span><strong>{details.metrics.campaigns}</strong></div>
      <div><span>Open conversations</span><strong>{details.metrics.open_conversations}</strong></div>
    </div>
    <dl className="workspace-meta"><div><dt>Created</dt><dd>{new Date(w.created_at).toLocaleString()}</dd></div><div><dt>Connection</dt><dd>{w.connection_status.replaceAll('_',' ')}</dd></div><div><dt>Billing mode</dt><dd>{w.billing_mode.replaceAll('_',' ')}</dd></div></dl>
    <p>Subscription ends: {w.subscription_ends_at?new Date(w.subscription_ends_at).toLocaleString():'No expiry (Trial)'}</p>
    {w.subscription_plan&&!w.plan_details?.is_trial&&<button className="secondary" disabled={busy||!w.plan_details?.active} onClick={()=>save({subscription_plan:w.subscription_plan})}>Renew plan from today</button>}
    {currentSubscription&&w.subscription_ends_at&&!w.plan_details?.is_trial&&<details className="validity-adjustment"><summary>Adjust subscription validity</summary><form className="admin-form" key={w.subscription_ends_at} onSubmit={changeValidity}><label>New expiry (your local time)<input name="ends_at" type="datetime-local" defaultValue={localDate(w.subscription_ends_at)} required/></label><label>Reason for adjustment<input name="reason" required maxLength={500} placeholder="For example: service credit or corrected end date"/></label><p className="admin-form-note">Extend or shorten the current period to a future date. The plan, price and start date stay unchanged. This change is recorded in the audit log.</p><div className="admin-form-actions"><button className="primary" disabled={busy}>Update validity</button></div></form></details>}
    <h3 className="workspace-section-title">Workspace settings</h3>
    <form className="admin-form" onSubmit={submit} key={JSON.stringify(w)}>
      <label>Workspace name<input name="name" defaultValue={w.name} required maxLength={150}/></label>
      <label>Plan<select name="subscription_plan" defaultValue={w.subscription_plan||''} required><option value="" disabled>Select a plan</option>{plans.filter(p=>p.active||p.id===w.subscription_plan).map(p=><option key={p.id} value={p.id}>{p.name} - {p.currency} {(p.rate_minor/100).toFixed(2)} / {p.billing_interval} - {p.max_contacts} contacts{!p.active?' (inactive)':''}</option>)}</select></label>
      <label>Subscription status<select name="subscription_status" defaultValue={w.subscription_status}>{['trial','active','past_due','cancelled'].map(status=><option key={status} value={status}>{status}</option>)}</select></label>
      <label className="admin-checkbox"><input name="suspended" type="checkbox" defaultChecked={w.suspended}/> Suspended</label>
      <p className="admin-form-note">Assigning a plan applies its contact limit but does not collect payment. Past-due, cancelled or suspended workspaces restrict writes. Lowering the contact limit preserves existing contacts.</p>
      <div className="admin-form-actions"><button className="primary" disabled={busy}>Save changes</button></div>
    </form>
    <h3 className="workspace-section-title">Subscription history (latest 100)</h3>
    <div className="table-wrap"><table><thead><tr><th>Plan / rate</th><th>Contacts</th><th>Started</th><th>Scheduled end</th><th>Status</th></tr></thead><tbody>{details.subscriptions.map(s=><tr key={s.id}><td>{s.plan_name}<br/>{s.currency} {(s.rate_minor/100).toFixed(2)}</td><td>{s.max_contacts}</td><td>{new Date(s.started_at).toLocaleString()}</td><td>{s.ends_at?new Date(s.ends_at).toLocaleString():'No expiry'}</td><td>{s.closed_at?s.close_reason:'Current'}</td></tr>)}</tbody></table></div>
    <h3 className="workspace-section-title">Team ({details.members.length})</h3>
    <div className="table-wrap"><table><thead><tr><th>Username</th><th>Email</th><th>Role</th></tr></thead><tbody>{details.members.map(m=><tr key={m.id}><td>{m.username}</td><td>{m.email}</td><td>{m.role}</td></tr>)}</tbody></table></div>
    {!details.members.length&&<p>No team members.</p>}
    </>:tab==='reminders'?<WorkspaceReminders workspaceId={w.id}/>:<><h3 className="workspace-section-title">Recent activity (latest 50)</h3>
    <div className="workspace-activity-list">{details.activity.length?details.activity.map(event=><div key={event.id} className="workspace-event"><strong>{event.action}</strong><p>{event.actor||'Deleted user'} · {new Date(event.created_at).toLocaleString()}</p><details><summary>Event details</summary><pre>{JSON.stringify(event.detail,null,2)}</pre></details></div>):<p>No activity recorded.</p>}</div></>}
  </section>;
}
