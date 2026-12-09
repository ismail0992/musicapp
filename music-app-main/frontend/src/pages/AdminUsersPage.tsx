import { useMemo, useState } from 'react';
import { MetricCard, MetricRow } from '../components/common/MetricCard';
import { PageIntro } from '../components/common/PageIntro';
import type { Account, Role } from '../features/auth/authTypes';

interface AdminStats { musicCount: number; userCount: number; musicianCount: number; totalStreams: number }

const idOf = (account: Account) => account.id || account._id || '';
const initialsOf = (name: string) => name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

export function AdminUsersPage({ users, stats, onRole, onStatus, onDelete }: { users: Account[]; stats: AdminStats; onRole: (user: Account, role: Role) => void; onStatus: (user: Account) => void; onDelete: (user: Account) => void }) {
  const [query, setQuery] = useState('');
  const [role, setRoleFilter] = useState('all');
  const [status, setStatusFilter] = useState('all');
  const filteredUsers = useMemo(() => users.filter((user) => {
    const matchesQuery = `${user.name} ${user.email}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesQuery && (role === 'all' || user.role === role) && (status === 'all' || (user.status || 'active') === status);
  }), [users, query, role, status]);

  return <section className="page-section"><PageIntro eyebrow="ADMIN / PEOPLE" title="The people behind the play." description="Search accounts and filter by role or access status." /><MetricRow><MetricCard label="TOTAL USERS" value={stats.userCount} /><MetricCard label="MUSICIANS" value={stats.musicianCount} /><MetricCard label="CATALOG SIZE" value={stats.musicCount} /></MetricRow><div className="admin-filters"><label className="field-label">SEARCH ACCOUNTS<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name or email" /></label><label className="field-label">ROLE<select value={role} onChange={(event) => setRoleFilter(event.target.value)}><option value="all">All roles</option><option value="user">Users</option><option value="musician">Musicians</option><option value="admin">Admins</option></select></label><label className="field-label">STATUS<select value={status} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option></select></label><span className="admin-result-count">{filteredUsers.length} of {users.length} accounts</span></div><div className="table-wrap"><table><thead><tr><th>ACCOUNT</th><th>ROLE</th><th>STATUS</th><th>JOINED</th><th /></tr></thead><tbody>{filteredUsers.map((user) => <tr key={idOf(user)}><td><div className="table-title"><span className="avatar tiny">{initialsOf(user.name)}</span><span>{user.name}<small>{user.email}</small></span></div></td><td><select className="inline-select" value={user.role} onChange={(event) => onRole(user, event.target.value as Role)}><option value="user">User</option><option value="musician">Musician</option><option value="admin">Admin</option></select></td><td><button className={user.status === 'suspended' ? 'status-badge suspended' : 'status-badge'} onClick={() => onStatus(user)}>{user.status || 'active'}</button></td><td className="subtle">{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Member'}</td><td><button className="icon-action danger-text" aria-label={`Delete ${user.name}`} onClick={() => onDelete(user)}>×</button></td></tr>)}</tbody></table>{filteredUsers.length === 0 && <p className="admin-empty-result">No accounts match those filters.</p>}</div></section>;
}
