import { NextRequest, NextResponse } from 'next/server';
import { McpService } from '@/lib/services/mcp.service';
import { IncidentServiceError } from '@/lib/services/incident-errors';
import { checkApiAccess } from '@/lib/api-guard';

export async function GET(req: NextRequest) {
  const denied = await checkApiAccess(req, { checkMcpEnabled: true, requireAuth: true });
  if (denied) return denied;

  try {
    const { searchParams } = new URL(req.url);
    const clusters = await McpService.detectRecurringCases({
      date: searchParams.get('date') || undefined,
      startDate: searchParams.get('startDate') || undefined,
      endDate: searchParams.get('endDate') || undefined,
    });
    return NextResponse.json({
      timestamp: new Date().toISOString(),
      clusters,
    });
  } catch (error: any) {
    if (error instanceof IncidentServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
