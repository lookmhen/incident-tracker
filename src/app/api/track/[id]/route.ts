import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { toPublicTrackedIncident } from '@/lib/track-status';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, no-cache, must-revalidate' };

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const cleanId = typeof id === 'string' ? decodeURIComponent(id).trim() : '';
    if (!cleanId || cleanId.length < 3) {
      return NextResponse.json({ error: 'Ticket ID is required (minimum 3 characters)' }, { status: 400 });
    }

    // 1. Exact match by internal ID or exact ticketNo
    const exact = await prisma.incident.findFirst({
      where: { OR: [{ id: cleanId }, { ticketNo: cleanId }] },
      include: { categoryRel: true },
    });
    if (exact) {
      return NextResponse.json(toPublicTrackedIncident(exact), { headers: NO_STORE_HEADERS });
    }

    // 2. Suffix / partial match (sorted newest first; return picker list when ambiguous)
    const padded = cleanId.padStart(4, '0');
    const matches = await prisma.incident.findMany({
      where: {
        OR: [
          { ticketNo: { endsWith: `-${padded}` } },
          { ticketNo: { endsWith: padded } },
          { ticketNo: { contains: cleanId } },
        ],
      },
      include: { categoryRel: true },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    if (matches.length === 0) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    if (matches.length === 1) {
      return NextResponse.json(toPublicTrackedIncident(matches[0]), { headers: NO_STORE_HEADERS });
    }

    return NextResponse.json(
      {
        multiple: true,
        matches: matches.map(toPublicTrackedIncident),
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Error tracking incident:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve tracking information' },
      { status: 500 }
    );
  }
}
