import { expect, test } from "@playwright/test";

const personalBaseURL = "http://127.0.0.1:3311";
const personalKnowledgeBaseURL = "http://127.0.0.1:3313";
const personalKnowledgeTodayBaseURL = "http://127.0.0.1:3314";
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
  expect(runtimeErrors.get(page), "Personal Knowledge emitted a runtime error").toEqual([]);
  await expect(page.locator("body")).not.toContainText(/ReferenceError|is not defined/);
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow, "Personal Knowledge should not overflow the active viewport").toBeLessThanOrEqual(1);
});

async function openDirectRoute(page, path) {
  const response = await page.goto(path);
  expect(response?.status(), `GET ${path}`).toBeLessThan(400);
  await expect(page.locator("main")).toBeVisible();
  await expect(page.locator("#knowledge")).toBeVisible();
  await expect(page.getByRole("heading", { name: "知识与 AI", exact: true })).toBeVisible();
}

async function openAndCloseDialog(page, triggerName, dialogName) {
  await page.getByRole("button", { name: triggerName, exact: true }).first().click();
  const dialog = page.getByRole("dialog", { name: dialogName, exact: true });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: `关闭${dialogName}`, exact: true }).click();
  await expect(dialog).toBeHidden();
  return dialog;
}

const directRouteCases = [
  {
    name: "overview",
    url: `${personalKnowledgeBaseURL}/?view=knowledge`,
    serverOnly: true,
    assertSurface: async (page) => {
      await expect(page.locator(".knowledge-overview")).toBeVisible();
      const questionsLink = page.getByRole("link", { name: "处理待确认", exact: true });
      await expect(questionsLink).toHaveAttribute("href", "/?view=knowledge&review=questions");
      await expect(page.getByRole("link", { name: "开始本轮整理", exact: true })).toHaveAttribute(
        "href",
        "/?view=knowledge&knowledge=organize",
      );
      await questionsLink.focus();
      await expect(questionsLink).toBeFocused();
    },
  },
  {
    name: "organize",
    url: `${personalBaseURL}/?view=knowledge&knowledge=organize`,
    serverOnly: true,
    assertSurface: async (page) => {
      await expect(page.getByRole("heading", { name: "从真实待整理目录生成提案", exact: true })).toBeVisible();
      await expect(page.getByText("0 份可选", { exact: true })).toBeVisible();
      await expect(page.getByText("真实待整理目录当前为空。", { exact: true })).toBeVisible();
      const backLink = page.getByRole("link", { name: "返回总览", exact: true });
      await backLink.focus();
      await expect(backLink).toBeFocused();
    },
  },
  {
    name: "batch running",
    url: `${personalKnowledgeBaseURL}/?view=knowledge&knowledge=organize&batch=knowledge-batch-running`,
    serverOnly: true,
    assertSurface: async (page) => {
      await expect(page.getByRole("heading", { name: "最近批次 · knowledge-batch-running", exact: true })).toBeVisible();
      await expect(page.getByText("running", { exact: true })).toBeVisible();
      const backLink = page.getByRole("link", { name: "返回总览", exact: true });
      await backLink.focus();
      await expect(backLink).toBeFocused();
    },
  },
  {
    name: "batch ready",
    url: `${personalKnowledgeBaseURL}/?view=knowledge&knowledge=organize&batch=knowledge-batch-ready`,
    assertSurface: async (page) => {
      await expect(page.getByRole("heading", { name: "最近批次 · knowledge-batch-ready", exact: true })).toBeVisible();
      await expect(page.getByText("待确认提案", { exact: true })).toBeVisible();
      await expect(page.getByRole("heading", { name: "03_产品体系库/人工确认知识工作台.md", exact: true })).toBeVisible();
      const applyButton = page.getByRole("button", { name: "应用本轮决定", exact: true });
      await expect(page.getByRole("combobox", { name: "本轮决定" })).toHaveValue("apply");
      await applyButton.focus();
      await expect(applyButton).toBeFocused();
    },
  },
  {
    name: "batch failed",
    url: `${personalKnowledgeBaseURL}/?view=knowledge&knowledge=organize&batch=knowledge-batch-failed`,
    serverOnly: true,
    assertSurface: async (page) => {
      await expect(page.getByText("生成失败", { exact: true })).toBeVisible();
      await expect(page.getByText(/正式知识未发生修改/)).toBeVisible();
      const backLink = page.getByRole("link", { name: "返回总览", exact: true });
      await backLink.focus();
      await expect(backLink).toBeFocused();
    },
  },
  {
    name: "distill",
    url: `${personalKnowledgeBaseURL}/?view=knowledge&knowledge=distill`,
    assertSurface: async (page) => {
      await expect(page.getByRole("heading", { name: "先记录真实判断，不直接改正式知识", exact: true })).toBeVisible();
      const title = page.getByPlaceholder("这条思考的标题");
      await title.click();
      await title.fill("浏览器合同仅填写不提交");
      await expect(title).toHaveValue("浏览器合同仅填写不提交");
      await expect(page.getByRole("button", { name: "保存为待提交", exact: true })).toBeVisible();
    },
  },
  {
    name: "questions",
    url: `${personalKnowledgeBaseURL}/?view=knowledge&review=questions`,
    assertSurface: async (page) => {
      const title = "什么证据足以支持这条知识进入正式模块？";
      await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
      await page.getByRole("button", { name: "回答问题", exact: true }).first().click();
      const dialogName = `回答：${title}`;
      const dialog = page.getByRole("dialog", { name: dialogName, exact: true });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByText(/提交后先进入待确认/)).toBeVisible();
      await dialog.getByRole("button", { name: `关闭${dialogName}`, exact: true }).click();
      await expect(dialog).toBeHidden();
    },
  },
  {
    name: "documents review",
    url: `${personalKnowledgeBaseURL}/?view=knowledge&review=documents&doc=review`,
    assertSurface: async (page) => {
      const title = "待复核的交付案例";
      await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
      await page.getByRole("button", { name: "复核文档", exact: true }).first().click();
      const dialogName = `复核：${title}`;
      const dialog = page.getByRole("dialog", { name: dialogName, exact: true });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByText("待复核原文节选", { exact: true })).toBeVisible();
      await expect(dialog.getByRole("button", { name: "确认无误，完成复核", exact: true })).toBeVisible();
      await expect(dialog.getByLabel("需要修改什么")).toBeVisible();
      await dialog.getByRole("button", { name: `关闭${dialogName}`, exact: true }).click();
      await expect(dialog).toBeHidden();
    },
  },
  {
    name: "documents draft",
    url: `${personalKnowledgeBaseURL}/?view=knowledge&review=documents&doc=draft`,
    assertSurface: async (page) => {
      const title = "草稿中的产品判断";
      await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
      await expect(page.locator(".review-reason.reason-draft")).toHaveText("草稿待确认");
      await openAndCloseDialog(page, "复核文档", `复核：${title}`);
    },
  },
  {
    name: "documents gaps",
    url: `${personalKnowledgeBaseURL}/?view=knowledge&review=documents&doc=gaps`,
    assertSurface: async (page) => {
      const title = "证据尚不足的表达偏好";
      await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
      await expect(page.locator(".review-reason.reason-gaps")).toHaveText("证据不足");
      await openAndCloseDialog(page, "复核文档", `复核：${title}`);
    },
  },
  {
    name: "intakes",
    url: `${personalKnowledgeBaseURL}/?view=knowledge&review=intakes`,
    assertSurface: async (page) => {
      await expect(page.getByRole("heading", { name: "真实判断：先核验证据再确认", exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "送入待蒸馏区", exact: true }).first()).toBeVisible();
      await page.getByRole("button", { name: "批量处理 2 条", exact: true }).click();
      const dialogName = "批量送入知识库待蒸馏区";
      const dialog = page.getByRole("dialog", { name: dialogName, exact: true });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByText(/保留草稿和低证据等级，不会自动变成已确认事实/)).toBeVisible();
      await dialog.getByRole("button", { name: `关闭${dialogName}`, exact: true }).click();
      await expect(dialog).toBeHidden();
    },
  },
];

test.describe("Personal Knowledge direct route contracts", () => {
  for (const route of directRouteCases) {
    test(`direct ${route.name}`, async ({ page }, testInfo) => {
      if (route.serverOnly) {
        testInfo.annotations.push({
          type: "interaction",
          description: "SERVER-ONLY SURFACE — focusable product control verified without mutation",
        });
      }
      await openDirectRoute(page, route.url);
      await route.assertSurface(page);
    });
  }
});

test("Personal Knowledge uses real Links from overview through questions, documents, and intakes", async ({ page }) => {
  await openDirectRoute(page, `${personalKnowledgeBaseURL}/?view=knowledge`);

  await page.getByRole("link", { name: "处理待确认", exact: true }).click();
  await expect(page).toHaveURL(/\?view=knowledge&review=questions$/);
  await expect(page.getByRole("heading", { name: "什么证据足以支持这条知识进入正式模块？", exact: true })).toBeVisible();

  await page.getByRole("link", { name: /待复核文档/ }).click();
  await expect(page).toHaveURL(/\?view=knowledge&review=documents$/);
  await expect(page.getByRole("heading", { name: "待复核的交付案例", exact: true })).toBeVisible();

  await page.getByRole("link", { name: /待整理判断/ }).click();
  await expect(page).toHaveURL(/\?view=knowledge&review=intakes$/);
  await openAndCloseDialog(page, "批量处理 2 条", "批量送入知识库待蒸馏区");
});

test("Personal Today uses the real Knowledge metric Link to intakes", async ({ page }) => {
  const response = await page.goto(`${personalKnowledgeTodayBaseURL}/?view=today`);
  expect(response?.status()).toBeLessThan(400);
  await expect(page.locator("main")).toBeVisible();

  await page.getByRole("link", { name: /知识待确认/ }).click();
  await expect(page).toHaveURL(/\?view=knowledge&review=intakes$/);
  await expect(page.getByRole("heading", { name: "真实判断：先核验证据再确认", exact: true })).toBeVisible();
  await openAndCloseDialog(page, "批量处理 2 条", "批量送入知识库待蒸馏区");
});

test("Personal Knowledge direct intakes survives reload and keeps its dialog interactive", async ({ page }) => {
  await openDirectRoute(page, `${personalKnowledgeBaseURL}/?view=knowledge&review=intakes`);
  const response = await page.reload();
  expect(response?.status()).toBeLessThan(400);
  await expect(page.getByRole("heading", { name: "真实判断：先核验证据再确认", exact: true })).toBeVisible();
  await openAndCloseDialog(page, "批量处理 2 条", "批量送入知识库待蒸馏区");
});

test("Personal Knowledge uses a real Link from document gaps to intakes", async ({ page }) => {
  await openDirectRoute(page, `${personalKnowledgeBaseURL}/?view=knowledge&review=documents&doc=gaps`);
  await expect(page.getByRole("heading", { name: "证据尚不足的表达偏好", exact: true })).toBeVisible();
  await page.getByRole("link", { name: /待整理判断/ }).click();
  await expect(page).toHaveURL(/\?view=knowledge&review=intakes$/);
  await openAndCloseDialog(page, "批量处理 2 条", "批量送入知识库待蒸馏区");
});
