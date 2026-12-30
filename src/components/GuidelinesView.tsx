export function GuidelinesView() {
  return (
    <div className="bg-[var(--bg-surface)] px-5 sm:px-7 py-6 space-y-7 min-h-[75vh]">
      <div className="space-y-2 border-b border-[var(--border-subtle)] pb-5">
        <h2 className="text-xl font-semibold text-[var(--text-primary)]">
          Community Guidelines & Privacy Principles
        </h2>
        <p className="text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
          Everyone can observe. Only verified registered users can participate. Everyone remains anonymous in public—while accounts stay accountable for harm.
        </p>
      </div>

      <section className="space-y-2 max-w-2xl">
        <h3 className="text-sm font-semibold text-[var(--accent-ink)]">01. Single-College Scope & Eligibility</h3>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          ss-social serves one central college community with no college switching or inter-college feeds. College email and student ID verification are not required—any valid non-disposable email is eligible. The platform is intended for the college community (18+) and does not verify enrollment or imply official endorsement by the college.
        </p>
      </section>

      <section className="space-y-2 max-w-2xl">
        <h3 className="text-sm font-semibold text-[var(--accent-ink)]">02. Public Anonymity vs. Internal Accountability</h3>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          Other members never see your real name, email address, phone number, or internal account identifier. Regular posts use one persistent generated handle (e.g., SilentFox42). Confessions display as Anonymous Confession with no link to your profile or history, while maintaining internal accountability strictly for safety, moderation, and lawful obligations.
        </p>
      </section>

      <section className="grid sm:grid-cols-2 gap-6 pt-1 max-w-3xl">
        <div className="space-y-2 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] p-4">
          <h3 className="text-sm font-semibold text-[var(--success)]">Allowed Expression</h3>
          <ul className="space-y-1.5 text-sm text-[var(--text-secondary)] list-disc list-inside">
            <li>Criticism of college policies & facilities</li>
            <li>Academic discussions & course feedback</li>
            <li>Unpopular opinions & respectful disagreement</li>
            <li>Personal experiences, memes, & campus polls</li>
          </ul>
        </div>
        <div className="space-y-2 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] p-4">
          <h3 className="text-sm font-semibold text-[var(--danger)]">Strictly Prohibited</h3>
          <ul className="space-y-1.5 text-sm text-[var(--text-secondary)] list-disc list-inside">
            <li>Doxxing or exposing personal information</li>
            <li>Bullying, targeted harassment, or threats</li>
            <li>Hate speech or non-consensual intimate content</li>
            <li>Impersonating staff, students, or moderators</li>
          </ul>
        </div>
      </section>

      <section className="space-y-2 max-w-2xl border-t border-[var(--border-subtle)] pt-5">
        <h3 className="text-sm font-semibold text-[var(--accent-ink)]">03. Unified Interface Patterns</h3>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          ss-social combines familiar interaction patterns into one calm workspace: vertical voting, collapsible 5-level comment threads, and transparent moderation queues (Reddit); streamlined navigation and granular safety controls (Discord); minimal reading rhythm and inline composing (X & Threads); and masked confession separation without public follower counts (Blind).
        </p>
      </section>

      <section className="space-y-2 max-w-2xl border-t border-[var(--border-subtle)] pt-5">
        <h3 className="text-sm font-semibold text-[var(--accent-ink)]">04. Enforcement Ladder & Appeals</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
              <tr>
                <th className="py-2 pr-4 font-medium">Violation</th>
                <th className="py-2 pr-4 font-medium">Initial</th>
                <th className="py-2 font-medium">Repeated / Severe</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)]">
              <tr>
                <td className="py-2.5 pr-4 font-medium text-[var(--text-primary)]">Minor misconduct / Spam</td>
                <td className="py-2.5 pr-4">Warning</td>
                <td className="py-2.5">24h–7d restriction</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-[var(--text-primary)]">Targeted harassment</td>
                <td className="py-2.5 pr-4">Removal & suspension</td>
                <td className="py-2.5">Extended suspension / ban</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-[var(--text-primary)]">Doxxing / Credible threats</td>
                <td className="py-2.5 pr-4">Immediate safety escalation</td>
                <td className="py-2.5">Permanent ban (human review)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
