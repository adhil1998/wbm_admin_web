import {useEffect, useState} from 'react';
import {api} from './api';

type Overview = {
  purchases: number;
  due_today: number;
  overdue: number;
  upcoming: number;
  completed: number;
  templates: {id: string; name: string; validity_months: number | null; validity_days: number | null}[];
};

function validityLabel(template: Overview['templates'][number]) {
  const value = template.validity_days ?? template.validity_months;
  const unit = template.validity_days != null ? 'day' : 'month';
  return `${value} ${unit}${value === 1 ? '' : 's'}`;
}

export function WorkspaceReminders({workspaceId}: {workspaceId: string}) {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    api<Overview>(`/platform/workspaces/${workspaceId}/reminders/`).then(
      result => { if (active) setOverview(result); },
      reason => { if (active) setError(reason instanceof Error ? reason.message : String(reason)); },
    );
    return () => { active = false; };
  }, [workspaceId, reload]);

  if (error) return <div className="alert error" role="alert">
    <p>{error}</p>
    <button className="secondary" onClick={() => {
      setError('');
      setReload(value => value + 1);
    }}>Try again</button>
  </div>;
  if (!overview) return <p role="status">Loading purchases and reminders…</p>;

  return <>
    <div className="workspace-metrics">
      <div><span>Purchases</span><strong>{overview.purchases}</strong></div>
      <div><span>Due today</span><strong>{overview.due_today}</strong></div>
      <div><span>Overdue</span><strong>{overview.overdue}</strong></div>
      <div><span>Upcoming</span><strong>{overview.upcoming}</strong></div>
      <div><span>Completed</span><strong>{overview.completed}</strong></div>
    </div>
    <h3 className="workspace-section-title">Seller reminder templates</h3>
    {overview.templates.length ? <div className="table-wrap">
      <table>
        <thead><tr><th>Name</th><th>Validity</th></tr></thead>
        <tbody>{overview.templates.map(template => <tr key={template.id}>
          <td>{template.name}</td>
          <td>{validityLabel(template)}</td>
        </tr>)}</tbody>
      </table>
    </div> : <p>No templates have been created for this workspace.</p>}
  </>;
}
