import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getPublicTrackStage, toPublicTrackedIncident } from '@/lib/track-status';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const MAX_BATCH_TICKETS = 20;

export async function GET(req: NextRequest) {
  try {
    const raw = req.nextUrl.searchParams.get('tickets') || '';
    const ticketNos = Array.from(
      new Set(
        raw
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      )
    ).slice(0, MAX_BATCH_TICKETS);

    if (ticketNos.length === 0) {
      return NextResponse.json(
        { tickets: [] },
        { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
      );
    }

    const rows = await prisma.incident.findMany({
      where: { ticketNo: { in: ticketNos } },
      include: { categoryRel: true },
      orderBy: { createdAt: 'desc' },
    });

    // Active/unresolved tickets first, then resolved/closed; newest first within each group
    rows.sort((a, b) => {
      const aDone = getPublicTrackStage(a.status).isCompletedForUser ? 1 : 0;
      const bDone = getPublicTrackStage(b.status).isCompletedForUser ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      return b.createdAt.getTime() - a.createdAt.getTime();
    });

    return NextResponse.json(
      { tickets: rows.map(toPublicTrackedIncident) },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  } catch (error) {
    console.error('Error batch tracking incidents:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve tracking information' },
      { status: 500 }
    );
  }
}
