import { NextResponse } from 'next/server';

export async function GET() {
  const mcpBase = process.env.MCP_INTERNAL_URL ?? 'http://localhost:3021';

  let mcpStatus: 'online' | 'offline' = 'offline';
  let mcpLatency: number | null = null;

  try {
    const start = Date.now();
    const res = await fetch(`${mcpBase}/health`, {
      signal: AbortSignal.timeout(4000),
      cache: 'no-store',
    });
    mcpLatency = Date.now() - start;
    if (res.ok) mcpStatus = 'online';
  } catch {
    mcpStatus = 'offline';
  }

  return NextResponse.json({
    services: {
      app:        { status: 'online',   latency: 1 },
      mcp_server: { status: mcpStatus,  latency: mcpLatency },
    },
    timestamp: new Date().toISOString(),
  });
}
