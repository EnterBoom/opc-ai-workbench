import { expect, test } from "@playwright/test";

const workspaceId = "11111111-1111-4111-8111-111111111111";
const ownerTaskId = "66666666-6666-4666-8666-666666666666";
const baseHost = "127.0.0.1";
const personalBaseURL = "http://127.0.0.1:3311";
const personalProjectsBaseURL = "http://127.0.0.1:3312";
const personalKnowledgeBaseURL = "http://127.0.0.1:3313";
const runtimeErrors = new WeakMap();

test.beforeEach(async ({ page }) => {
  const errors = [];
  runtimeErrors.set(page, errors);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
});

test.afterEach(async ({ page }) => {
  expect(runtimeErrors.get(page), "visual page emitted a runtime error").toEqual([]);
  await expect(page.locator("body")).not.toContainText(/ReferenceError|is not defined/);
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow, "visual page should not overflow the active viewport").toBeLessThanOrEqual(1);
});

async function openAs(page, token, path) {
  await page.context().clearCookies();
  if (token) {
    await page.context().addCookies([{
      name: "opc_access_token",
      value: token,
      domain: baseHost,
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    }]);
  }
  const response = await page.goto(path);
  expect(response?.status(), `GET ${path}`).toBeLessThan(400);
  await expect(page.locator("main")).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addStyleTag({
    content: "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}",
  });
  await page.evaluate(async () => {
    await document.fonts.ready;
    const replacements = [
      [/.*[\\/]tests[\\/]visual[\\/]fixtures[\\/]personal-knowledge[\\/]/g, "tests/visual/fixtures/personal-knowledge/"],
      [/.*[\\/]tests[\\/]visual[\\/]fixtures[\\/]personal[\\/]/g, "tests/visual/fixtures/personal/"],
      [/20\d{2}[-/.]\d{1,2}[-/.]\d{1,2}/g, "2026-08-24"],
      [/20\d{2}年\d{1,2}月\d{1,2}日/g, "2026年8月24日"],
      [/\d{1,2}月\d{1,2}日/g, "8月24日"],
      [/周[一二三四五六日天]/g, "周一"],
    ];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (const [pattern, value] of replacements) node.nodeValue = node.nodeValue.replace(pattern, value);
    }
  });
}

function desktopOrMobile(testInfo) {
  return testInfo.project.name !== "tablet-1024";
}

async function visualSnapshot(page, name, options = {}) {
  await expect(page).toHaveScreenshot(name, {
    animations: "disabled",
    caret: "hide",
    fullPage: options.fullPage ?? true,
    scale: "css",
  });
}

test("Login visual baseline", async ({ page }, testInfo) => {
  test.skip(!desktopOrMobile(testInfo), "Login risk matrix covers 390 and 1440");
  await openAs(page, "", "/login");
  await visualSnapshot(page, "login.png");
});

test("Team Today visual baseline", async ({ page }) => {
  await openAs(page, "token-owner", `/?team=${workspaceId}&view=today`);
  await visualSnapshot(page, "today.png");
});

test("Task Drawer and Result Dialog visual baselines", async ({ page }, testInfo) => {
  test.skip(!desktopOrMobile(testInfo), "Overlay risk matrix covers 390 and 1440");
  await openAs(page, "token-owner", `/?team=${workspaceId}&view=today`);
  await page.locator("a.today-task-row").filter({ hasText: "确认本周交付方案" }).first().click();
  await expect(page.locator(".task-edit-drawer")).toBeVisible();
  await visualSnapshot(page, "today-task-drawer.png", { fullPage: false });

  await page.getByRole("button", { name: "提交工作结果" }).click();
  await expect(page.getByRole("dialog", { name: "提交结果：确认本周交付方案" })).toBeVisible();
  await visualSnapshot(page, "today-result-dialog.png", { fullPage: false });
});

test("Projects Shared Task Drawer visual baseline", async ({ page }, testInfo) => {
  test.skip(!desktopOrMobile(testInfo), "Projects Drawer risk matrix covers 390 and 1440");
  await openAs(page, "token-owner", `/?team=${workspaceId}&view=projects`);
  await page.getByRole("link", { name: "查看详情 →" }).first().click();
  await expect(page).toHaveURL(new RegExp(`task=${ownerTaskId}#team-task-${ownerTaskId}`));
  await expect(page.locator(".task-edit-drawer")).toBeVisible();
  await visualSnapshot(page, "projects-task-drawer.png", { fullPage: false });
});

const projectDialogCases = [
  {
    name: "projects-create-project-dialog",
    trigger: "＋ 新建项目",
    title: "新建团队项目",
  },
  {
    name: "projects-create-task-dialog",
    trigger: "＋ 新建任务",
    title: "新建任务：稳定性一期",
    projectScoped: true,
  },
  {
    name: "projects-add-member-dialog",
    trigger: "＋ 添加项目成员",
    title: "添加成员：稳定性一期",
    projectScoped: true,
  },
  {
    name: "projects-create-milestone-dialog",
    trigger: "＋ 里程碑",
    title: "新建里程碑：稳定性一期",
    section: ".project-milestones-section",
  },
  {
    name: "projects-create-risk-dialog",
    trigger: "＋ 风险",
    title: "新建风险：稳定性一期",
    section: ".project-risks-section",
  },
  {
    name: "projects-create-decision-dialog",
    trigger: "＋ 决策",
    title: "记录决策：稳定性一期",
    section: ".project-decisions-section",
  },
  {
    name: "projects-comment-dialog",
    trigger: /^评论/,
    title: "评论：稳定性一期",
    projectScoped: true,
  },
];

for (const dialogCase of projectDialogCases) {
  test(`${dialogCase.name} visual baseline`, async ({ page }, testInfo) => {
    test.skip(!desktopOrMobile(testInfo), "Team Dialog risk matrix covers 390 and 1440");
    await openAs(page, "token-owner", `/?team=${workspaceId}&view=projects`);
    const project = page.locator(".team-project-card").first();
    let triggerRoot = dialogCase.projectScoped ? project : page;
    if (dialogCase.section) {
      triggerRoot = project.locator(dialogCase.section);
      await triggerRoot.locator("summary").click();
    }
    await triggerRoot.getByRole("button", { name: dialogCase.trigger }).click();
    await expect(page.getByRole("dialog", { name: dialogCase.title })).toBeVisible();
    await visualSnapshot(page, `${dialogCase.name}.png`, { fullPage: false });
  });
}

for (const [name, view, heading] of [
  ["projects", "projects", "团队项目推进"],
  ["review", "review", "复盘与成长轨迹"],
  ["tools", "tools", "需要时再调用"],
]) {
  test(`${name} visual baseline`, async ({ page }, testInfo) => {
    test.skip(!desktopOrMobile(testInfo), `${name} risk matrix covers 390 and 1440`);
    await openAs(page, "token-owner", `/?team=${workspaceId}&view=${view}`);
    await expect(page.getByRole("heading", { name: heading, exact: true }).first()).toBeVisible();
    await visualSnapshot(page, `${name}.png`);
  });
}

for (const [name, view, heading, selector] of [
  ["knowledge", "knowledge", "当前可见知识", ".knowledge-card"],
  ["runs", "runs", "团队执行记录", ".run-card"],
]) {
  test(`${name} secondary visual baseline`, async ({ page }, testInfo) => {
    test.skip(!desktopOrMobile(testInfo), `${name} secondary matrix covers 390 and 1440`);
    await openAs(page, "token-owner", `/?team=${workspaceId}&view=${view}`);
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    await expect(page.locator(selector).first()).toBeVisible();
    await visualSnapshot(page, `${name}.png`);
  });
}

test("content secondary visual baseline", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-390", "Content boundary requires one 390 baseline");
  await openAs(page, "token-owner", `/?team=${workspaceId}&view=content`);
  await expect(page.locator(".team-content-boundary")).toBeVisible();
  await expect(page.getByRole("heading", { name: "内容运营仍属于个人流程", exact: true })).toBeVisible();
  await visualSnapshot(page, "content.png");
});

for (const [name, path, heading] of [
  ["members", `/settings/members?team=${workspaceId}`, "团队成员"],
  ["workflow-settings", `/settings/workflows?team=${workspaceId}`, "工作协同规则"],
  ["integrations", `/settings/integrations?team=${workspaceId}`, "账号与集成"],
]) {
  test(`${name} visual baseline`, async ({ page }, testInfo) => {
    test.skip(!desktopOrMobile(testInfo), `${name} risk matrix covers 390 and 1440`);
    await openAs(page, "token-owner", path);
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    await visualSnapshot(page, `${name}.png`);
  });
}

test("Workflow Settings tablet visual baseline", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "tablet-1024", "Workflow Settings adds one approved 1024 baseline");
  await openAs(page, "token-owner", `/settings/workflows?team=${workspaceId}`);
  await expect(page.locator("main.settings-page .settings-workflow-shell")).toBeVisible();
  await expect(page.getByRole("heading", { name: "工作协同规则", exact: true })).toBeVisible();
  await visualSnapshot(page, "workflow-settings.png");
});

test("Local Workspace Settings visual baseline", async ({ page }, testInfo) => {
  test.skip(!desktopOrMobile(testInfo), "Local Workspace Settings covers the approved 390 and 1440 states");
  await openAs(page, "", "/settings/workspaces");
  await expect(page.locator("main.settings-page .workspace-settings-shell")).toBeVisible();
  await expect(page.getByRole("heading", { name: "管理工作台", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "已归档", exact: true })).toBeVisible();
  await visualSnapshot(page, "workspace-settings.png");
});

test("Local Workspace danger disclosure visual baseline", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-390", "Danger disclosure adds one approved 390 baseline");
  await openAs(page, "", "/settings/workspaces");
  const workspace = page.locator(".workspace-management-row").filter({ hasText: "内容运营工作台" });
  await workspace.getByText("永久删除", { exact: true }).click();
  await expect(workspace.getByLabel("输入“内容运营工作台”确认")).toBeVisible();
  await visualSnapshot(page, "workspace-settings-danger.png");
});

async function computedStyle(locator, properties) {
  return locator.evaluate((element, names) => {
    const style = getComputedStyle(element);
    return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(name)]));
  }, properties);
}

test("critical computed-style contract", async ({ page }) => {
  test.setTimeout(75_000);
  await openAs(page, "token-owner", `/?team=${workspaceId}&view=today`);
  const contract = {
    workspaceShell: await computedStyle(page.locator(".workspace-shell"), [
      "display", "width", "max-width", "padding", "overflow-x",
    ]),
    workspaceNav: await computedStyle(page.locator(".workspace-nav"), [
      "display", "position", "z-index", "width", "height", "padding", "background-color",
      "border-right-width", "border-top-width",
    ]),
    navLinks: await computedStyle(page.locator(".workspace-nav .nav-links"), [
      "display", "position", "grid-template-columns", "overflow-x", "gap", "height",
    ]),
    primaryButton: await computedStyle(page.locator(".button").filter({ hasText: "加入今天" }), [
      "display", "padding", "border-radius", "background-color", "font-size",
    ]),
    ghostButton: await computedStyle(page.locator(".button.ghost").first(), [
      "display", "padding", "border-radius", "background-color", "font-size",
    ]),
    todayPageHeader: await computedStyle(page.locator(".today-page-header"), [
      "display", "gap", "padding", "border-bottom-width",
    ]),
    todayPlanStatus: await computedStyle(page.locator(".today-plan-status"), [
      "display", "grid-template-columns", "gap", "padding", "border-width",
      "border-radius", "background-color",
    ]),
    todayPlanDetail: await computedStyle(page.locator(".today-plan-detail"), [
      "display", "padding", "border-bottom-width", "border-radius", "background-color",
    ]),
    todayPrimaryGrid: await computedStyle(page.locator(".today-primary-grid"), [
      "display", "grid-template-columns", "gap",
    ]),
    todayFocusSurface: await computedStyle(page.locator(".today-focus-surface"), [
      "padding", "border-width", "border-radius", "background-color",
    ]),
    todayQuickAdd: await computedStyle(page.locator(".today-quick-add"), [
      "display", "grid-template-columns", "padding", "border-width", "border-radius",
      "background-color",
    ]),
    todayTaskRow: await computedStyle(page.locator(".today-task-row").first(), [
      "display", "grid-template-columns", "gap", "padding", "border-bottom-width",
      "border-radius", "background-color", "overflow",
    ]),
    todayTaskMap: await computedStyle(page.locator(".today-task-map"), [
      "padding", "border-width", "border-radius", "background-color",
    ]),
    todayAttention: await computedStyle(page.locator(".today-attention-strip"), [
      "display", "grid-template-columns", "border-width", "border-radius", "background-color",
    ]),
    todayResult: await computedStyle(page.locator(".today-result-strip"), [
      "display", "grid-template-columns", "border-width", "border-radius", "background-color",
    ]),
  };

  await page.locator("a.today-task-row").filter({ hasText: "确认本周交付方案" }).first().click();
  contract.taskDrawer = await computedStyle(page.locator(".task-edit-drawer"), [
    "display", "position", "inset", "z-index", "overflow",
  ]);
  contract.taskDrawerPanel = await computedStyle(page.locator(".task-edit-drawer-panel"), [
    "display", "position", "width", "max-width", "padding", "border-radius",
    "background-color", "overflow-y",
  ]);
  contract.taskDrawerHeader = await computedStyle(page.locator(".task-edit-drawer-panel > header"), [
    "display", "position", "top", "padding", "background-color",
  ]);

  await page.getByRole("button", { name: "提交工作结果" }).click();
  contract.dialog = await computedStyle(page.locator(".form-dialog[open]"), [
    "display", "position", "width", "max-width", "padding", "border-radius", "background-color",
  ]);

  await openAs(page, "token-owner", `/?team=${workspaceId}&view=projects`);
  const projectContainer = page.locator(".team-project-card").first();
  contract.projectsWorkspace = await computedStyle(page.locator(".team-projects-workspace"), [
    "display", "width", "max-width", "padding", "overflow",
  ]);
  contract.projectObject = await computedStyle(projectContainer, [
    "display", "width", "padding", "gap", "border-width", "border-radius",
    "background-color", "overflow",
  ]);
  contract.projectFacts = await computedStyle(page.locator(".team-project-facts").first(), [
    "display", "width", "padding", "grid-template-columns", "gap",
    "border-bottom-width", "border-radius", "background-color",
  ]);
  contract.projectControls = await computedStyle(page.locator(".team-project-actions").first(), [
    "display", "width", "padding", "gap", "border-bottom-width", "overflow",
  ]);
  contract.projectTaskList = await computedStyle(page.locator(".project-work-section").first(), [
    "display", "width", "padding", "border-width", "border-radius", "background-color",
  ]);
  contract.projectTaskRow = await computedStyle(page.locator(".project-task-row").first(), [
    "display", "width", "padding", "border-width", "border-radius", "background-color",
    "overflow",
  ]);
  contract.card = await computedStyle(projectContainer, [
    "display", "padding", "border-radius", "background-color",
  ]);
  contract.projectContainer = await computedStyle(projectContainer, [
    "display", "padding", "border-radius", "background-color", "overflow",
  ]);

  await openAs(page, "token-owner", `/?team=${workspaceId}&view=review`);
  contract.reviewWorkspace = await computedStyle(page.locator(".team-review-grid"), [
    "display", "grid-template-columns", "gap", "border-top-width", "overflow",
  ]);
  contract.reviewPrimary = await computedStyle(page.locator(".review-daily-panel"), [
    "padding", "border-top-width", "border-right-width", "border-bottom-width",
    "border-left-width", "border-radius", "background-color", "font-size",
  ]);
  contract.reviewHistory = await computedStyle(page.locator(".report-history-list article").first(), [
    "display", "grid-template-columns", "padding", "border-bottom-width",
  ]);

  await openAs(page, "token-owner", `/?team=${workspaceId}&view=tools`);
  contract.toolsWorkspace = await computedStyle(page.locator(".tool-shortcuts"), [
    "display", "grid-template-columns", "gap",
  ]);
  contract.toolShortcut = await computedStyle(page.locator(".tool-shortcut").first(), [
    "display", "padding", "border-top-width", "border-right-width",
    "border-bottom-width", "border-left-width", "border-radius", "background-color", "font-size",
  ]);
  contract.toolExternal = await computedStyle(page.locator(".tool-library-card"), [
    "display", "padding", "border-radius", "background-color", "box-shadow",
  ]);

  await openAs(page, "token-owner", `/?team=${workspaceId}&view=knowledge`);
  contract.knowledgeRow = await computedStyle(page.locator(".knowledge-card").first(), [
    "display", "padding", "border-bottom-width", "border-radius", "background-color", "font-size",
  ]);

  await openAs(page, "token-owner", `/?team=${workspaceId}&view=runs`);
  contract.runRow = await computedStyle(page.locator(".run-card").first(), [
    "display", "padding", "border-bottom-width", "border-radius", "background-color", "font-size",
  ]);

  await openAs(page, "token-owner", `/?team=${workspaceId}&view=content`);
  contract.contentBoundary = await computedStyle(page.locator(".team-content-boundary"), [
    "display", "padding", "max-width", "border-top-width", "border-right-width",
    "border-bottom-width", "border-left-width", "border-radius", "background-color",
  ]);

  expect(`${JSON.stringify(contract, null, 2)}\n`).toMatchSnapshot("computed-styles.json");
});

test("Personal Today visual baseline", async ({ page }) => {
  await openAs(page, "", `${personalBaseURL}/?view=today`);
  await expect(page.locator(".opc-hero")).toBeVisible();
  await expect(page.locator("#today")).toBeVisible();
  await expect(page.getByRole("heading", { name: /^你好，/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "今日重点", exact: true })).toBeVisible();
  await expect(page.locator(".dashboard-focus-list .task-card-compact").first()).toBeVisible();
  await expect(page.locator(".dashboard-planning-panel")).toBeVisible();
  await expect(page.getByRole("heading", { name: "项目进展", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "近期 Codex 执行", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "＋ 新建任务", exact: true }).click();
  const newTaskDialog = page.getByRole("dialog", { name: "新建任务", exact: true });
  await expect(newTaskDialog).toBeVisible();
  await expect(newTaskDialog.locator(".task-editor-form")).toBeVisible();
  await page.getByRole("button", { name: "关闭新建任务", exact: true }).click();
  await expect(newTaskDialog).toBeHidden();
  await visualSnapshot(page, "personal-today.png");
});

test("Personal New Task Dialog visual baseline", async ({ page }, testInfo) => {
  test.skip(!desktopOrMobile(testInfo), "Personal New Task Dialog risk matrix covers 390 and 1440");
  await openAs(page, "", `${personalBaseURL}/?view=today`);
  await page.getByRole("button", { name: "＋ 新建任务", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "新建任务", exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".task-editor-form")).toBeVisible();
  await expect(dialog.locator("input:not([type=hidden])").first()).toBeVisible();
  await expect(dialog.locator("select").first()).toBeVisible();
  await expect(dialog.locator("textarea").first()).toBeVisible();
  await visualSnapshot(page, "personal-new-task-dialog.png", { fullPage: false });
});

for (const [name, view, selector] of [
  ["personal-projects", "projects", "#projects"],
  ["personal-content", "content", "#content"],
  ["personal-knowledge", "knowledge", "#knowledge"],
  ["personal-runs", "runs", "#runs"],
]) {
  test(`${name} visual baseline`, async ({ page }, testInfo) => {
    test.skip(view !== "projects" && !desktopOrMobile(testInfo), `${name} risk matrix covers 390 and 1440`);
    const baseURL = view === "projects"
      ? personalProjectsBaseURL
      : view === "knowledge"
        ? personalKnowledgeBaseURL
        : personalBaseURL;
    await openAs(page, "", `${baseURL}/?view=${view}`);
    await expect(page.locator(selector)).toBeVisible();
    if (view === "projects") {
      await expect(page.getByRole("heading", { name: "项目推进", exact: true })).toBeVisible();
      await expect(page.locator(".timeline-board")).toBeVisible();
      await expect(page.locator(".project-scope-tabs")).toBeVisible();
      await expect(page.locator(".project-tab.active")).toBeVisible();
      await expect(page.locator(".project-card")).toBeVisible();
      await expect(page.locator(".project-tasks .task-card:not(.task-card-compact)").first()).toBeVisible();
      await page.getByRole("button", { name: "+ 新建项目", exact: true }).click();
      const createProjectDialog = page.getByRole("dialog", { name: "新建项目", exact: true });
      await expect(createProjectDialog).toBeVisible();
      await page.getByRole("button", { name: "关闭新建项目", exact: true }).click();
      await expect(createProjectDialog).toBeHidden();
      await page.getByRole("button", { name: "+ 新建任务", exact: true }).click();
      const newTaskDialog = page.getByRole("dialog", { name: "新建任务", exact: true });
      await expect(newTaskDialog).toBeVisible();
      await page.getByRole("button", { name: "关闭新建任务", exact: true }).click();
      await expect(newTaskDialog).toBeHidden();
    }
    if (view === "content") {
      await expect(page.getByRole("heading", { name: "内容运营闭环", exact: true })).toBeVisible();
      await expect(page.locator(".content-flow")).toBeVisible();
    }
    if (view === "knowledge") {
      await expect(page.getByRole("heading", { name: "知识与 AI", exact: true })).toBeVisible();
      await expect(page.locator(".knowledge-overview")).toBeVisible();
      await expect(page.locator(".knowledge-action-grid")).toBeVisible();
      await expect(page.locator(".knowledge-inventory")).toBeVisible();
      await expect(page.locator(".knowledge-card").filter({ hasText: "认识我" })).toContainText("1");
      await expect(page.getByRole("link", { name: "＋ 知识补充", exact: true })).toHaveAttribute("href", "/?view=knowledge&knowledge=distill");
      await expect(page.getByRole("link", { name: "处理待确认", exact: true })).toHaveAttribute("href", "/?view=knowledge&review=questions");
      await expect(page.getByRole("link", { name: "继续蒸馏", exact: true })).toHaveAttribute("href", "/?view=knowledge&knowledge=distill");
      await expect(page.getByRole("link", { name: "开始本轮整理", exact: true })).toHaveAttribute("href", "/?view=knowledge&knowledge=organize");
    }
    if (view === "runs") {
      await expect(page.getByRole("heading", { name: "执行记录与验收", exact: true })).toBeVisible();
      await expect(page.locator(".run-list")).toBeVisible();
    }
    await visualSnapshot(page, `${name}.png`);
    if (view === "projects") {
      await page.locator(".project-tab").filter({ hasText: "内容发布闭环" }).click();
      await expect(page).toHaveURL(/[?&]scope=active&project=personal-project-waiting/);
      await expect(page.locator(".project-card > .task-card-head .status-waiting")).toBeVisible();
      const waitingTaskCard = page.locator("#task-personal-task-waiting");
      await expect(waitingTaskCard).toBeVisible();
      await waitingTaskCard.locator(".task-detail > summary").click();
      const proposedRunLink = waitingTaskCard.getByRole("link", { name: "查看待验收候选产物", exact: true });
      await expect(proposedRunLink).toBeVisible();
      await expect(proposedRunLink).toHaveAttribute("href", "/?view=runs&run=personal-run-proposed#run-personal-run-proposed");
    }
  });
}

test("Personal Knowledge organize visual baseline", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-1440", "Knowledge organize baseline is desktop-only");
  await openAs(page, "", `${personalBaseURL}/?view=knowledge&knowledge=organize`);
  await expect(page.locator(".personal-knowledge-organize")).toBeVisible();
  await expect(page.getByRole("heading", { name: "从真实待整理目录生成提案", exact: true })).toBeVisible();
  await expect(page.getByText("真实待整理目录当前为空。", { exact: true })).toBeVisible();
  await visualSnapshot(page, "personal-knowledge-organize.png");
});

test("Personal Knowledge distill visual baseline", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-390", "Knowledge distill baseline is mobile-only");
  await openAs(page, "", `${personalKnowledgeBaseURL}/?view=knowledge&knowledge=distill`);
  await expect(page.locator(".personal-knowledge-distill")).toBeVisible();
  await expect(page.getByRole("heading", { name: "先记录真实判断，不直接改正式知识", exact: true })).toBeVisible();
  await visualSnapshot(page, "personal-knowledge-distill.png");
});

test("Personal Knowledge document review visual baseline", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-1440", "Knowledge document review baseline is desktop-only");
  await openAs(page, "", `${personalKnowledgeBaseURL}/?view=knowledge&review=documents&doc=review`);
  await expect(page.locator(".personal-knowledge-review")).toBeVisible();
  await expect(page.getByRole("heading", { name: "待复核的交付案例", exact: true })).toBeVisible();
  await visualSnapshot(page, "personal-knowledge-document-review.png");
});

test("Personal Knowledge document review dialog visual baseline", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-390", "Knowledge document dialog baseline is mobile-only");
  await openAs(page, "", `${personalKnowledgeBaseURL}/?view=knowledge&review=documents&doc=review`);
  await page.getByRole("button", { name: "复核文档", exact: true }).first().click();
  const dialog = page.getByRole("dialog", { name: "复核：待复核的交付案例", exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("待复核原文节选", { exact: true })).toBeVisible();
  await visualSnapshot(page, "personal-knowledge-document-dialog.png", { fullPage: false });
});

test("Personal expanded structured Task visual baseline", async ({ page }, testInfo) => {
  test.skip(!desktopOrMobile(testInfo), "Expanded Personal Task risk matrix covers 390 and 1440");
  await openAs(page, "", `${personalProjectsBaseURL}/?view=projects&task=personal-task-baseline#task-personal-task-baseline`);
  const task = page.locator("#projects #task-personal-task-baseline");
  await expect(task.locator(".task-detail")).toHaveAttribute("open", "");
  await expect(task.getByRole("heading", { name: "完成项", exact: true })).toBeVisible();
  await expect(task.getByRole("heading", { name: "数据指标", exact: true })).toBeVisible();
  await expect(task.getByText("这次让 Codex 做什么", { exact: true })).toBeVisible();
  await visualSnapshot(page, "personal-expanded-task.png");
});

test("Personal Edit AI Task Dialog visual baseline", async ({ page }, testInfo) => {
  test.skip(!desktopOrMobile(testInfo), "Personal Edit/AI dialog risk matrix covers 390 and 1440");
  await openAs(page, "", `${personalProjectsBaseURL}/?view=projects&task=personal-task-baseline#task-personal-task-baseline`);
  const task = page.locator("#projects #task-personal-task-baseline");
  await task.getByRole("button", { name: "编辑 / AI 整理", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: /编辑任务：核对个人项目与任务视觉基线/ });
  await expect(dialog.locator(".task-editor-form")).toBeVisible();
  await visualSnapshot(page, "personal-task-edit-dialog.png", { fullPage: false });
});

test("Personal closing Project visual baseline", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-1440", "Closing Project baseline is desktop-only");
  await openAs(page, "", `${personalProjectsBaseURL}/?view=projects&scope=closing`);
  await expect(page.locator(".status-closing")).toBeVisible();
  await expect(page.getByPlaceholder(/简要写清/)).toBeVisible();
  await visualSnapshot(page, "personal-project-closing.png");
});

test("Personal completed Project visual baseline", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-390", "Completed Project baseline is mobile-only");
  await openAs(page, "", `${personalProjectsBaseURL}/?view=projects&scope=done`);
  const completed = page.locator(".completed-project-details").first();
  await completed.locator(":scope > summary").click();
  await expect(completed.getByRole("link", { name: "查看 AI 复盘草稿", exact: true })).toBeVisible();
  await visualSnapshot(page, "personal-project-done.png");
});

test("Personal Review visual baseline", async ({ page }) => {
  await openAs(page, "", `${personalBaseURL}/?view=review`);
  await expect(page.locator("#review")).toBeVisible();
  await expect(page.getByRole("heading", { name: "复盘与成长轨迹", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: /今日复盘/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /本周复盘/ })).toBeVisible();
  await visualSnapshot(page, "personal-review.png");
});

test("Management Dashboard visual baseline", async ({ page }) => {
  await openAs(page, "token-owner", `/management/${workspaceId}`);
  await expect(page.getByRole("heading", { name: "浏览器回归团队 管理驾驶舱" })).toBeVisible();
  await expect(page.locator(".management-report-command")).toBeVisible();
  await visualSnapshot(page, "management-dashboard.png");
});

test("Populated Management evidence visual baseline", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "tablet-1024", "Populated Management evidence covers 390 and 1440");
  await openAs(page, "token-owner-populated", `/management/${workspaceId}`);
  await expect(page.locator(".management-attention .management-link-list > a").first()).toBeVisible();
  await expect(page.locator(".management-candidate-group .management-link-list > a").first()).toBeVisible();
  await expect(page.locator(".management-repeated")).toContainText("等待测试环境恢复");
  await visualSnapshot(page, "management-dashboard-populated.png");
});

test("Personal and Management computed-style contract", async ({ page }) => {
  await openAs(page, "", `${personalBaseURL}/?view=today`);
  const contract = {
    personalShell: await computedStyle(page.locator(".personal-workspace-app > .workspace-shell"), [
      "display", "width", "max-width", "padding", "overflow-x",
    ]),
    personalHero: await computedStyle(page.locator(".opc-hero"), [
      "display", "width", "max-width", "padding", "border-radius", "background-color",
    ]),
    personalCard: await computedStyle(page.locator(".personal-today-home .dashboard-focus-panel"), [
      "display", "width", "padding", "border-radius", "background-color", "overflow",
    ]),
    personalPrimaryButton: await computedStyle(page.getByRole("button", { name: "＋ 新建任务" }), [
      "display", "padding", "border-radius", "background-color", "font-size",
    ]),
    personalTodayPrimary: await computedStyle(page.locator(".personal-today-primary"), [
      "display", "width", "padding", "grid-template-columns", "border-radius", "background-color", "overflow",
    ]),
  };

  await openAs(page, "", `${personalBaseURL}/?view=projects&create=task`);
  contract.personalDialog = await computedStyle(page.locator(".personal-workspace-app .form-dialog[open]"), [
    "display", "position", "width", "max-width", "padding", "border-radius", "background-color", "overflow",
  ]);
  contract.personalInput = await computedStyle(page.locator(".form-dialog[open] input:not([type=hidden])").first(), [
    "display", "width", "padding", "border-radius", "background-color", "font-size",
  ]);

  await openAs(page, "", `${personalProjectsBaseURL}/?view=projects`);
  contract.personalProjectObject = await computedStyle(page.locator(".personal-projects-workspace .project-card"), [
    "display", "width", "padding", "border-radius", "background-color", "overflow",
  ]);
  contract.personalTaskObject = await computedStyle(page.locator(".personal-projects-workspace .task-card:not(.task-card-compact)").first(), [
    "display", "width", "padding", "border-radius", "background-color", "font-size", "overflow",
  ]);

  await openAs(page, "", `${personalKnowledgeBaseURL}/?view=knowledge&review=documents&doc=review`);
  contract.personalKnowledgeMain = await computedStyle(page.locator(".personal-knowledge-review"), [
    "display", "width", "padding", "grid-template-columns", "border-radius", "background-color", "overflow",
  ]);

  await openAs(page, "", `${personalBaseURL}/?view=runs`);
  contract.personalRunRow = await computedStyle(page.locator(".personal-runs-evidence .run-card").first(), [
    "display", "width", "padding", "border-radius", "background-color", "font-size", "overflow",
  ]);

  await openAs(page, "token-owner", `/management/${workspaceId}`);
  contract.managementShell = await computedStyle(page.locator(".workspace-shell"), [
    "display", "width", "max-width", "padding", "overflow-x",
  ]);
  contract.managementMetricGrid = await computedStyle(page.locator(".management-metric-grid"), [
    "display", "width", "padding", "grid-template-columns", "overflow",
  ]);
  contract.managementPanel = await computedStyle(page.locator(".management-project").first(), [
    "display", "width", "padding", "border-radius", "background-color", "overflow",
  ]);
  contract.managementReportCommand = await computedStyle(page.locator(".management-report-command"), [
    "display", "width", "padding", "grid-template-columns", "border-radius", "background-color",
  ]);
  contract.managementMain = await computedStyle(page.locator(".management-attention"), [
    "display", "width", "padding", "border-radius", "background-color", "overflow",
  ]);

  expect(`${JSON.stringify(contract, null, 2)}\n`).toMatchSnapshot("personal-management-computed-styles.json");
});
