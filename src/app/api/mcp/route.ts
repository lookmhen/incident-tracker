import { NextRequest } from 'next/server';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { checkApiAccess } from '@/lib/api-guard';
import { createMcpServer } from '@/mcp/server';

export const dynamic = 'force-dynamic';

async function handleMcpRequest(req: NextRequest): Promise<Response> {
  const denied = await checkApiAccess(req, { checkMcpEnabled: true, requireAuth: true });
  if (denied) return denied;

  const mcpServer = createMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  try {
    await mcpServer.connect(transport);
    return await transport.handleRequest(req);
  } finally {
    await transport.close().catch(() => {});
    await mcpServer.close().catch(() => {});
  }
}

export async function POST(req: NextRequest) {
  return handleMcpRequest(req);
}

export async function GET(req: NextRequest) {
  return handleMcpRequest(req);
}

export async function DELETE(req: NextRequest) {
  return handleMcpRequest(req);
}
