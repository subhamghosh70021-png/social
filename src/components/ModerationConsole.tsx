import { useState } from 'react';
import { AlertOctagon, CheckCircle2, FileWarning, Scale, ShieldCheck } from 'lucide-react';
import { AppealItem, AuditLogItem, ReportItem, ReportStatus, UserRole, formatRelativeTime } from '../types';

interface ModerationConsoleProps {
  role: UserRole;
  reports: ReportItem[];
  appeals: AppealItem[];
  auditLogs: AuditLogItem[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onActionReport: (
    report: ReportItem,
    nextStatus: ReportStatus,
    resolutionAction: string,
    note: string,
    removeTarget: boolean
  ) => Promise<void>;
}

export function ModerationConsole({
  role,
  reports,
  appeals,
  auditLogs,
  loading,
  onRefresh,
  onActionReport,
}: ModerationConsoleProps) {
  const [tab, setTab] = useState<'queue' | 'appeals' | 'audit'>('queue');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'critical' | 'high' | 'normal' | 'low'>('all');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const pendingCount = reports.filter((r) => r.status === 'pending' || r.status === 'escalated').length;
  const criticalCount = reports.filter((r) => r.priority === 'critical' && r.status !== 'resolved' && r.status !== 'dismissed').length;
  const resolvedCount = reports.filter((r) => r.status === 'resolved' || r.status === 'dismissed').length;

  const visibleReports = reports.filter((r) => priorityFilter === 'all' || r.priority === priorityFilter);

  const handleAction = async (
    rep: ReportItem,
    nextStatus: ReportStatus,
    resolutionAction: string,
    removeTarget: boolean
  ) => {
    setBusyId(rep.id);
    try {
      await onActionReport(rep, nextStatus, resolutionAction, notes[rep.id] || '', removeTarget);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bg-[var(--bg-surface)] min-h-[75vh]">
      <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Moderation Console</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Role: <span className="capitalize font-medium text-[var(--text-secondary)]">{role.replace('_', ' ')}</span> · Human review required for serious penalties
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="px-3.5 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold transition-colors"
        >
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]/50">
        {[
          { label: 'Pending reports', value: pendingCount, tone: 'text-[var(--text-primary)]' },
          { label: 'Critical priority', value: criticalCount, tone: criticalCount > 0 ? 'text-[var(--danger)]' : 'text-[var(--text-primary)]' },
          { label: 'Open appeals', value: appeals.filter((a) => a.status === 'pending').length, tone: 'text-[var(--accent-ink)]' },
          { label: 'Resolved total', value: resolvedCount, tone: 'text-[var(--success)]' },
        ].map((stat) => (
          <div key={stat.label} className="px-5 py-3.5">
            <p className="text-[11px] text-[var(--text-muted)]">{stat.label}</p>
            <p className={`text-xl font-mono font-semibold tabular-nums mt-0.5 ${stat.tone}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="px-5 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 flex-wrap">
        <div className="inline-flex items-center p-1 rounded-lg bg-[var(--bg-surface-alt)]">
          {(
            [
              { id: 'queue', label: 'Report queue', icon: FileWarning },
              { id: 'appeals', label: 'Appeals', icon: Scale },
              { id: 'audit', label: 'Audit log', icon: ShieldCheck },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-ink)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === 'queue' && (
          <div className="flex items-center gap-1">
            {(['all', 'critical', 'high', 'normal', 'low'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriorityFilter(p)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-colors ${
                  priorityFilter === p
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-alt)]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="divide-y divide-[var(--border-subtle)]">
        {loading ? (
          <div className="py-12 text-center text-xs text-[var(--text-muted)]">Loading moderation records…</div>
        ) : tab === 'queue' ? (
          visibleReports.length === 0 ? (
            <div className="py-14 text-center space-y-1.5 px-4">
              <CheckCircle2 className="w-6 h-6 text-[var(--success)] mx-auto" />
              <p className="text-sm font-medium text-[var(--text-primary)]">Queue is clear</p>
              <p className="text-xs text-[var(--text-muted)]">
                No reports match this priority filter right now.
              </p>
            </div>
          ) : (
            visibleReports.map((rep) => {
              const isTerminal = rep.status === 'resolved' || rep.status === 'dismissed';
              return (
                <div key={rep.id} className="px-5 py-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-[var(--text-muted)]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`font-semibold capitalize ${
                          rep.priority === 'critical'
                            ? 'text-[var(--danger)]'
                            : rep.priority === 'high'
                              ? 'text-[var(--warning)]'
                              : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {rep.priority} priority
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[var(--text-primary)]">{rep.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{rep.targetType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatRelativeTime(rep.createdAt)}</span>
                    </div>
                    <span className="font-mono text-[11px] capitalize text-[var(--text-secondary)]">
                      Status: {rep.status}
                    </span>
                  </div>

                  <p className="text-sm text-[var(--text-primary)] bg-[var(--bg-surface-alt)] rounded-lg px-3 py-2 border border-[var(--border-subtle)]">
                    {rep.targetExcerpt || 'No excerpt available'}
                  </p>

                  {rep.details && (
                    <p className="text-xs text-[var(--text-secondary)]">
                      Reporter note: {rep.details}
                    </p>
                  )}

                  {!isTerminal ? (
                    <div className="space-y-2 pt-1">
                      <input
                        type="text"
                        value={notes[rep.id] || ''}
                        onChange={(e) => setNotes((prev) => ({ ...prev, [rep.id]: e.target.value }))}
                        placeholder="Internal case note (never shared with reported user)…"
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                      />
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          disabled={busyId === rep.id}
                          onClick={() => handleAction(rep, 'dismissed', 'Dismissed — no violation', false)}
                          className="px-3 py-1.5 rounded-lg border border-[var(--border-strong)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)]"
                        >
                          Dismiss
                        </button>
                        <button
                          type="button"
                          disabled={busyId === rep.id}
                          onClick={() => handleAction(rep, 'escalated', 'Escalated to senior moderator', false)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--warning)]/40 text-xs font-medium text-[var(--warning)] hover:bg-[var(--bg-surface-alt)]"
                        >
                          <AlertOctagon className="w-3.5 h-3.5" />
                          Escalate
                        </button>
                        <button
                          type="button"
                          disabled={busyId === rep.id}
                          onClick={() => handleAction(rep, 'resolved', 'Content removed & warned', true)}
                          className="px-3 py-1.5 rounded-lg bg-[#AD1F1A] dark:bg-[#FF6B6B] text-white dark:text-[#100E0E] text-xs font-semibold hover:opacity-90"
                        >
                          Remove content
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--text-muted)]">
                      Resolution: <span className="font-medium text-[var(--text-primary)]">{rep.resolutionAction || rep.status}</span>
                      {rep.moderatorNote && ` — ${rep.moderatorNote}`}
                    </p>
                  )}
                </div>
              );
            })
          )
        ) : tab === 'appeals' ? (
          appeals.length === 0 ? (
            <div className="py-14 text-center text-xs text-[var(--text-muted)]">
              No moderation appeals submitted yet.
            </div>
          ) : (
            appeals.map((a) => (
              <div key={a.id} className="px-5 py-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span className="font-mono">Action ID: {a.actionId}</span>
                  <span className="capitalize font-medium text-[var(--accent-ink)]">{a.status}</span>
                </div>
                <p className="text-sm text-[var(--text-primary)]">{a.reason}</p>
                <p className="text-[11px] font-mono text-[var(--text-muted)]">Submitted {formatRelativeTime(a.createdAt)} ago</p>
              </div>
            ))
          )
        ) : auditLogs.length === 0 ? (
          <div className="py-14 text-center text-xs text-[var(--text-muted)]">
            Audit trail records appear here whenever moderation actions are executed.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <tr>
                  <th className="py-2.5 px-5 font-medium">Action</th>
                  <th className="py-2.5 px-3 font-medium">Target</th>
                  <th className="py-2.5 px-3 font-medium">Transition</th>
                  <th className="py-2.5 px-3 font-medium">Role</th>
                  <th className="py-2.5 px-5 font-medium text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[var(--bg-hover)]">
                    <td className="py-2.5 px-5 font-medium text-[var(--text-primary)]">{log.action}</td>
                    <td className="py-2.5 px-3 font-mono text-[var(--text-muted)]">{log.targetType}/{log.targetId.slice(0, 12)}</td>
                    <td className="py-2.5 px-3 text-[var(--text-secondary)]">{log.previousState} → {log.newState}</td>
                    <td className="py-2.5 px-3 capitalize text-[var(--text-muted)]">{log.actorRole.replace('_', ' ')}</td>
                    <td className="py-2.5 px-5 font-mono tabular-nums text-right text-[var(--text-muted)]">{formatRelativeTime(log.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
