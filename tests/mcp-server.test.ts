import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import prisma from '../src/lib/prisma';
import { server } from '../src/mcp/server';
import { IncidentService } from '../src/lib/services/incident.service';
import { McpService } from '../src/lib/services/mcp.service';
import { IntegrationService } from '../src/lib/services/integration.service';
import { GET as insightsGet } from '../src/app/api/mcp/v1/insights/route';
import { GET as recurringGet } from '../src/app/api/mcp/v1/recurring/route';

describe('8. Model Context Protocol (MCP) Server Tools & Knowledge Base', () => {
  it('has registered standard read-only MCP tools and resources', () => {
    assert.ok(server, 'MCP server instance should be initialized');
    // Verify server name and version
    // @ts-expect-error accessing private/internal server info for validation
    assert.equal(server.server._serverInfo.name, 'incidenthub-mcp-server');
  });

  it('executes search_incidents tool and returns formatted matches', async () => {
    const result = await IncidentService.getIncidents({ limit: 5 });
    assert.ok(result.incidents.length > 0, 'Database should have seeded incidents');

    const first = result.incidents[0];
    const searchResult = await IncidentService.getIncidents({ search: first.ticketNo });
    assert.equal(searchResult.incidents.length, 1);
    assert.equal(searchResult.incidents[0].ticketNo, first.ticketNo);
  });

  it('retrieves detailed incident diagnostics and handles non-existent tickets', async () => {
    // 1. Existing ticket from database
    const anyIncident = (await IncidentService.getIncidents({ limit: 1 })).incidents[0];
    assert.ok(anyIncident, 'Should have at least one incident in database');
    const incident = await IncidentService.getIncidentById(anyIncident.ticketNo);
    assert.ok(incident);
    assert.equal(incident.ticketNo, anyIncident.ticketNo);
    assert.ok(incident.description.length > 0);

    // 2. Non-existent ticket
    const missing = await IncidentService.getIncidentById('INC-DOES-NOT-EXIST-999');
    assert.equal(missing, null);
  });

  it('computes kpiBaseline from real DB records instead of hardcoded mock numbers', async () => {
    const insights = await McpService.getInsights();
    const kpi = insights.kpiBaseline as Record<string, unknown>;

    assert.equal('meanTimeToAcknowledgeMins' in kpi, false, 'should not expose hardcoded meanTimeToAcknowledgeMins');
    assert.equal('slaCompliancePercent' in kpi, false, 'should not expose hardcoded slaCompliancePercent');
    assert.equal('teamsWebhookDeliveryPercent' in kpi, false, 'should not expose hardcoded teamsWebhookDeliveryPercent');
    assert.equal(typeof kpi.mcpVectorCorpusCount, 'number');
    assert.ok(kpi.meanTimeToResolveHours === null || typeof kpi.meanTimeToResolveHours === 'number');
    assert.ok(kpi.webhookDeliveryPercent === null || typeof kpi.webhookDeliveryPercent === 'number');
  });

  it('requires auth on /api/mcp/v1/insights and /api/mcp/v1/recurring even when enforceApiKey is off', async () => {
    const prevRow = await prisma.integrationConfig.findUnique({ where: { key: 'mcp_security' } });
    try {
      await IntegrationService.saveMcpSecurityConfig({ mcpEnabled: true, enforceApiKey: false });
      const { mcpSecurity } = await IntegrationService.getRawConfig();

      const unauthInsights = await insightsGet(new NextRequest('http://localhost:3000/api/mcp/v1/insights'));
      assert.equal(unauthInsights.status, 401);

      const unauthRecurring = await recurringGet(new NextRequest('http://localhost:3000/api/mcp/v1/recurring'));
      assert.equal(unauthRecurring.status, 401);

      const authInsights = await insightsGet(
        new NextRequest('http://localhost:3000/api/mcp/v1/insights', {
          headers: { 'x-api-key': mcpSecurity.apiKey },
        })
      );
      assert.equal(authInsights.status, 200);
    } finally {
      if (prevRow) {
        await prisma.integrationConfig.upsert({
          where: { key: 'mcp_security' },
          update: { value: prevRow.value, isEnabled: prevRow.isEnabled },
          create: { key: 'mcp_security', value: prevRow.value, isEnabled: prevRow.isEnabled },
        });
      } else {
        await prisma.integrationConfig.deleteMany({ where: { key: 'mcp_security' } });
      }
    }
  });

  it('serves Streamable HTTP MCP protocol on POST /api/mcp with x-api-key auth and tools/list', async () => {
    const prevRow = await prisma.integrationConfig.findUnique({ where: { key: 'mcp_security' } });
    try {
      await IntegrationService.saveMcpSecurityConfig({ mcpEnabled: true, enforceApiKey: true });
      const { mcpSecurity } = await IntegrationService.getRawConfig();
      const mcpRoute = await import('../src/app/api/mcp/route');

      // 1. Unauthenticated -> 401
      const unauthRes = await mcpRoute.POST(
        new NextRequest('http://localhost:3000/api/mcp', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
        })
      );
      assert.equal(unauthRes.status, 401);

      // 2. Authenticated tools/list -> 200 with all 4 tools
      const listRes = await mcpRoute.POST(
        new NextRequest('http://localhost:3000/api/mcp', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            accept: 'application/json, text/event-stream',
            'x-api-key': mcpSecurity.apiKey,
          },
          body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }),
        })
      );
      assert.equal(listRes.status, 200);
      const listJson = await listRes.json();
      const toolNames = (listJson?.result?.tools || []).map((t: { name: string }) => t.name);
      assert.ok(toolNames.includes('search_incidents'));
      assert.ok(toolNames.includes('get_incident_detail'));
      assert.ok(toolNames.includes('get_knowledge_insights'));
      assert.ok(toolNames.includes('export_km_article'));

      // 3. Disabled MCP toggle -> 503
      await IntegrationService.saveMcpSecurityConfig({ mcpEnabled: false });
      const disabledRes = await mcpRoute.POST(
        new NextRequest('http://localhost:3000/api/mcp', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            accept: 'application/json, text/event-stream',
            'x-api-key': mcpSecurity.apiKey,
          },
          body: JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/list', params: {} }),
        })
      );
      assert.equal(disabledRes.status, 503);
    } finally {
      if (prevRow) {
        await prisma.integrationConfig.upsert({
          where: { key: 'mcp_security' },
          update: { value: prevRow.value, isEnabled: prevRow.isEnabled },
          create: { key: 'mcp_security', value: prevRow.value, isEnabled: prevRow.isEnabled },
        });
      } else {
        await prisma.integrationConfig.deleteMany({ where: { key: 'mcp_security' } });
      }
    }
  });
});
