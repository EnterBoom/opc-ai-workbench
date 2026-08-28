import { expect, test } from "@playwright/test";

const workspaceId = "11111111-1111-4111-8111-111111111111";
const ownerTaskId = "66666666-6666-4666-8666-666666666666";
const baseHost = "127.0.0.1";
const personalBaseURL = "http://127.0.0.1:3311";
const personalProjectsBaseURL = "http://127.0.0.1:3312";
const settingsUnavailableBaseURL = "http://127.0.0.1:3316";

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
  expect(runtimeErrors.get(page), "browser emitted a runtime error").toEqual([]);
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
  await expect(page.locator("body")).not.toContainText(/ReferenceError|is not defined/);
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow, "page should not overflow the active viewport").toBeLessThanOrEqual(1);
}

async function expectNoOverflow(page, context) {
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow, context).toBeLessThanOrEqual(1);
}

async function settingsCardSoup(root) {
  return root.locator("section, article, details").evaluateAll((elements) => {
    const positive = (value) => Number.parseFloat(value) > 0;
    const outlined = (element) => {
      const style = getComputedStyle(element);
      return [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth].every(positive);
    };
    const counts = { visible: 0, fullOutline: 0, rounded: 0, shadow: 0, maxNesting: 0 };
    for (const element of elements) {
      if (!element.getClientRects().length) continue;
      counts.visible += 1;
      const style = getComputedStyle(element);
      if (outlined(element)) counts.fullOutline += 1;
      if ([style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius].some(positive)) counts.rounded += 1;
      if (style.boxShadow !== "none") counts.shadow += 1;
      let depth = outlined(element) ? 1 : 0;
      for (let parent = element.parentElement?.closest("section, article, details"); parent; parent = parent.parentElement?.closest("section, article, details")) {
        if (outlined(parent)) depth += 1;
      }
      counts.maxNesting = Math.max(counts.maxNesting, depth);
    }
    return counts;
  });
}

test("login renders and exposes both existing authentication entries", async ({ page }) => {
  await openAs(page, "", "/login");
  await expect(page.getByRole("heading", { name: "进入工作台" })).toBeVisible();
  await expect(page.getByRole("link", { name: "使用飞书账号进入" })).toBeVisible();
  await expect(page.getByLabel("邮箱")).toBeVisible();
  await expect(page.getByLabel("密码")).toBeVisible();
  await page.getByRole("button", { name: "改用邮箱验证码" }).click();
  await expect(page.getByRole("button", { name: "发送邮箱验证码" })).toBeVisible();
  await page.getByRole("button", { name: "改用邮箱密码" }).click();
  await expect(page.getByLabel("密码")).toBeVisible();
});

test("Personal operating home preserves navigation, work surfaces, and New Task interaction", async ({ page }, testInfo) => {
  await openAs(page, "", `${personalBaseURL}/?view=today`);
  await expect(page.locator("main.personal-workspace-app")).toBeVisible();
  await expect(page.getByRole("heading", { name: /^你好，/ })).toBeVisible();

  const metrics = page.locator(".personal-today-hero .metric-grid .metric");
  await expect(metrics).toHaveCount(4);
  await expect(metrics.nth(0)).toHaveAttribute("href", "/?view=projects&scope=active");
  await expect(metrics.nth(1)).toHaveAttribute("href", "/?view=projects&scope=active");
  await expect(metrics.nth(2)).toHaveAttribute("href", "/?view=projects&scope=closing");
  await expect(metrics.nth(3)).toHaveAttribute("href", "/?view=knowledge&review=intakes");

  await expect(page.getByRole("heading", { name: "今日重点", exact: true })).toBeVisible();
  await expect(page.locator(".dashboard-attention-list > a")).toHaveCount(4);
  await expect(page.locator(".dashboard-planning-panel")).toBeVisible();
  await expect(page.getByRole("heading", { name: "项目进展", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "近期 Codex 执行", exact: true })).toBeVisible();

  const cardSoup = await page.locator(".personal-today-home .card").evaluateAll((elements) => {
    const positive = (value) => Number.parseFloat(value) > 0;
    return elements.reduce((counts, element) => {
      const style = getComputedStyle(element);
      const fullOutline = [
        style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth,
      ].every(positive);
      const rounded = [
        style.borderTopLeftRadius, style.borderTopRightRadius,
        style.borderBottomRightRadius, style.borderBottomLeftRadius,
      ].some(positive);
      if (fullOutline) counts.fullOutline += 1;
      if (rounded) counts.rounded += 1;
      if (style.boxShadow !== "none") counts.shadow += 1;
      return counts;
    }, { fullOutline: 0, rounded: 0, shadow: 0 });
  });
  expect(cardSoup.fullOutline).toBeLessThanOrEqual(3);
  expect(cardSoup.rounded).toBeLessThanOrEqual(3);
  expect(cardSoup.shadow).toBe(0);

  const metricOutlines = await metrics.evaluateAll((elements) => elements.filter((element) => {
    const style = getComputedStyle(element);
    return [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth]
      .every((value) => Number.parseFloat(value) > 0);
  }).length);
  expect(metricOutlines).toBe(0);

  if (testInfo.project.name !== "tablet-1024") {
    await page.getByRole("button", { name: "＋ 新建任务", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "新建任务", exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator("input:not([type=hidden])").first()).toBeVisible();
    await expect(dialog.locator("select").first()).toBeVisible();
    await expect(dialog.locator("textarea").first()).toBeVisible();
    await dialog.getByRole("button", { name: "关闭新建任务", exact: true }).click();
    await expect(dialog).toBeHidden();
  }

  await expectNoOverflow(page, "Personal Today should not overflow the active viewport");
});

test("Personal Projects preserves rich Task, lifecycle, dialogs, and archived access", async ({ page }) => {
  await openAs(page, "", `${personalProjectsBaseURL}/?view=projects`);
  const root = page.locator("#projects.personal-projects-workspace");
  await expect(root).toBeVisible();
  await expect(page.getByRole("navigation", { name: "项目分层" })).toBeVisible();
  await expect(page.locator(".project-scope-tabs a")).toHaveCount(4);
  await expect(page.locator(".project-tab.active")).toBeVisible();
  await expect(page.locator(".personal-project-object")).toBeVisible();
  await expect(page.locator(".timeline-board")).toBeVisible();

  const structural = await root.locator(".timeline-board, .schedule-suggestions, .personal-project-object, .project-tasks > .task-card").evaluateAll((elements) => {
    const positive = (value) => Number.parseFloat(value) > 0;
    return elements.reduce((counts, element) => {
      const style = getComputedStyle(element);
      const fullOutline = [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth].every(positive);
      const rounded = [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius].some(positive);
      if (fullOutline) counts.fullOutline += 1;
      if (rounded) counts.rounded += 1;
      if (style.boxShadow !== "none") counts.shadow += 1;
      return counts;
    }, { fullOutline: 0, rounded: 0, shadow: 0 });
  });
  expect(structural.fullOutline).toBeLessThanOrEqual(4);
  expect(structural.rounded).toBeLessThanOrEqual(4);
  expect(structural.shadow).toBe(0);

  const task = root.locator("#task-personal-task-baseline");
  await expect(task).toBeVisible();
  await task.locator(".task-detail > summary").click();
  await expect(task.getByRole("heading", { name: "完成项", exact: true })).toBeVisible();
  await expect(task.getByRole("heading", { name: "数据指标", exact: true })).toBeVisible();
  await expect(task.getByText("这次让 Codex 做什么", { exact: true })).toBeVisible();
  await expect(task.getByRole("button", { name: "编辑 / AI 整理", exact: true })).toBeVisible();
  await expect(task.getByRole("button", { name: "排期与依赖", exact: true })).toBeVisible();
  await expect(task.getByRole("button", { name: /评论/ })).toBeVisible();
  await expect(task.getByRole("combobox", { name: "任务状态" })).toBeVisible();
  await expect(task.getByRole("button", { name: "生成候选产物草稿", exact: true })).toBeVisible();

  await task.getByRole("button", { name: "编辑 / AI 整理", exact: true }).click();
  const editDialog = page.getByRole("dialog", { name: /编辑任务：核对个人项目与任务视觉基线/ });
  await expect(editDialog.locator(".task-editor-form")).toBeVisible();
  await editDialog.getByRole("button", { name: /关闭编辑任务/ }).click();
  await expect(editDialog).toBeHidden();

  await task.getByRole("button", { name: "排期与依赖", exact: true }).click();
  const scheduleDialog = page.getByRole("dialog", { name: /排期与依赖：核对个人项目与任务视觉基线/ });
  await expect(scheduleDialog.getByLabel("开始日期")).toBeVisible();
  await expect(scheduleDialog.getByLabel("前置任务")).toBeVisible();
  await scheduleDialog.getByRole("button", { name: /关闭排期与依赖/ }).click();

  await task.getByRole("button", { name: /评论/ }).click();
  const commentDialog = page.getByRole("dialog", { name: /评论：核对个人项目与任务视觉基线/ });
  await expect(commentDialog.getByText("请保留 native details 与完整执行入口。")).toBeVisible();
  await expect(commentDialog.getByPlaceholder("写评论，支持 @成员姓名")).toBeVisible();
  await commentDialog.getByRole("button", { name: /关闭评论/ }).click();

  await openAs(page, "", `${personalProjectsBaseURL}/?view=projects&scope=closing`);
  await expect(page.locator(".status-closing")).toContainText("待收尾");
  await expect(page.getByPlaceholder(/简要写清/)).toBeVisible();
  await expect(page.getByRole("button", { name: "保存复盘，完成项目", exact: true })).toBeVisible();

  await openAs(page, "", `${personalProjectsBaseURL}/?view=projects&scope=done`);
  const completed = page.locator(".completed-project-details").first();
  await expect(completed).toBeVisible();
  await completed.locator(":scope > summary").click();
  await expect(completed.getByText(/完成 Projects、Task、Dialog/)).toBeVisible();
  await expect(completed.getByRole("button", { name: "重新开启项目", exact: true })).toBeVisible();
  await expect(completed.getByRole("link", { name: "查看 AI 复盘草稿", exact: true })).toBeVisible();
  await expect(completed.getByText(/AI 只生成待确认草稿/)).toHaveCount(0);

  await openAs(page, "", `${personalProjectsBaseURL}/?view=projects&scope=archived`);
  await expect(page.locator(".status-archived")).toContainText("已归档");
  await expect(page.getByRole("button", { name: "更新项目", exact: true })).toBeVisible();
  await expectNoOverflow(page, "Personal Projects lifecycle should not overflow the active viewport");
});

test("Team Today renders, opens and closes the task drawer and result dialog", async ({ page }) => {
  await openAs(page, "token-owner", `/?team=${workspaceId}&view=today`);
  await expect(page.getByRole("heading", { name: "我的工作" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "今日最重要的 3 件事" })).toBeVisible();
  await expect(page.getByPlaceholder("写下要推进的工作…")).toBeVisible();
  await expect(page.getByRole("button", { name: "加入今天" })).toBeVisible();

  await page.locator("a.today-task-row").filter({ hasText: "确认本周交付方案" }).first().click();
  await expect(page.locator(".task-edit-drawer")).toBeVisible();
  await expect(page.getByRole("heading", { name: "确认本周交付方案" })).toBeVisible();
  await expect(page.getByRole("button", { name: "保存任务" })).toBeVisible();

  const resultButton = page.getByRole("button", { name: "提交工作结果" });
  await resultButton.click();
  const dialog = page.getByRole("dialog", { name: "提交结果：确认本周交付方案" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "关闭提交结果：确认本周交付方案" }).click();
  await expect(dialog).toBeHidden();

  await page.locator(".drawer-close").click();
  await expect(page.locator(".task-edit-drawer")).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`team=${workspaceId}.*view=today`));
});

test("owner inspects a Project task, opens Result, and closes back to its anchored scan row", async ({ page }) => {
  await openAs(page, "token-owner", `/?team=${workspaceId}&view=projects`);
  await page.getByRole("link", { name: "查看详情 →" }).first().click();
  const drawer = page.locator(".task-edit-drawer");
  await expect(drawer).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`view=projects.*task=${ownerTaskId}#team-task-${ownerTaskId}`));
  await expect(drawer.getByRole("heading", { name: "确认本周交付方案" })).toBeVisible();
  await expect(drawer.getByRole("button", { name: "保存", exact: true })).toBeVisible();
  await expect(drawer.getByText("最新结果：")).toBeVisible();
  await expectNoOverflow(page, "Projects task drawer should not overflow the viewport");

  await drawer.getByRole("button", { name: "提交工作结果" }).click();
  const resultDialog = page.getByRole("dialog", { name: "提交结果：确认本周交付方案" });
  await expect(resultDialog).toBeVisible();
  await resultDialog.getByRole("button", { name: "关闭提交结果：确认本周交付方案" }).click();
  await expect(resultDialog).toBeHidden();

  await drawer.getByRole("link", { name: "关闭", exact: true }).click();
  await expect(drawer).toHaveCount(0);
  const closedURL = new URL(page.url());
  expect(closedURL.searchParams.get("task")).toBeNull();
  expect(closedURL.searchParams.get("view")).toBe("projects");
  expect(closedURL.hash).toBe(`#team-task-${ownerTaskId}`);
  await expect(page.locator(`#team-task-${ownerTaskId}`)).toBeVisible();
});

test("Team Project transaction dialogs open and close through native dialog controls", async ({ page }) => {
  await openAs(page, "token-owner", `/?team=${workspaceId}&view=projects`);
  const project = page.locator(".team-project-card").first();

  await page.getByRole("button", { name: "＋ 新建项目" }).click();
  const createProject = page.getByRole("dialog", { name: "新建团队项目" });
  await expect(createProject).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(createProject).toBeHidden();

  const cases = [
    [project.getByRole("button", { name: "＋ 新建任务" }), "新建任务：稳定性一期"],
    [project.getByRole("button", { name: "＋ 添加项目成员" }), "添加成员：稳定性一期"],
  ];
  for (const [trigger, title] of cases) {
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: title });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: `关闭${title}` }).click();
    await expect(dialog).toBeHidden();
  }

  for (const [sectionClass, triggerName, title] of [
    [".project-milestones-section", "＋ 里程碑", "新建里程碑：稳定性一期"],
    [".project-risks-section", "＋ 风险", "新建风险：稳定性一期"],
    [".project-decisions-section", "＋ 决策", "记录决策：稳定性一期"],
  ]) {
    const section = project.locator(sectionClass);
    await section.locator("summary").click();
    await section.getByRole("button", { name: triggerName }).click();
    const dialog = page.getByRole("dialog", { name: title });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: `关闭${title}` }).click();
    await expect(dialog).toBeHidden();
  }

  await project.getByRole("button", { name: /^评论/ }).click();
  const commentDialog = page.getByRole("dialog", { name: "评论：稳定性一期" });
  await expect(commentDialog).toBeVisible();
  await commentDialog.getByRole("button", { name: "关闭评论：稳定性一期" }).click();
  await expect(commentDialog).toBeHidden();
  await expectNoOverflow(page, "Team Project dialogs should not introduce horizontal overflow");
});

test("read-only member can inspect a searched Project task without receiving edit controls", async ({ page }) => {
  await openAs(
    page,
    "token-member",
    `/?team=${workspaceId}&view=projects&task=${ownerTaskId}#team-task-${ownerTaskId}`,
  );
  const drawer = page.locator(".task-edit-drawer");
  await expect(drawer).toBeVisible();
  await expect(drawer.getByText("你可以查看这项任务，但当前不在你的业务编辑范围内。")).toBeVisible();
  await expect(drawer.getByRole("button", { name: "保存", exact: true })).toHaveCount(0);
  await expect(drawer.getByRole("button", { name: "提交工作结果" })).toBeVisible();
  await expect(drawer.getByRole("button", { name: /^评论/ })).toBeVisible();
  await expectNoOverflow(page, "read-only Projects drawer should not overflow the viewport");

  await drawer.getByRole("link", { name: "关闭", exact: true }).click();
  await expect(drawer).toHaveCount(0);
  const closedURL = new URL(page.url());
  expect(closedURL.searchParams.get("task")).toBeNull();
  expect(closedURL.searchParams.get("view")).toBe("projects");
  expect(closedURL.hash).toBe(`#team-task-${ownerTaskId}`);
});

test("primary navigation is reduced by scope and Team remains a permission-aware menu", async ({ page }, testInfo) => {
  await openAs(page, "token-owner", `/?team=${workspaceId}&view=today`);
  const teamPrimary = page.locator(".workspace-nav .nav-links > .nav-link");
  await expect(teamPrimary).toHaveCount(2);
  await expect(teamPrimary.locator(".nav-title")).toHaveText(["今天", "项目"]);
  if (testInfo.project.name !== "mobile-390") {
    const switcher = page.locator("details.workspace-switcher");
    await switcher.locator("summary").click();
    await expect(switcher.getByRole("link", { name: "团队成员", exact: true })).toHaveAttribute("href", `/settings/members?team=${workspaceId}`);
    await expect(switcher.getByRole("link", { name: "管理工作台", exact: true })).toHaveAttribute("href", `/management/${workspaceId}`);
    await expect(switcher.getByRole("link", { name: "账号与绑定", exact: true })).toHaveAttribute("href", `/settings/integrations?team=${workspaceId}`);
    await switcher.locator("summary").click();
  }
  await page.getByRole("link", { name: "项目", exact: true }).click();
  await expect(page).toHaveURL(new RegExp("view=projects"));
  await expect(page.getByRole("heading", { name: "团队项目推进", exact: true })).toBeVisible();

  const teamEntry = page.locator("details.team-entry");
  await expect(teamEntry).toBeVisible();
  await teamEntry.locator("summary").click();
  await expect(teamEntry.getByRole("link", { name: "团队成员 / 我的组织信息", exact: true })).toHaveAttribute("href", `/settings/members?team=${workspaceId}`);
  await expect(teamEntry.getByRole("link", { name: "复盘", exact: true })).toHaveAttribute("href", `/?team=${workspaceId}&view=review`);
  await expect(teamEntry.getByRole("link", { name: "管理态势", exact: true })).toHaveAttribute("href", `/management/${workspaceId}`);
  await expect(teamEntry.getByRole("link", { name: "协作规则", exact: true })).toHaveAttribute("href", `/settings/workflows?team=${workspaceId}`);

  await openAs(page, "token-member", `/?team=${workspaceId}&view=today`);
  const memberTeamEntry = page.locator("details.team-entry");
  await memberTeamEntry.locator("summary").click();
  await expect(memberTeamEntry.getByRole("link")).toHaveCount(2);
  await expect(memberTeamEntry.getByRole("link", { name: "管理态势", exact: true })).toHaveCount(0);
  await expect(memberTeamEntry.getByRole("link", { name: "协作规则", exact: true })).toHaveCount(0);

  await openAs(page, "", `${personalBaseURL}/?view=today`);
  const personalPrimary = page.locator(".workspace-nav .nav-links > .nav-link");
  await expect(personalPrimary).toHaveCount(2);
  await expect(personalPrimary.locator(".nav-title")).toHaveText(["今天", "项目"]);
  await expect(page.locator("details.team-entry")).toHaveCount(0);
});

test("Team Review preserves evidence order and every reading surface", async ({ page }) => {
  await openAs(page, "token-owner", `/?team=${workspaceId}&view=review`);
  const review = page.locator(".team-review-workspace");
  await expect(review.getByRole("heading", { name: "复盘与成长轨迹", exact: true })).toBeVisible();
  await expect(review.locator(".review-daily-panel")).toContainText("今日完成 0 项、提交结果 1 条。");
  await expect(review.locator(".review-daily-panel")).toContainText("确认本周交付方案：已建立首轮验收基线");
  await expect(review.locator(".review-weekly-panel")).toContainText("过去 7 天：完成 0 项任务、提交 1 条结果、启动 0 次、新增阻塞 0 次。");
  await expect(review.locator(".review-history-panel")).toContainText("今日计划 · 回归负责人");
  await expect(review.locator(".review-growth-panel")).toContainText("继续用真实证据收口每日工作。");

  const sectionOrder = await review.locator(".team-review-grid > section").evaluateAll((sections) =>
    sections.map((section) => section.className),
  );
  expect(sectionOrder).toEqual([
    "card dashboard-focus-panel review-daily-panel",
    "card dashboard-focus-panel review-weekly-panel",
    "card dashboard-focus-panel review-history-panel",
    "card dashboard-focus-panel review-growth-panel",
  ]);
  const cardSoup = await review.locator(".team-review-grid section, .team-review-grid article, .team-review-grid div").evaluateAll((elements) => {
    const hasWidth = (value) => Number.parseFloat(value) > 0;
    return elements.reduce((counts, element) => {
      const style = getComputedStyle(element);
      const fullOutline = [
        style.borderTopWidth,
        style.borderRightWidth,
        style.borderBottomWidth,
        style.borderLeftWidth,
      ].every(hasWidth);
      const rounded = [
        style.borderTopLeftRadius,
        style.borderTopRightRadius,
        style.borderBottomRightRadius,
        style.borderBottomLeftRadius,
      ].some(hasWidth);
      if (fullOutline) counts.fullOutline += 1;
      if (rounded) counts.rounded += 1;
      if (style.boxShadow !== "none") counts.shadow += 1;
      return counts;
    }, { fullOutline: 0, rounded: 0, shadow: 0 });
  });
  expect(cardSoup).toEqual({ fullOutline: 0, rounded: 0, shadow: 0 });
  await expectNoOverflow(page, "Team Review should not overflow the active viewport");
});

test("Team secondary views preserve utility, resource, trace, and boundary contracts", async ({ page }) => {
  const cardSoup = async (root) => root.locator("section, article, div").evaluateAll((elements) => {
    const visible = (value) => Number.parseFloat(value) > 0;
    return elements.reduce((counts, element) => {
      const style = getComputedStyle(element);
      if ([
        style.borderTopWidth,
        style.borderRightWidth,
        style.borderBottomWidth,
        style.borderLeftWidth,
      ].every(visible)) counts.fullOutline += 1;
      if ([
        style.borderTopLeftRadius,
        style.borderTopRightRadius,
        style.borderBottomRightRadius,
        style.borderBottomLeftRadius,
      ].some(visible)) counts.rounded += 1;
      if (style.boxShadow !== "none") counts.shadow += 1;
      return counts;
    }, { fullOutline: 0, rounded: 0, shadow: 0 });
  });

  await openAs(page, "token-owner", `/?team=${workspaceId}&view=tools`);
  const tools = page.locator(".workspace-section").first();
  await expect(tools.getByRole("heading", { name: "需要时再调用", exact: true })).toBeVisible();
  for (const [name, target] of [
    ["管理态势", `/management/${workspaceId}`],
    ["团队成员", `/settings/members?team=${workspaceId}`],
    ["账号与绑定", `/settings/integrations?team=${workspaceId}`],
    ["工作协同规则", `/settings/workflows?team=${workspaceId}`],
    ["知识库", `/?team=${workspaceId}&view=knowledge`],
    ["执行记录", `/?team=${workspaceId}&view=runs`],
  ]) await expect(tools.getByRole("link", { name: new RegExp(`^${name}`) })).toHaveAttribute("href", target);
  await expect(tools.getByText("服务器尚未配置销售助手地址和签名密钥。")).toBeVisible();
  expect(await cardSoup(tools)).toEqual({ fullOutline: 1, rounded: 1, shadow: 0 });
  await expectNoOverflow(page, "Team Tools should not overflow the viewport");

  await openAs(page, "token-member", `/?team=${workspaceId}&view=tools`);
  await expect(page.getByRole("link", { name: /^管理态势/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^工作协同规则/ })).toHaveCount(0);
  await expect(page.locator(".tool-shortcut")).toHaveCount(4);

  await openAs(page, "token-owner", `/?team=${workspaceId}&view=knowledge`);
  const knowledge = page.locator(".workspace-section").first();
  await expect(knowledge.getByRole("heading", { name: "当前可见知识", exact: true })).toBeVisible();
  const knowledgeRow = knowledge.locator(".knowledge-card").first();
  await expect(knowledgeRow).toContainText("团队");
  await expect(knowledgeRow).toContainText("回归验收说明");
  await expect(knowledgeRow).toContainText("confirmed");
  expect(await cardSoup(knowledge)).toEqual({ fullOutline: 0, rounded: 0, shadow: 0 });
  await expectNoOverflow(page, "Team Knowledge should not overflow the viewport");

  await openAs(page, "token-owner", `/?team=${workspaceId}&view=runs`);
  const runs = page.locator(".workspace-section").first();
  await expect(runs.getByRole("heading", { name: "团队执行记录", exact: true })).toBeVisible();
  const runRow = runs.locator("#team-run-eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee");
  await expect(runRow).toContainText("accepted");
  await expect(runRow).toContainText("确认本周交付方案");
  await expect(runRow).toContainText("继续用真实证据收口每日工作。");
  const runWidths = await runRow.evaluate((element) => ({
    row: element.getBoundingClientRect().width,
    status: element.querySelector(".status-pill").getBoundingClientRect().width,
  }));
  expect(runWidths.status).toBeLessThan(runWidths.row / 2);
  expect(await cardSoup(runs)).toEqual({ fullOutline: 0, rounded: 0, shadow: 0 });
  await expectNoOverflow(page, "Team Runs should not overflow the viewport");

  await openAs(page, "token-owner", `/?team=${workspaceId}&view=content`);
  const content = page.locator(".team-content-boundary");
  await expect(content.getByRole("heading", { name: "内容运营仍属于个人流程", exact: true })).toBeVisible();
  await expect(content).toContainText("团队 Workspace 不会自动读取或共享个人内容素材。");
  await expect(content.getByRole("link", { name: "回到本地个人工作台", exact: true })).toHaveAttribute("href", "/?view=content");
  expect(await cardSoup(content)).toEqual({ fullOutline: 0, rounded: 0, shadow: 0 });
  await expectNoOverflow(page, "Team Content should not overflow the viewport");
});

test("Management preserves evidence authority, read-only drill-down, role access, and V5 density", async ({ page }) => {
  await openAs(page, "token-owner-populated", `/management/${workspaceId}`);
  const management = page.locator("main.management-page");
  await expect(management.getByRole("heading", { name: "浏览器回归团队 管理驾驶舱" })).toBeVisible();
  for (const heading of [
    /今天需要管理者介入的/,
    "证据式成长轨迹",
    "AI 管理洞察",
    "需要管理者介入的事项",
    "项目健康度",
    "团队项目结果",
    "成员任务范围",
    "候选验收与项目复盘",
  ]) await expect(management.getByRole("heading", { name: heading })).toBeVisible();

  await expect(management.locator(".management-attention .management-link-list > a").first()).toHaveAttribute("href", /view=projects/);
  await expect(management.locator(".management-risk-group .management-link-list > a").first()).toHaveAttribute("href", /view=projects/);
  await expect(management.locator(".management-project .management-object-link").first()).toHaveAttribute("href", /view=projects/);
  await expect(management.locator(".management-candidate-group")).toContainText("候选");
  await expect(management.locator(".management-candidate-group .management-link-list > a").first()).toHaveAttribute("href", /view=runs/);
  await expect(management.locator(".management-retro-group")).toContainText("已完成交付清单");
  await expect(management.locator(".management-repeated")).toContainText("等待测试环境恢复");
  await expect(management.locator(".workspace-shell form")).toHaveCount(0);

  const cardSoup = await management.locator(".workspace-shell section, .workspace-shell article").evaluateAll((elements) => {
    const positive = (value) => Number.parseFloat(value) > 0;
    const outlined = (element) => {
      const style = getComputedStyle(element);
      return [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth].every(positive);
    };
    const counts = { visible: 0, fullOutline: 0, rounded: 0, shadow: 0, maxNesting: 0 };
    for (const element of elements) {
      if (!element.getClientRects().length) continue;
      counts.visible += 1;
      const style = getComputedStyle(element);
      if (outlined(element)) counts.fullOutline += 1;
      if ([style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius].some(positive)) counts.rounded += 1;
      if (style.boxShadow !== "none") counts.shadow += 1;
      let depth = outlined(element) ? 1 : 0;
      for (let parent = element.parentElement?.closest("section, article"); parent; parent = parent.parentElement?.closest("section, article")) {
        if (outlined(parent)) depth += 1;
      }
      counts.maxNesting = Math.max(counts.maxNesting, depth);
    }
    return counts;
  });
  expect(cardSoup.fullOutline).toBeLessThanOrEqual(5);
  expect(cardSoup.rounded).toBeLessThanOrEqual(5);
  expect(cardSoup.shadow).toBe(0);
  expect(cardSoup.maxNesting).toBeLessThanOrEqual(1);
  await expectNoOverflow(page, "Management should not overflow the active viewport");

  await management.locator(".management-attention .management-link-list > a").first().click();
  await expect(page).toHaveURL(/view=projects/);
  await expect(page.locator("main.team-workspace-app")).toBeVisible();

  for (const token of ["token-owner", "token-admin", "token-boss", "token-manager"]) {
    await openAs(page, token, `/management/${workspaceId}`);
    await expect(page.locator("main.management-page")).toBeVisible();
  }

  await openAs(page, "token-boss", `/management/${workspaceId}`);
  await expect(page.locator(".management-report-command").getByRole("link", { name: "工作协同规则" })).toHaveAttribute("href", `/settings/workflows?team=${workspaceId}`);

  await openAs(page, "token-manager", `/management/${workspaceId}`);
  await expect(page.locator(".management-report-command").getByRole("link", { name: "查看复盘记录" })).toHaveAttribute("href", `/?team=${workspaceId}&view=review`);
  await expect(page.locator(".management-member")).toHaveCount(1);
  await expect(page.locator(".management-member")).toContainText("回归成员");

  await openAs(page, "token-member", `/management/${workspaceId}`);
  await expect(page.locator("main.management-page")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "当前无法读取团队管理数据" })).toBeVisible();
  await expect(page.getByText("当前角色无权查看管理驾驶舱")).toBeVisible();
});

test("owner member and settings pages render their core forms and dialogs", async ({ page }) => {
  await openAs(page, "token-owner", `/settings/members?team=${workspaceId}`);
  await expect(page.getByRole("heading", { name: "团队成员" })).toBeVisible();
  await expect(page.getByRole("button", { name: "＋ 添加成员" })).toBeVisible();
  await page.getByRole("button", { name: "＋ 添加成员" }).click();
  const memberDialog = page.getByRole("dialog", { name: "添加员工" });
  await expect(memberDialog).toBeVisible();
  await memberDialog.getByRole("button", { name: "关闭添加员工" }).click();
  await expect(memberDialog).toBeHidden();

  await openAs(page, "token-owner", `/settings/workflows?team=${workspaceId}`);
  await expect(page.getByRole("heading", { name: "工作协同规则" })).toBeVisible();
  await expect(page.getByLabel("规则名称").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "保存这条规则" })).toBeVisible();

  await openAs(page, "token-owner", `/settings/integrations?team=${workspaceId}`);
  await expect(page.getByRole("heading", { name: "账号与集成" })).toBeVisible();
  await expect(page.getByText("Supabase 账号与协作", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "管理团队成员" })).toBeVisible();
});

test("role-dependent surfaces stay visible for owner and hidden for member", async ({ page }) => {
  await openAs(page, "token-owner", `/?team=${workspaceId}&view=today`);
  const ownerTeamEntry = page.locator("details.team-entry");
  await ownerTeamEntry.locator("summary").click();
  await expect(ownerTeamEntry.getByRole("link", { name: "管理态势", exact: true })).toBeVisible();
  await expect(ownerTeamEntry.getByRole("link", { name: "协作规则", exact: true })).toBeVisible();

  await openAs(page, "token-member", `/?team=${workspaceId}&view=today`);
  const memberTeamEntry = page.locator("details.team-entry");
  await memberTeamEntry.locator("summary").click();
  await expect(memberTeamEntry.getByRole("link", { name: "管理态势", exact: true })).toHaveCount(0);
  await expect(memberTeamEntry.getByRole("link", { name: "协作规则", exact: true })).toHaveCount(0);

  await openAs(page, "token-member", `/settings/members?team=${workspaceId}`);
  await expect(page.getByRole("heading", { name: "我的组织信息" })).toBeVisible();
  await expect(page.getByRole("button", { name: "＋ 添加成员" })).toHaveCount(0);
  await expect(page.getByText("普通成员只能查看自己的组织信息")).toBeVisible();

  await openAs(page, "token-member", `/settings/workflows?team=${workspaceId}`);
  await expect(page).toHaveURL(new RegExp(`team=${workspaceId}.*view=today.*notice=permission-denied`));
  await expect(page.getByText("当前角色无权执行这项操作，服务端已拒绝。")).toBeVisible();
});

test("Settings workbench preserves role authority, connection truth, rule disclosure, and local lifecycle safety", async ({ page }) => {
  await openAs(page, "token-owner", `/settings/members?team=${workspaceId}`);
  const members = page.locator("main.settings-page .members-settings-shell");
  await expect(members.getByRole("heading", { name: "团队成员", exact: true })).toBeVisible();
  await expect(members.locator(".account-member-row")).toHaveCount(2);
  const managedMember = members.locator(".account-member-row").filter({
    has: page.locator('select[name="role"]'),
  });
  await expect(managedMember.locator(".member-detail-grid strong").first()).toHaveText("回归成员");
  await expect(managedMember.getByLabel("角色")).toBeVisible();
  await expect(managedMember.getByLabel("业务身份")).toBeVisible();
  await managedMember.getByRole("button", { name: "配置组织" }).click();
  const orgDialog = page.getByRole("dialog", { name: "组织配置：回归成员" });
  await expect(orgDialog.getByLabel("岗位")).toBeVisible();
  await orgDialog.getByRole("button", { name: "关闭组织配置：回归成员" }).click();
  await managedMember.getByText("移出团队", { exact: true }).click();
  await expect(managedMember.getByRole("button", { name: "确认移出当前团队" })).toBeVisible();
  await managedMember.getByText("移出团队", { exact: true }).click();
  expect(await settingsCardSoup(members)).toMatchObject({ fullOutline: 2, rounded: 2, shadow: 0, maxNesting: 1 });

  await openAs(page, "token-admin", `/settings/members?team=${workspaceId}`);
  const protectedOwner = page.locator(".account-member-row").first();
  await expect(protectedOwner.locator(".member-detail-grid strong").first()).toContainText("回归负责人");
  await expect(protectedOwner.getByRole("button", { name: "配置组织" })).toHaveCount(0);
  await expect(protectedOwner.getByText("移出团队", { exact: true })).toHaveCount(0);

  await openAs(page, "token-owner", `${settingsUnavailableBaseURL}/settings/members?team=${workspaceId}`);
  await expect(page.getByText("未配置服务端账号创建能力。请在服务器配置 SUPABASE_SERVICE_ROLE_KEY。")).toBeVisible();
  await page.getByRole("button", { name: "＋ 添加成员" }).click();
  await expect(page.getByRole("button", { name: "未配置服务端账号创建能力" })).toBeDisabled();
  await page.getByRole("dialog", { name: "添加员工" }).getByRole("button", { name: "关闭添加员工" }).click();

  await openAs(page, "token-owner", `/settings/workflows?team=${workspaceId}`);
  const workflows = page.locator("main.settings-page .settings-workflow-shell");
  await expect(workflows.getByText("现有规则", { exact: true })).toBeVisible();
  await expect(workflows.getByText("已绑定飞书", { exact: true })).toBeVisible();
  const currentRule = workflows.locator("details.workflow-rule").first();
  await expect(currentRule).toHaveAttribute("open", "");
  for (const label of ["规则名称", "类型", "可见范围", "首次询问", "再次提醒", "截止时间", "周报截止星期", "适用成员", "汇总接收人"]) {
    await expect(currentRule.getByLabel(label)).toBeVisible();
  }
  const newRule = workflows.locator("details.workflow-rule-new");
  await newRule.locator("summary").click();
  await expect(newRule.getByRole("button", { name: "创建协同规则" })).toBeVisible();
  await newRule.locator("summary").click();
  expect(await settingsCardSoup(workflows)).toMatchObject({ fullOutline: 0, rounded: 0, shadow: 0, maxNesting: 0 });

  await openAs(page, "token-boss", `/settings/workflows?team=${workspaceId}`);
  await expect(page.locator("main.settings-page")).toBeVisible();
  await openAs(page, "token-manager", `/settings/workflows?team=${workspaceId}`);
  await expect(page).toHaveURL(new RegExp(`team=${workspaceId}.*view=today.*notice=permission-denied`));

  await openAs(page, "token-owner", `/settings/integrations?team=${workspaceId}`);
  const integrations = page.locator("main.settings-page .account-settings-shell");
  await expect(integrations.getByRole("heading", { name: "账号与集成", exact: true })).toBeVisible();
  await expect(integrations.locator(".integration-grid > article")).toHaveCount(3);
  await expect(integrations.getByText("凭据已齐全，仍需启动并在线验收", { exact: true })).toBeVisible();
  await expect(integrations.getByText("状态 未在线验收", { exact: true })).toBeVisible();
  await integrations.getByRole("button", { name: "＋ 创建团队工作台" }).click();
  const workspaceDialog = page.getByRole("dialog", { name: "创建团队工作台" });
  await expect(workspaceDialog.getByLabel("工作台名称")).toBeVisible();
  await workspaceDialog.getByRole("button", { name: "关闭创建团队工作台" }).click();
  await integrations.getByRole("button", { name: "＋ 新建部门" }).click();
  const departmentDialog = page.getByRole("dialog", { name: "新建部门" });
  await expect(departmentDialog.getByLabel("部门名称")).toBeVisible();
  await departmentDialog.getByRole("button", { name: "关闭新建部门" }).click();
  await expect(integrations.locator(".ai-provider-settings")).toBeVisible();
  expect(await settingsCardSoup(integrations)).toMatchObject({ fullOutline: 2, rounded: 2, shadow: 0, maxNesting: 1 });

  await openAs(page, "token-member", `/settings/integrations?team=${workspaceId}`);
  await expect(page.getByRole("link", { name: "查看我的组织信息" })).toBeVisible();
  await expect(page.getByRole("button", { name: "＋ 新建部门" })).toHaveCount(0);
  await expect(page.locator(".ai-provider-settings")).toHaveCount(0);

  await openAs(page, "", "/settings/workspaces");
  const localWorkspaces = page.locator("main.settings-page .workspace-settings-shell");
  await expect(localWorkspaces.getByRole("heading", { name: "管理工作台", exact: true })).toBeVisible();
  await expect(localWorkspaces.getByRole("heading", { name: "使用中", exact: true })).toBeVisible();
  await expect(localWorkspaces.getByRole("heading", { name: "已归档", exact: true })).toBeVisible();
  const defaultWorkspace = localWorkspaces.locator(".workspace-default-row");
  await expect(defaultWorkspace).toContainText("主工作台不可删除");
  await expect(defaultWorkspace.locator("form, details")).toHaveCount(0);
  const activeWorkspace = localWorkspaces.locator(".workspace-management-row").filter({ hasText: "内容运营工作台" });
  await expect(activeWorkspace.getByLabel("工作台名称")).toHaveValue("内容运营工作台");
  await expect(activeWorkspace.getByRole("button", { name: "归档工作台" })).toBeVisible();
  await activeWorkspace.getByText("永久删除", { exact: true }).click();
  await expect(activeWorkspace.getByLabel("输入“内容运营工作台”确认")).toBeVisible();
  await expect(activeWorkspace.getByRole("button", { name: "永久删除这个工作台" })).toBeVisible();
  const archivedWorkspace = localWorkspaces.locator(".workspace-management-row").filter({ hasText: "历史交付工作台" });
  await expect(archivedWorkspace.getByRole("button", { name: "恢复到切换菜单" })).toBeVisible();
  expect(await settingsCardSoup(localWorkspaces)).toMatchObject({ fullOutline: 3, rounded: 3, shadow: 0, maxNesting: 1 });
  await expectNoOverflow(page, "Settings Workspaces should not overflow the viewport");
});
