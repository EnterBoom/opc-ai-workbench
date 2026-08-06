export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ status: "ok", service: "opc-ai-workbench", time: new Date().toISOString() });
}
