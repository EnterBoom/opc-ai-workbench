import { notFound, redirect } from "next/navigation";
import { assertTeamIds } from "@/lib/team-collaboration.mjs";

export const dynamic = "force-dynamic";

export default async function ManagementPage({ params }) {
  const workspaceId = String((await params).id || "");
  try { assertTeamIds(workspaceId); } catch { notFound(); }
  redirect(`/?team=${workspaceId}&view=today&perspective=team`);
}
