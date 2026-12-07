import { NextRequest, NextResponse } from 'next/server';
import { isAuthorized } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { allCharges, monthlyRevenue as revenueByMonth } from '@/lib/revenue';

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Revenue by month (last 6 months) from Stripe: succeeded charges less refunds (lib/revenue.ts). It used to
    // count every enrollment at list price.
    let monthlyRevenue: { month: string; amount: number }[] = [];
    try {
      monthlyRevenue = revenueByMonth(await allCharges());
    } catch (err) {
      console.error('Analytics: Stripe charges failed:', (err as Error).message);
    }

    // Enrollment funnel
    const [totalEnrollments, completedCount, leadCount] = await Promise.all([
      prisma.enrollment.count(),
      prisma.enrollment.count({ where: { paymentStatus: 'COMPLETED' } }),
      prisma.lead.count({ where: { deletedAt: null, status: { not: 'SPAM' } } }),
    ]);

    const funnel = {
      signups: leadCount + totalEnrollments,
      enrolled: completedCount,
      completed: 0, // no completion tracking yet
    };

    // School pipeline by status
    const schoolInquiries = await prisma.schoolInquiry.groupBy({
      by: ['status'],
      _count: { status: true },
    });
    const pipeline = schoolInquiries.map((s: { status: string; _count: { status: number } }) => ({
      status: s.status,
      count: s._count.status,
    }));

    // Student progress: count by section
    const sections = await prisma.section.findMany({
      select: {
        label: true,
        enrolledCount: true,
        maxCapacity: true,
      },
    });

    // Game progress summary
    let gameProgressSummary: { totalStudents: number; withProgress: number } | null = null;
    try {
      const gpCount = await prisma.gameProgress.count();
      gameProgressSummary = {
        totalStudents: completedCount,
        withProgress: gpCount,
      };
    } catch {
      // GameProgress model not yet migrated
    }

    return NextResponse.json({
      monthlyRevenue,
      funnel,
      pipeline,
      sections,
      gameProgressSummary,
    });
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json({ error: 'Failed to load analytics' }, { status: 500 });
  }
}
