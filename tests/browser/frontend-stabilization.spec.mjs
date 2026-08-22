import { expect, test } from "@playwright/test";

const workspaceId = "11111111-1111-4111-8111-111111111111";
const baseHost = "127.0.0.1";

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
  await resultButton.press("Enter");
  const dialog = page.getByRole("dialog", { name: "提交结果：确认本周交付方案" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "关闭提交结果：确认本周交付方案" }).click();
  await expect(dialog).toBeHidden();

  await page.locator(".drawer-close").click();
  await expect(page.locator(".task-edit-drawer")).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`team=${workspaceId}.*view=today`));
});

test("TopNav reaches every primary team view and each view has a visible body", async ({ page }) => {
  await openAs(page, "token-owner", `/?team=${workspaceId}&view=today`);
  const views = [
    ["项目", "团队项目推进", "projects"],
    ["复盘", "复盘与成长轨迹", "review"],
    ["更多", "需要时再调用", "tools"],
    ["我的工作", "我的工作", "today"],
  ];
  for (const [linkName, heading, view] of views) {
    await page.getByRole("link", { name: linkName, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`view=${view}`));
    await expect(page.getByRole("heading", { name: heading, exact: true }).first()).toBeVisible();
    await expect(page.locator(".workspace-section").first()).toBeVisible();
  }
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
  await openAs(page, "token-owner", `/?team=${workspaceId}&view=tools`);
  await expect(page.getByRole("link", { name: "管理态势", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /工作协同规则/ })).toBeVisible();

  await openAs(page, "token-member", `/?team=${workspaceId}&view=tools`);
  await expect(page.getByRole("link", { name: /管理态势/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /工作协同规则/ })).toHaveCount(0);

  await openAs(page, "token-member", `/settings/members?team=${workspaceId}`);
  await expect(page.getByRole("heading", { name: "我的组织信息" })).toBeVisible();
  await expect(page.getByRole("button", { name: "＋ 添加成员" })).toHaveCount(0);
  await expect(page.getByText("普通成员只能查看自己的组织信息")).toBeVisible();

  await openAs(page, "token-member", `/settings/workflows?team=${workspaceId}`);
  await expect(page).toHaveURL(new RegExp(`team=${workspaceId}.*view=today.*notice=permission-denied`));
  await expect(page.getByText("当前角色无权执行这项操作，服务端已拒绝。")).toBeVisible();
});
