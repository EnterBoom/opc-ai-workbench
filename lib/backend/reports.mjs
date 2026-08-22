import crypto from "node:crypto";
import { configuredAIProviders } from "../ai-provider.mjs";
import {
  buildReportDraft,
  reportDueAt,
  reportWindow,
  REPORT_TYPES,
} from "../reporting.mjs";
import {
  buildGrowthTrajectory,
  dailyPlanTaskId,
  formatPlanItems,
  interpretDailyPlan,
  removedPlanTaskIds,
  submittedReportWorkflow,
  validateDailyPlanCandidates,
} from "../role-work-loop.mjs";
import {
  BackendError,
  assertWorkspaceAccess,
  createGrowthRun,
  insertWorkspaceRow,
  readWorkspaceSnapshot,
  supabaseRequest,
  updateWorkspaceRow,
} from "./supabase.mjs";

function uuid(value, label) {
  if (!/^[0-9a-f-]{36}$/i.test(String(value || "")))
    throw new BackendError(`${label} 无效`, 400);
  return value;
}

export async function createWorkReportDraft(
  accessToken,
  workspaceId,
  type,
  options = {},
) {
  if (!REPORT_TYPES.has(type)) throw new BackendError("报告类型无效", 400);
  const access = await assertWorkspaceAccess(
    accessToken,
    workspaceId,
    undefined,
    options,
  );
  const snapshot = await readWorkspaceSnapshot(
    accessToken,
    workspaceId,
    options,
  );
  const window = reportWindow(type);
  const existing = (snapshot.work_reports || []).find(
    (item) =>
      item.user_id === access.user.id &&
      item.report_type === type &&
      item.period_start === window.start &&
      item.period_end === window.end,
  );
  if (existing && ["submitted", "late"].includes(existing.status)) {
    return existing;
  }
  const policy = (snapshot.report_policies || []).find(
    (item) =>
      item.report_type === type &&
      item.enabled &&
      (snapshot.report_policy_members || []).some(
        (member) =>
          member.policy_id === item.id && member.user_id === access.user.id,
      ),
  );
  if (!policy) throw new BackendError("当前账号没有分配该报告策略", 403);
  const settings = snapshot.workspace_ai_settings?.[0] || {};
  const available = configuredAIProviders(options.env || process.env);
  const selected =
    available.find((item) => item.id === settings.provider_id) || available[0];
  const draft = await buildReportDraft({
    snapshot,
    userId: access.user.id,
    type,
    providerId: selected?.id || "",
    model: settings.model || selected?.model || "",
    env: options.env || process.env,
    fetchImpl: options.fetchImpl || fetch,
  });
  const row = {
    id: crypto.randomUUID(),
    workspace_id: workspaceId,
    policy_id: policy.id,
    user_id: access.user.id,
    report_type: type,
    period_start: draft.start,
    period_end: draft.end,
    due_at: reportDueAt(policy, draft.end),
    status: "draft",
    content: draft.content,
    evidence_refs: draft.evidence.map(({ type: evidenceType, id }) => ({
      type: evidenceType,
      id,
    })),
    workflow_state:
      type === "daily_plan"
        ? { phase: "draft_ready", plan_items: draft.planItems || [] }
        : {},
    generated_by: draft.generatedBy,
    updated_at: new Date().toISOString(),
  };
  const result = await supabaseRequest(
    "/rest/v1/work_reports?on_conflict=workspace_id,user_id,report_type,period_start,period_end",
    {
      method: "POST",
      token: accessToken,
      body: row,
      headers: { prefer: "resolution=merge-duplicates,return=representation" },
      ...options,
    },
  );
  return result?.[0] || row;
}

export async function saveWorkReportDraft(
  accessToken,
  workspaceId,
  reportId,
  content,
  options = {},
) {
  const access = await assertWorkspaceAccess(
    accessToken,
    workspaceId,
    undefined,
    options,
  );
  uuid(reportId, "报告 ID");
  const clean = String(content || "").trim().slice(0, 12000);
  if (!clean) throw new BackendError("计划草稿不能为空", 400);
  const current = await supabaseRequest(
    `/rest/v1/work_reports?${new URLSearchParams({
      select: "*",
      id: `eq.${reportId}`,
      workspace_id: `eq.${workspaceId}`,
      user_id: `eq.${access.user.id}`,
      limit: "1",
    })}`,
    { token: accessToken, ...options },
  );
  if (!current?.length) throw new BackendError("计划草稿不存在", 404);
  if (current[0].status !== "draft")
    throw new BackendError("已提交计划只能通过明确的修订操作修改", 409);
  const rows = await supabaseRequest(
    `/rest/v1/work_reports?${new URLSearchParams({
      id: `eq.${reportId}`,
      workspace_id: `eq.${workspaceId}`,
      user_id: `eq.${access.user.id}`,
    })}`,
    {
      method: "PATCH",
      token: accessToken,
      body: {
        content: clean,
        workflow_state: {
          ...(current[0].workflow_state || {}),
          phase: "draft_ready",
          draft_source: "web",
        },
        updated_at: new Date().toISOString(),
      },
      headers: { prefer: "return=representation" },
      ...options,
    },
  );
  return rows?.[0];
}

async function applyDailyPlanItems({
  accessToken,
  workspaceId,
  access,
  report,
  items,
  source,
  revision,
  snapshot,
  requestOptions,
  now = new Date(),
}) {
  const status = now > new Date(report.due_at) ? "late" : "submitted";
  for (const item of items) {
    let task =
      (snapshot.tasks || []).find((candidate) => candidate.id === item.taskId) ||
      (snapshot.tasks || []).find(
        (candidate) =>
          candidate.assignee_id === access.user.id &&
          candidate.status !== "done" &&
          candidate.title === item.title &&
          (item.kind !== "project" || candidate.project_id === item.projectId),
      );
    if (task) {
      await updateWorkspaceRow(
        accessToken,
        "tasks",
        workspaceId,
        task.id,
        {
          planned_date: report.period_end,
          ...(task.status === "inbox" ? { status: "planned" } : {}),
        },
        requestOptions,
      );
    } else {
      const taskRow = {
        id: dailyPlanTaskId({
          workspaceId,
          userId: access.user.id,
          reportId: report.id,
          item,
        }),
        project_id: item.projectId || null,
        title: item.title,
        summary: item.summary || "由已确认的今日计划创建",
        work_type: item.kind,
        kind: "general",
        status: item.kind === "routine" ? "in_progress" : "planned",
        priority: "normal",
        planned_date: report.period_end,
        assignee_id: access.user.id,
        created_by: access.user.id,
      };
      const rows = await insertWorkspaceRow(
        accessToken,
        "tasks",
        workspaceId,
        taskRow,
        { ...requestOptions, onConflict: "id" },
      );
      task = rows?.[0] || taskRow;
      snapshot.tasks.push(task);
    }
    item.taskId = task.id;
    item.matchStatus = "existing_exact";
  }

  if (revision) {
    for (const taskId of removedPlanTaskIds(report, items)) {
      const task = (snapshot.tasks || []).find((item) => item.id === taskId);
      if (
        task &&
        task.work_type !== "routine" &&
        task.planned_date === report.period_end
      ) {
        await updateWorkspaceRow(
          accessToken,
          "tasks",
          workspaceId,
          task.id,
          { planned_date: null },
          requestOptions,
        );
      }
    }
  }

  const workflowState = submittedReportWorkflow(report, items, {
    source,
    now,
    revision,
  });
  const query = new URLSearchParams({
    id: `eq.${report.id}`,
    workspace_id: `eq.${workspaceId}`,
    user_id: `eq.${access.user.id}`,
  });
  const rows = await supabaseRequest(`/rest/v1/work_reports?${query}`, {
    method: "PATCH",
    token: accessToken,
    body: {
      content: formatPlanItems(items),
      workflow_state: workflowState,
      status,
      submitted_at: now.toISOString(),
      updated_at: now.toISOString(),
    },
    headers: { prefer: "return=representation" },
    ...requestOptions,
  });
  try {
    await insertWorkspaceRow(
      accessToken,
      "work_events",
      workspaceId,
      {
        user_id: access.user.id,
        event_type: revision ? "daily_plan_revised" : "daily_plan_submitted",
        from_state: report.status,
        to_state: status,
        payload: {
          report_id: report.id,
          source,
          revision_count: workflowState.revisions?.length || 0,
        },
      },
      requestOptions,
    );
  } catch {}
  try {
    await createGrowthRun(
      accessToken,
      workspaceId,
      buildGrowthTrajectory(
        {
          ...snapshot,
          work_reports: [
            ...(snapshot.work_reports || []),
            { ...report, status },
          ],
        },
        access.user.id,
        now,
      ),
      requestOptions,
    );
  } catch {}
  return rows?.[0];
}

async function savePlanInterpretation({
  accessToken,
  workspaceId,
  access,
  report,
  content,
  interpretation,
  source,
  revision,
  requestOptions,
}) {
  const workflow = {
    ...(report.workflow_state || {}),
    phase: interpretation.items.length
      ? "awaiting_plan_confirmation"
      : "draft_ready",
    semantic_candidates: interpretation.items,
    ignored_segments: interpretation.ignoredSegments || [],
    pending_content: content,
    pending_source: source,
    pending_revision: revision,
    ai_status: interpretation.aiUnavailable ? "unavailable" : "ready",
    semantic_generated_by: interpretation.generatedBy || "rules",
  };
  const rows = await supabaseRequest(
    `/rest/v1/work_reports?${new URLSearchParams({ id: `eq.${report.id}`, workspace_id: `eq.${workspaceId}`, user_id: `eq.${access.user.id}` })}`,
    {
      method: "PATCH",
      token: accessToken,
      body: {
        ...(revision ? {} : { content }),
        workflow_state: workflow,
        updated_at: new Date().toISOString(),
      },
      headers: { prefer: "return=representation" },
      ...requestOptions,
    },
  );
  return {
    ...(rows?.[0] || report),
    confirmation_required: Boolean(interpretation.items.length),
    ai_unavailable: Boolean(interpretation.aiUnavailable),
  };
}

export async function submitWorkReport(
  accessToken,
  workspaceId,
  reportId,
  content,
  options = {},
) {
  const { allowRevision = false, source = "web", ...requestOptions } = options;
  const access = await assertWorkspaceAccess(
    accessToken,
    workspaceId,
    undefined,
    requestOptions,
  );
  uuid(reportId, "报告 ID");
  const clean = String(content || "").trim().slice(0, 12000);
  if (!clean) throw new BackendError("报告内容不能为空", 400);
  const current = await supabaseRequest(
    `/rest/v1/work_reports?${new URLSearchParams({ select: "*", id: `eq.${reportId}`, workspace_id: `eq.${workspaceId}`, user_id: `eq.${access.user.id}`, limit: "1" })}`,
    { token: accessToken, ...requestOptions },
  );
  if (!current?.length)
    throw new BackendError("报告不存在或不属于当前账号", 404);
  const report = current[0];
  const revision = ["submitted", "late"].includes(report.status);
  if (revision && !allowRevision)
    throw new BackendError("计划已经提交；如需修改，请使用修订今日计划", 409);

  if (report.report_type !== "daily_plan") {
    const status = new Date() > new Date(report.due_at) ? "late" : "submitted";
    const rows = await supabaseRequest(
      `/rest/v1/work_reports?${new URLSearchParams({ id: `eq.${report.id}`, workspace_id: `eq.${workspaceId}`, user_id: `eq.${access.user.id}` })}`,
      {
        method: "PATCH",
        token: accessToken,
        body: {
          content: clean,
          status,
          submitted_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        headers: { prefer: "return=representation" },
        ...requestOptions,
      },
    );
    return rows?.[0];
  }

  const snapshot = await readWorkspaceSnapshot(
    accessToken,
    workspaceId,
    requestOptions,
  );
  const settings = snapshot.workspace_ai_settings?.[0] || {};
  const available = configuredAIProviders(requestOptions.env || process.env);
  const selected =
    available.find((item) => item.id === settings.provider_id) || available[0];
  const interpretation = await interpretDailyPlan(clean, {
    projects: snapshot.projects || [],
    tasks: snapshot.tasks || [],
    userId: access.user.id,
    providerId: selected?.id || "",
    model: settings.model || selected?.model || "",
    env: requestOptions.env || process.env,
    fetchImpl: requestOptions.fetchImpl || fetch,
  });
  if (interpretation.errors.length && !interpretation.items.length)
    throw new BackendError(interpretation.errors.join("；"), 400);
  if (
    interpretation.aiUnavailable ||
    interpretation.requiresConfirmation ||
    interpretation.errors.length
  ) {
    return savePlanInterpretation({
      accessToken,
      workspaceId,
      access,
      report,
      content: clean,
      interpretation,
      source,
      revision,
      requestOptions,
    });
  }
  if (!interpretation.items.length)
    throw new BackendError("日报里没有识别到可执行事项", 400);
  return applyDailyPlanItems({
    accessToken,
    workspaceId,
    access,
    report,
    items: interpretation.items,
    source,
    revision,
    snapshot,
    requestOptions,
  });
}

export async function confirmWorkReportPlan(
  accessToken,
  workspaceId,
  reportId,
  candidates,
  options = {},
) {
  const access = await assertWorkspaceAccess(
    accessToken,
    workspaceId,
    undefined,
    options,
  );
  uuid(reportId, "报告 ID");
  const rows = await supabaseRequest(
    `/rest/v1/work_reports?${new URLSearchParams({ select: "*", id: `eq.${reportId}`, workspace_id: `eq.${workspaceId}`, user_id: `eq.${access.user.id}`, limit: "1" })}`,
    { token: accessToken, ...options },
  );
  const report = rows?.[0];
  if (!report) throw new BackendError("报告不存在或不属于当前账号", 404);
  if (report.workflow_state?.phase !== "awaiting_plan_confirmation")
    throw new BackendError("当前没有待确认的今日计划", 409);
  const snapshot = await readWorkspaceSnapshot(accessToken, workspaceId, options);
  const validated = validateDailyPlanCandidates(candidates, {
    projects: snapshot.projects || [],
    tasks: snapshot.tasks || [],
    userId: access.user.id,
  });
  if (validated.errors.length)
    throw new BackendError(validated.errors.join("；"), 400);
  if (!validated.items.length)
    throw new BackendError("至少保留一项今日工作", 400);
  return applyDailyPlanItems({
    accessToken,
    workspaceId,
    access,
    report,
    items: validated.items,
    source: report.workflow_state.pending_source || options.source || "web",
    revision: Boolean(report.workflow_state.pending_revision),
    snapshot,
    requestOptions: options,
  });
}

export async function saveReportPolicy(
  accessToken,
  workspaceId,
  input,
  options = {},
) {
  await assertWorkspaceAccess(accessToken, workspaceId, undefined, options);
  const type = String(input.type || "");
  if (!REPORT_TYPES.has(type)) throw new BackendError("报告类型无效", 400);
  const visibility =
    input.visibility === "restricted" ? "restricted" : "workspace";
  const dueTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(input.dueTime || ""))
    ? input.dueTime
    : "11:00";
  const promptTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(
    String(input.promptTime || ""),
  )
    ? input.promptTime
    : "10:20";
  const followupTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(
    String(input.followupTime || ""),
  )
    ? input.followupTime
    : "10:40";
  const name = String(input.name || "")
    .trim()
    .slice(0, 120);
  if (!name) throw new BackendError("策略名称不能为空", 400);
  if (
    type === "daily_plan" &&
    !(promptTime < followupTime && followupTime < dueTime)
  )
    throw new BackendError("提醒时间必须依次早于截止时间", 400);
  const memberIds = [
    ...new Set(
      (input.memberIds || [])
        .map(String)
        .filter((id) => /^[0-9a-f-]{36}$/i.test(id)),
    ),
  ];
  const viewerIds = [
    ...new Set(
      (input.viewerIds || [])
        .map(String)
        .filter((id) => /^[0-9a-f-]{36}$/i.test(id)),
    ),
  ];
  if (!memberIds.length) throw new BackendError("至少选择一名适用成员", 400);
  const activeWeekdays = [
    ...new Set(
      (input.activeWeekdays || [1, 2, 3, 4, 5, 6, 7])
        .map(Number)
        .filter((day) => day >= 1 && day <= 7),
    ),
  ];
  if (!activeWeekdays.length) throw new BackendError("至少选择一个工作日", 400);
  const result = await supabaseRequest("/rest/v1/rpc/save_report_schedule", {
    method: "POST",
    token: accessToken,
    body: {
      target_workspace: workspaceId,
      schedule_id:
        input.id && /^[0-9a-f-]{36}$/i.test(input.id) ? input.id : null,
      schedule_name: name,
      schedule_report_type: type,
      schedule_due_weekday: input.dueWeekday ? Number(input.dueWeekday) : null,
      schedule_due_time: dueTime,
      schedule_prompt_time: promptTime,
      schedule_followup_time: followupTime,
      schedule_active_weekdays: activeWeekdays,
      schedule_visibility: visibility,
      assigned_users: memberIds,
      viewer_users: viewerIds,
    },
    ...options,
  });
  return {
    id: result,
    workspace_id: workspaceId,
    name,
    report_type: type,
    due_time: dueTime,
    prompt_time: promptTime,
    followup_time: followupTime,
    active_weekdays: activeWeekdays,
    visibility,
  };
}

export async function saveWorkspaceAISettings(
  accessToken,
  workspaceId,
  providerId,
  model,
  options = {},
) {
  const access = await assertWorkspaceAccess(
    accessToken,
    workspaceId,
    ["owner", "admin"],
    options,
  );
  const provider = configuredAIProviders(options.env || process.env).find(
    (item) => item.id === providerId,
  );
  if (!provider) throw new BackendError("所选 AI Provider 未在服务器配置", 400);
  const body = {
    workspace_id: workspaceId,
    provider_id: provider.id,
    model: String(model || provider.model).slice(0, 120),
    updated_by: access.user.id,
    updated_at: new Date().toISOString(),
  };
  const rows = await supabaseRequest(
    "/rest/v1/workspace_ai_settings?on_conflict=workspace_id",
    {
      method: "POST",
      token: accessToken,
      body,
      headers: { prefer: "resolution=merge-duplicates,return=representation" },
      ...options,
    },
  );
  return rows?.[0] || body;
}
