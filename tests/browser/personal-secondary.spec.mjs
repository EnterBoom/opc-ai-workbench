import { expect, test } from "@playwright/test";

const personalSecondaryBaseURL = "http://127.0.0.1:3315";

function watchRuntime(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function openSecondary(page, view) {
  const errors = watchRuntime(page);
  const response = await page.goto(`${personalSecondaryBaseURL}/?view=${view}`, { waitUntil: "domcontentloaded" });
  expect(response?.status()).toBeLessThan(400);
  await expect(page.locator(".personal-workspace-app")).toBeVisible();
  return errors;
}

async function expectRuntimeClean(page, errors) {
  await expect(page.locator("body")).not.toContainText(/ReferenceError|is not defined|Minified React error #418/);
  const overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
  expect(overflow).toBe(0);
  expect(errors).toEqual([]);
}

test("Personal Content keeps the five-stage workflow and project handoff", async ({ page }) => {
  const errors = await openSecondary(page, "content");
  const content = page.locator(".personal-content-workflow");
  await expect(content).toBeVisible();
  await expect(content.getByRole("heading", { name: "内容运营闭环", exact: true })).toBeVisible();
  await expect(content.locator(".flow-step strong")).toHaveText(["草稿", "已预测", "已拍摄", "已发布", "已复盘"]);
  const item = content.locator(".content-item").first();
  await expect(item.locator(".status-pill")).toBeVisible();
  await expect(item.getByRole("heading")).toBeVisible();
  await expect(item.locator(":scope > p:not(.path-line)")).toBeVisible();
  await expect(item.locator(".path-line")).toBeVisible();
  await expect(item.getByRole("link", { name: "把这一步加入项目", exact: true })).toHaveAttribute("href", /view=projects&create=task/);
  await expect(content.getByRole("link", { name: "＋ 新建内容任务", exact: true })).toHaveAttribute("href", /view=projects&create=task/);
  await expectRuntimeClean(page, errors);
});

test("Personal Runs protects four states and native evidence disclosure without accepting", async ({ page }) => {
  const errors = await openSecondary(page, "runs");
  const runs = page.locator(".personal-runs-evidence");
  await expect(runs).toBeVisible();
  await expect(runs.getByRole("heading", { name: "执行记录与验收", exact: true })).toBeVisible();
  for (const [id, label] of [
    ["personal-run-proposed", "待验收"],
    ["personal-run-accepted", "已采用"],
    ["personal-run-failed", "失败"],
    ["personal-run-running", "运行中"],
  ]) {
    await expect(runs.locator(`#run-${id} .status-pill`)).toHaveText(label);
  }

  const proposed = runs.locator("#run-personal-run-proposed");
  const accept = proposed.getByRole("button", { name: "采用产物并进入复核", exact: true });
  await expect(accept).toBeVisible();
  await expect(accept).toBeEnabled();
  await expect(runs.locator("#run-personal-run-accepted")).not.toContainText("采用产物并进入复核");

  const sourceDetails = proposed.locator("details").first();
  await sourceDetails.locator("summary").click();
  await expect(sourceDetails).toHaveAttribute("open", "");
  await sourceDetails.locator("summary").click();
  await expect(sourceDetails).not.toHaveAttribute("open", "");

  const acceptedArtifact = runs.locator("#run-personal-run-accepted details").last();
  await acceptedArtifact.locator("summary").click();
  await expect(acceptedArtifact).toHaveAttribute("open", "");
  await acceptedArtifact.locator("summary").click();
  await expect(acceptedArtifact).not.toHaveAttribute("open", "");
  await expectRuntimeClean(page, errors);
});

test("Personal Review exposes daily and weekly evidence as a read-only surface", async ({ page }) => {
  const errors = await openSecondary(page, "review");
  const review = page.locator(".personal-review-workspace");
  await expect(review).toBeVisible();
  await expect(review.getByRole("heading", { name: "复盘与成长轨迹", exact: true })).toBeVisible();
  await expect(review.getByRole("heading", { name: /今日复盘/ })).toBeVisible();
  await expect(review.getByRole("heading", { name: /本周复盘/ })).toBeVisible();
  await expect(review.getByText(/今日完成 1 项、提交结果 1 条/)).toBeVisible();
  await expect(review.getByText(/阻塞：/)).toBeVisible();
  await expect(review.getByText(/下一步：/)).toBeVisible();
  await expect(review.getByText(/完成 Personal secondary V5 验收证据整理/)).toBeVisible();
  await expect(review.locator("li").filter({ hasText: /^完成：准备固定测试数据$/ })).toBeVisible();
  await expect(review.getByText(/反复阻塞：等待候选产物复核/)).toBeVisible();
  await expect(review.locator("form, button")).toHaveCount(0);
  await expectRuntimeClean(page, errors);
});
