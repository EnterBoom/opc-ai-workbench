import http from "node:http";

const port = Number(process.argv[2] || 54329);
const workspaceId = "11111111-1111-4111-8111-111111111111";
const ownerId = "22222222-2222-4222-8222-222222222222";
const memberId = "33333333-3333-4333-8333-333333333333";
const departmentId = "44444444-4444-4444-8444-444444444444";
const projectId = "55555555-5555-4555-8555-555555555555";
const ownerTaskId = "66666666-6666-4666-8666-666666666666";
const memberTaskId = "77777777-7777-4777-8777-777777777777";
const policyId = "88888888-8888-4888-8888-888888888888";

const today = process.env.OPC_VISUAL_FIXTURE_DATE || new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

const workspace = {
  id: workspaceId,
  name: "浏览器回归团队",
  kind: "team",
  owner_id: ownerId,
  created_at: `${today}T01:00:00.000Z`,
};

const users = {
  "token-owner": {
    id: ownerId,
    email: "owner@example.test",
    app_metadata: { must_change_password: false },
    user_metadata: { display_name: "回归负责人" },
  },
  "token-member": {
    id: memberId,
    email: "member@example.test",
    app_metadata: { must_change_password: false },
    user_metadata: { display_name: "回归成员" },
  },
};

const members = [
  {
    workspace_id: workspaceId,
    user_id: ownerId,
    role: "owner",
    business_role: "employee",
    department_id: departmentId,
    manager_id: null,
    position_title: "负责人",
    active: true,
    created_at: `${today}T01:00:00.000Z`,
    profiles: { email: "owner@example.test", display_name: "回归负责人" },
  },
  {
    workspace_id: workspaceId,
    user_id: memberId,
    role: "member",
    business_role: "employee",
    department_id: departmentId,
    manager_id: ownerId,
    position_title: "内容运营",
    active: true,
    created_at: `${today}T01:05:00.000Z`,
    profiles: { email: "member@example.test", display_name: "回归成员" },
  },
];

const tables = {
  departments: [{
    id: departmentId,
    workspace_id: workspaceId,
    name: "内容部",
    leader_id: ownerId,
    parent_id: null,
    created_at: `${today}T01:10:00.000Z`,
  }],
  projects: [{
    id: projectId,
    workspace_id: workspaceId,
    name: "稳定性一期",
    goal: "建立核心生产 UI 回归保护",
    status: "active",
    owner_id: ownerId,
    department_id: departmentId,
    current_stage: "浏览器回归",
    next_action: "完成三档 viewport 验收",
    start_date: today,
    deadline: today,
    created_at: `${today}T01:20:00.000Z`,
    updated_at: `${today}T01:20:00.000Z`,
  }],
  tasks: [
    {
      id: ownerTaskId,
      workspace_id: workspaceId,
      project_id: projectId,
      title: "确认本周交付方案",
      summary: "核对核心页面、角色入口和回归结果",
      status: "planned",
      priority: "high",
      assignee_id: ownerId,
      created_by: ownerId,
      waiting_on_user_id: memberId,
      work_type: "project",
      planned_date: today,
      start_date: today,
      end_date: today,
      result_status: "pending",
      blocker: "",
      created_at: `${today}T02:00:00.000Z`,
      updated_at: `${today}T02:00:00.000Z`,
    },
    {
      id: memberTaskId,
      workspace_id: workspaceId,
      project_id: null,
      title: "整理客户反馈",
      summary: "汇总今天收到的真实问题",
      status: "in_progress",
      priority: "normal",
      assignee_id: memberId,
      created_by: ownerId,
      waiting_on_user_id: null,
      work_type: "adhoc",
      planned_date: today,
      start_date: today,
      end_date: today,
      result_status: "pending",
      blocker: "",
      created_at: `${today}T02:10:00.000Z`,
      updated_at: `${today}T02:10:00.000Z`,
    },
  ],
  task_collaborators: [{
    id: "99999999-9999-4999-8999-999999999999",
    workspace_id: workspaceId,
    task_id: ownerTaskId,
    user_id: memberId,
    created_at: `${today}T02:15:00.000Z`,
  }],
  task_metrics: [],
  task_checklist: [],
  task_dependencies: [],
  comments: [],
  notifications: [],
  knowledge_items: [{
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    workspace_id: workspaceId,
    owner_user_id: ownerId,
    visibility: "team",
    title: "回归验收说明",
    status: "confirmed",
  }],
  work_events: [{
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    workspace_id: workspaceId,
    user_id: ownerId,
    work_item_id: ownerTaskId,
    project_id: projectId,
    event_type: "task_created",
    from_state: "",
    to_state: "planned",
    created_at: `${today}T02:00:00.000Z`,
  }],
  work_results: [{
    id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    workspace_id: workspaceId,
    work_item_id: ownerTaskId,
    user_id: ownerId,
    summary: "已建立首轮验收基线",
    issues: "",
    next_action: "执行三档浏览器测试",
    submitted_at: `${today}T03:00:00.000Z`,
    created_at: `${today}T03:00:00.000Z`,
  }],
  project_members: [{
    id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
    workspace_id: workspaceId,
    project_id: projectId,
    user_id: memberId,
    project_role: "member",
    created_at: `${today}T01:30:00.000Z`,
  }],
  project_milestones: [],
  project_risks: [],
  project_decisions: [],
  assistant_runs: [{
    id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
    workspace_id: workspaceId,
    task_id: ownerTaskId,
    run_type: "growth",
    subject_user_id: ownerId,
    status: "accepted",
    summary: "继续用真实证据收口每日工作。",
    artifact: { evidenceRefs: [ownerTaskId] },
    created_at: `${today}T03:10:00.000Z`,
    completed_at: `${today}T03:12:00.000Z`,
  }],
  work_records: [],
  project_modules: [],
  report_policies: [{
    id: policyId,
    workspace_id: workspaceId,
    name: "全员晨间工作计划",
    report_type: "daily_plan",
    visibility: "workspace",
    active_weekdays: [1, 2, 3, 4, 5, 6, 7],
    prompt_time: "10:20:00",
    followup_time: "10:40:00",
    due_time: "11:00:00",
    due_weekday: null,
    reminder_minutes: 20,
    created_at: `${today}T01:40:00.000Z`,
  }],
  report_policy_members: [
    { policy_id: policyId, user_id: ownerId },
    { policy_id: policyId, user_id: memberId },
  ],
  report_policy_viewers: [{ policy_id: policyId, user_id: ownerId }],
  work_reports: [{
    id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
    workspace_id: workspaceId,
    policy_id: policyId,
    user_id: ownerId,
    report_type: "daily_plan",
    period_start: today,
    period_end: today,
    due_at: `${today}T03:00:00.000Z`,
    status: "submitted",
    content: "1. 确认本周交付方案",
    evidence_refs: [ownerTaskId],
    workflow_state: { revisions: [] },
    generated_by: "browser-fixture",
    submitted_at: `${today}T02:30:00.000Z`,
    created_at: `${today}T02:20:00.000Z`,
    updated_at: `${today}T02:30:00.000Z`,
  }],
  workspace_ai_settings: [],
  delivery_cohorts: [],
  delivery_groups: [],
  delivery_learners: [],
  delivery_day_plans: [],
  delivery_day_plan_publications: [],
  delivery_progress: [],
  delivery_exceptions: [],
  delivery_exception_events: [],
};

function tokenFrom(request) {
  return String(request.headers.authorization || "").replace(/^Bearer\s+/i, "");
}

function currentUser(request) {
  return users[tokenFrom(request)] || null;
}

function currentMember(request) {
  const user = currentUser(request);
  return members.find((item) => item.user_id === user?.id) || null;
}

function json(response, status, body) {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(body));
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url || "/", `http://127.0.0.1:${port}`);
  if (url.pathname === "/health") return json(response, 200, { status: "ok" });
  if (request.method !== "GET") return json(response, 405, { message: "browser fixture is read-only" });

  if (url.pathname === "/auth/v1/user") {
    const user = currentUser(request);
    return user ? json(response, 200, user) : json(response, 401, { message: "invalid fixture token" });
  }

  if (url.pathname === "/rest/v1/workspaces") return json(response, 200, [workspace]);
  if (url.pathname === "/rest/v1/feishu_user_bindings") {
    return json(response, 200, [{ user_id: ownerId, chat_id: "fixture-chat", updated_at: `${today}T03:20:00.000Z` }]);
  }

  if (url.pathname === "/rest/v1/workspace_members") {
    const member = currentMember(request);
    if (!member) return json(response, 401, { message: "invalid fixture token" });
    const select = url.searchParams.get("select") || "";
    if (select.includes("workspaces(")) {
      return json(response, 200, [{ role: member.role, workspaces: workspace }]);
    }
    if (select === "role") return json(response, 200, [{ role: member.role }]);
    if (select === "business_role") return json(response, 200, [{ business_role: member.business_role }]);
    const managerFilter = url.searchParams.get("manager_id")?.replace(/^eq\./, "");
    const userFilter = url.searchParams.get("user_id")?.replace(/^eq\./, "");
    return json(response, 200, members.filter((item) =>
      (!managerFilter || item.manager_id === managerFilter) &&
      (!userFilter || item.user_id === userFilter)
    ));
  }

  const table = url.pathname.match(/^\/rest\/v1\/([^/]+)$/)?.[1];
  if (table && Object.hasOwn(tables, table)) return json(response, 200, tables[table]);
  return json(response, 404, { message: `unhandled browser fixture path: ${url.pathname}` });
});

server.listen(port, "127.0.0.1", () => {
  process.stdout.write(`browser fixture ready on ${port}\n`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
