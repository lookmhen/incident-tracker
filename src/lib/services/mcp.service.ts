import prisma from '@/lib/prisma';
import { IncidentAnalyticsService } from './incident-analytics.service';
import { buildCreatedAtFilter, DateFilterQuery } from './incident-shared';

export interface McpContextSchema {
  mcp_resource_uri: string;
  ticketNo: string;
  app_domain: string;
  root_cause: string | null;
  severity: string;
  status: string;
  vectors_ready: boolean;
  clean_text_corpus: string;
  reporter_context: {
    department: string | null;
    reported_at: string;
    closed_at: string | null;
  };
}

export class McpService {
  /**
   * Sanitizes any text string to ensure zero HTML or complex markup for AI vectors
   */
  public static cleanText(input: string): string {
    if (!input) return '';
    return input
      .replace(/<[^>]*>/g, ' ') // Strip HTML tags
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Strip markdown links
      .replace(/[`*#_~]/g, '') // Strip markdown symbols
      .replace(/\s+/g, ' ') // Collapse multiple spaces
      .trim();
  }

  /**
   * Formats an incident into standard Model Context Protocol (MCP) JSON structure
   */
  public static formatMcpContext(incident: any): McpContextSchema {
    const cleanDesc = this.cleanText(incident.description);
    const cleanRes = incident.resolution ? this.cleanText(incident.resolution) : '';
    const combinedCorpus = [
      `Title: ${this.cleanText(incident.title)}`,
      `Description: ${cleanDesc}`,
      cleanRes ? `Resolution: ${cleanRes}` : '',
    ]
      .filter(Boolean)
      .join(' ');

    return {
      mcp_resource_uri: `mcp://incidenthub/incidents/${incident.ticketNo}`,
      ticketNo: incident.ticketNo,
      app_domain: incident.category || 'General',
      root_cause: incident.rootCause || null,
      severity: `P${incident.urgency === 'HIGH' ? '1_CRITICAL' : incident.urgency === 'MEDIUM' ? '2_MODERATE' : '3_NORMAL'}`,
      status: incident.status,
      vectors_ready: true,
      clean_text_corpus: combinedCorpus,
      reporter_context: {
        department: incident.department || null,
        reported_at: incident.createdAt.toISOString(),
        closed_at: incident.closedAt ? incident.closedAt.toISOString() : null,
      },
    };
  }

  /**
   * Aggregates telemetry insights and KPI analytics for MCP callers
   */
  public static async getInsights(dateFilter?: DateFilterQuery) {
    const createdAt = buildCreatedAtFilter(dateFilter);
    const baseWhere = createdAt ? { createdAt } : {};

    const total = await prisma.incident.count({ where: baseWhere });
    const open = await prisma.incident.count({ where: { ...baseWhere, status: 'OPEN' } });
    const inProgress = await prisma.incident.count({ where: { ...baseWhere, status: 'IN_PROGRESS' } });
    const pendingConfirm = await prisma.incident.count({ where: { ...baseWhere, status: 'PENDING_CONFIRM' } });
    const onHold = await prisma.incident.count({ where: { ...baseWhere, status: 'ON_HOLD' } });
    const resolved = await prisma.incident.count({ where: { ...baseWhere, status: 'RESOLVED' } });
    const closed = await prisma.incident.count({ where: { ...baseWhere, status: 'CLOSED' } });
    const critical = await prisma.incident.count({
      where: { ...baseWhere, urgency: 'HIGH', status: { in: ['OPEN', 'IN_PROGRESS', 'PENDING_CONFIRM'] } },
    });

    const [categoryBreakdown, resolvedForMttr, excludedMttrIds, webhookSuccess, webhookFailed] = await Promise.all([
      prisma.incident.groupBy({
        by: ['category'],
        where: baseWhere,
        _count: { id: true },
      }),
      prisma.incident.findMany({
        where: {
          ...baseWhere,
          status: { in: ['RESOLVED', 'CLOSED'] },
          closedAt: { not: null },
        },
        select: { id: true, createdAt: true, closedAt: true },
      }),
      IncidentAnalyticsService.getMttrExcludedIds(),
      prisma.notificationLog.count({
        where: { ...baseWhere, channel: { in: ['TEAMS', 'CUSTOM_API'] }, status: 'SUCCESS' },
      }),
      prisma.notificationLog.count({
        where: { ...baseWhere, channel: { in: ['TEAMS', 'CUSTOM_API'] }, status: 'FAILED' },
      }),
    ]);

    const mttrHoursList = resolvedForMttr
      .filter((r) => !excludedMttrIds.has(r.id))
      .map((r) => (r.closedAt ? (r.closedAt.getTime() - r.createdAt.getTime()) / 3600000 : -1))
      .filter((h) => h >= 0);
    const meanTimeToResolveHours =
      mttrHoursList.length > 0
        ? Math.round((mttrHoursList.reduce((acc, h) => acc + h, 0) / mttrHoursList.length) * 10) / 10
        : null;

    const webhookTotal = webhookSuccess + webhookFailed;
    const webhookDeliveryPercent =
      webhookTotal > 0 ? Math.round((webhookSuccess / webhookTotal) * 1000) / 10 : null;

    return {
      overview: {
        totalIncidents: total,
        activeIncidents: open + inProgress + pendingConfirm,
        onHoldIncidents: onHold,
        criticalP1Blockers: critical,
        resolvedCount: resolved + closed,
        resolutionRatePercent: total > 0 ? Math.round(((resolved + closed) / total) * 100) : 0,
      },
      statusDistribution: {
        open,
        inProgress,
        pendingConfirm,
        resolved,
        closed,
      },
      categoryLoad: categoryBreakdown.map((c) => ({
        category: c.category || 'Uncategorized',
        count: c._count.id,
      })),
      kpiBaseline: {
        meanTimeToResolveHours,
        webhookDeliveryPercent,
        mcpVectorCorpusCount: total,
      },
    };
  }

  /**
   * Groups recurring incident patterns by category directly from database
   */
  public static async detectRecurringCases(dateFilter?: DateFilterQuery) {
    const createdAt = buildCreatedAtFilter(dateFilter);
    const groups = await prisma.incident.groupBy({
      by: ['category'],
      where: createdAt ? { createdAt } : undefined,
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    });

    return groups.map((g) => ({
      pattern: g.category || 'General',
      count: g._count.id,
    }));
  }
}
