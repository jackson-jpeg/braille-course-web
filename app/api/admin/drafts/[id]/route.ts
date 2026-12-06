import { NextRequest, NextResponse } from 'next/server';
import { isNotFound, notFound } from '@/lib/admin-errors';
import { prisma } from '@/lib/prisma';
import { isAuthorized } from '@/lib/admin-auth';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const draft = await prisma.materialDraft.findUnique({ where: { id } });
    if (!draft) {
      return NextResponse.json({ error: 'Draft not found' }, { status: 404 });
    }
    return NextResponse.json({
      draft: {
        ...draft,
        createdAt: draft.createdAt.toISOString(),
        updatedAt: draft.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    if (isNotFound(err)) return notFound();
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    await prisma.materialDraft.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    if (isNotFound(err)) return notFound();
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
