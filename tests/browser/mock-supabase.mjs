import http from "node:http";

const port = Number(process.argv[2] || 54329);
const workspaceId = "11111111-1111-4111-8111-111111111111";
const ownerId = "22222222-2222-4222-8222-222222222222";
const memberId = "33333333-3333-4333-8333-333333333333";
const adminId = "12121212-1212-4121-8121-121212121212";
const bossId = "13131313-1313-4131-8131-131313131313";
const managerId = "14141414-1414-4141-8141-141414141414";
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
  "token-admin": {
    id: adminId,
    email: "admin@example.test",
    app_metadata: { must_change_password: false },
    user_metadata: { display_name: "回归管理员" },
  },
  "token-boss": {
    id: bossId,
    email: "boss@example.test",
    app_metadata: { must_change_password: false },
    user_metadata: { display_name: "回归业务负责人" },
  },
  "token-manager": {
    id: managerId,
    email: "manager@example.test",
    app_metadata: { must_change_password: false },
    user_metadata: { display_name: "回归直属主管" },
  },
  "token-owner-populated": {
    id: ownerId,
    email: "owner@example.test",
    app_metadata: { must_change_password: false },
    user_metadata: { display_name: "回归负责人" },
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

const populatedTables = {
  ...tables,
  projects: [
    ...tables.projects,
    {
      id: "15151515-1515-4151-8151-151515151515",
      workspace_id: workspaceId,
      name: "客户交付收尾",
      goal: "完成验收并沉淀复盘事实",
      status: "closing",
      owner_id: ownerId,
      department_id: departmentId,
      current_stage: "待验收",
      next_action: "确认交付复盘",
      start_date: "2026-08-18",
      deadline: "2026-08-23",
      closeout_summary: "已完成交付清单，等待负责人确认最终验收记录。",
      completed_at: "2026-08-23T09:00:00.000Z",
      created_at: "2026-08-18T01:00:00.000Z",
      updated_at: "2026-08-23T09:00:00.000Z",
    },
  ],
  tasks: [
    ...tables.tasks,
    {
      id: "16161616-1616-4161-8161-161616161616",
      workspace_id: workspaceId,
      project_id: projectId,
      title: "补齐移动端验收证据",
      summary: "确认关键交互在小屏设备上的真实执行结果",
      status: "in_progress",
      priority: "high",
      assignee_id: memberId,
      created_by: ownerId,
      waiting_on_user_id: null,
      work_type: "project",
      planned_date: "2026-08-20",
      start_date: "2026-08-20",
      end_date: "2026-08-21",
      result_status: "pending",
      blocker: "等待测试环境恢复",
      created_at: "2026-08-20T02:00:00.000Z",
      updated_at: "2026-08-21T02:00:00.000Z",
    },
    {
      id: "17171717-1717-4171-8171-171717171717",
      workspace_id: workspaceId,
      project_id: projectId,
      title: "确认生产发布窗口",
      summary: "等待外部依赖确认后继续推进",
      status: "waiting",
      priority: "high",
      assignee_id: memberId,
      created_by: ownerId,
      waiting_on_user_id: ownerId,
      work_type: "project",
      planned_date: "2026-08-22",
      start_date: "2026-08-22",
      end_date: "2026-08-25",
      result_status: "pending",
      blocker: "等待测试环境恢复",
      created_at: "2026-08-22T02:00:00.000Z",
      updated_at: "2026-08-22T02:00:00.000Z",
    },
    {
      id: "18181818-1818-4181-8181-181818181818",
      workspace_id: workspaceId,
      project_id: "15151515-1515-4151-8151-151515151515",
      title: "归档客户验收材料",
      summary: "将最终交付证据写入项目复盘",
      status: "done",
      priority: "normal",
      assignee_id: ownerId,
      created_by: ownerId,
      waiting_on_user_id: null,
      work_type: "project",
      planned_date: "2026-08-23",
      start_date: "2026-08-23",
      end_date: "2026-08-23",
      completed_at: "2026-08-23T08:00:00.000Z",
      result_status: "accepted",
      blocker: "",
      created_at: "2026-08-23T02:00:00.000Z",
      updated_at: "2026-08-23T08:00:00.000Z",
    },
  ],
  task_metrics: [{
    id: "19191919-1919-4191-8191-191919191919",
    workspace_id: workspaceId,
    task_id: "16161616-1616-4161-8161-161616161616",
    name: "验收场景",
    operator: "gte",
    target_value: 3,
    actual_value: 2,
    unit: "项",
  }],
  task_checklist: [{
    id: "20202020-2020-4202-8202-202020202020",
    workspace_id: workspaceId,
    task_id: "16161616-1616-4161-8161-161616161616",
    title: "记录移动端证据",
    done: false,
    completed_at: null,
  }],
  task_dependencies: [{
    id: "21212121-2121-4212-8212-212121212121",
    workspace_id: workspaceId,
    predecessor_task_id: "16161616-1616-4161-8161-161616161616",
    successor_task_id: "17171717-1717-4171-8171-171717171717",
    type: "finish_to_start",
    lag_days: 0,
    created_at: "2026-08-22T03:00:00.000Z",
  }],
  project_milestones: [{
    id: "23232323-2323-4232-8232-232323232323",
    workspace_id: workspaceId,
    project_id: projectId,
    title: "完成生产验收",
    due_date: "2026-08-22",
    status: "in_progress",
    created_at: "2026-08-18T03:00:00.000Z",
  }],
  project_risks: [{
    id: "24242424-2424-4242-8242-242424242424",
    workspace_id: workspaceId,
    project_id: projectId,
    title: "测试环境连续不可用",
    severity: "high",
    status: "open",
    owner_id: ownerId,
    created_at: "2026-08-21T03:00:00.000Z",
  }],
  assistant_runs: [
    ...tables.assistant_runs,
    {
      id: "25252525-2525-4252-8252-252525252525",
      workspace_id: workspaceId,
      task_id: "16161616-1616-4161-8161-161616161616",
      run_type: "task",
      subject_user_id: memberId,
      status: "proposed",
      summary: "已生成移动端验收证据候选，等待人工确认。",
      artifact: { evidenceRefs: ["16161616-1616-4161-8161-161616161616"] },
      created_at: "2026-08-23T03:10:00.000Z",
      completed_at: "2026-08-23T03:12:00.000Z",
    },
  ],
};

function tokenFrom(request) {
  return String(request.headers.authorization || "").replace(/^Bearer\s+/i, "");
}

function currentUser(request) {
  return users[tokenFrom(request)] || null;
}

function membersFor(request) {
  const token = tokenFrom(request);
  if (token === "token-admin") {
    return [...members, {
      workspace_id: workspaceId, user_id: adminId, role: "admin", business_role: "employee",
      department_id: departmentId, manager_id: null, position_title: "管理员", active: true,
      created_at: `${today}T01:06:00.000Z`, profiles: { email: "admin@example.test", display_name: "回归管理员" },
    }];
  }
  if (token === "token-boss") {
    return [...members, {
      workspace_id: workspaceId, user_id: bossId, role: "member", business_role: "boss",
      department_id: departmentId, manager_id: null, position_title: "业务负责人", active: true,
      created_at: `${today}T01:07:00.000Z`, profiles: { email: "boss@example.test", display_name: "回归业务负责人" },
    }];
  }
  if (token === "token-manager") {
    return [members[0], { ...members[1], manager_id: managerId }, {
      workspace_id: workspaceId, user_id: managerId, role: "member", business_role: "employee",
      department_id: departmentId, manager_id: ownerId, position_title: "直属主管", active: true,
      created_at: `${today}T01:08:00.000Z`, profiles: { email: "manager@example.test", display_name: "回归直属主管" },
    }];
  }
  return members;
}

function currentMember(request) {
  const user = currentUser(request);
  return membersFor(request).find((item) => item.user_id === user?.id) || null;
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
    return json(response, 200, membersFor(request).filter((item) =>
      (!managerFilter || item.manager_id === managerFilter) &&
      (!userFilter || item.user_id === userFilter)
    ));
  }

  const table = url.pathname.match(/^\/rest\/v1\/([^/]+)$/)?.[1];
  if (table && Object.hasOwn(tables, table)) {
    const source = tokenFrom(request) === "token-owner-populated" ? populatedTables : tables;
    return json(response, 200, source[table]);
  }
  return json(response, 404, { message: `unhandled browser fixture path: ${url.pathname}` });
});

server.listen(port, "127.0.0.1", () => {
  process.stdout.write(`browser fixture ready on ${port}\n`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
