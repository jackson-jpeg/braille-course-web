/**
 * "Mark as spam" (2026-11-30: a handbag advert from "DAvid" sat in Needs your attention as a NEW lead). A spam lead
 * leaves every list and count unless the Spam filter is chosen; a repeat submission from it changes nothing and
 * emails no one.
 */
import { readFileSync } from 'fs';

const src = (f: string) => readFileSync(f, 'utf8');

test('the schema, the type and the admin API know SPAM', () => {
  expect(src('prisma/schema.prisma')).toMatch(/enum LeadStatus \{\s*NEW\s*CONTACTED\s*SPAM/);
  expect(src('components/admin/admin-types.ts')).toMatch(/export type LeadStatus = [^;]*'SPAM'/);
  expect(src('app/api/admin/leads/[id]/route.ts')).toContain("status !== 'SPAM'");
});

test('counts leave spam out: Prospective, "Showing", the funnel; New counts only NEW', () => {
  const tab = src('components/admin/AdminStudentsTab.tsx');
  expect(tab).toContain('Prospective ({realLeads.length})');
  expect(tab).toContain('of {realLeads.length} leads');
  expect(tab).toContain("if (leadFilterStatus === 'all' && l.status === 'SPAM') return false;");
  expect(src('app/api/admin/analytics/route.ts')).toContain("status: { not: 'SPAM' }");
  expect(src('components/admin/AdminDashboard.tsx')).toContain("l.status === 'NEW'");
  expect(src('components/admin/AdminOverviewTab.tsx')).toContain("l.status === 'NEW'");
});

test.each(['app/api/appointment-request/route.ts', 'app/api/waitlist-signup/route.ts'])(
  '%s: a spam address is thanked, and nothing is saved or sent',
  (f) => {
    const s = src(f);
    const guard = s.indexOf("status === 'SPAM') return NextResponse.json({ success: true })");
    expect(guard).toBeGreaterThan(0);
    expect(guard).toBeLessThan(s.indexOf('prisma.lead.upsert'));
  },
);
