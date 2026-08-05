import test from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseFeishuCommand } from "../lib/feishu.mjs";
import { buildMonthCalendar, normalizePlanningView } from "../lib/monthCalendar.mjs";

test("month calendar keeps cross-week plans and Feishu commands stay explicit", () => {
  const calendar = buildMonthCalendar([{
    id: "cross-week",
    kind: "project",
    title: "跨周项目",
    startDate: "2026-08-07",
    endDate: "2026-08-12",
    href: "/?view=projects"
  }], new Date("2026-08-04T12:00:00+08:00"));
  assert.equal(calendar.label, "2026年8月");
  assert.equal(calendar.weeks.flatMap((week) => week.segments).length, 2);
  assert.deepEqual(parseFeishuCommand("完成 3bffc9"), { type: "complete", reference: "3bffc9" });
  assert.deepEqual(parseFeishuCommand("等待 数据测算 | 缺少成交率"), { type: "wait", reference: "数据测算", blocker: "缺少成交率" });
  assert.equal(parseFeishuCommand("随便改一下").type, "unknown");
  assert.equal(normalizePlanningView("gantt"), "gantt");
  assert.equal(normalizePlanningView("unknown"), "month");
});

test("OPC state, knowledge index, content stages, and guarded runs", async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "opc-test-"));
  const projectRoot = path.join(temp, "project");
  const dataRoot = path.join(temp, "data");
  const knowledgeRoot = path.join(temp, "knowledge");
  process.env.OPC_PROJECT_ROOT = projectRoot;
  process.env.OPC_DATA_DIR = dataRoot;
  process.env.OPC_KNOWLEDGE_ROOT = knowledgeRoot;
  process.env.OPC_CODEX_BIN = path.join(temp, "missing-codex");
  process.env.OPC_CODEX_TIMEOUT_MS = "1000";

  await fs.mkdir(path.join(projectRoot, "scripts"), { recursive: true });
  await fs.mkdir(path.join(projectRoot, "predictions"), { recursive: true });
  await fs.mkdir(path.join(projectRoot, "videos"), { recursive: true });
  await fs.mkdir(path.join(knowledgeRoot, "05_工作流SOP库"), { recursive: true });
  await fs.mkdir(
    path.join(knowledgeRoot, "10_原始素材收件箱", "待整理"),
    { recursive: true }
  );
  await fs.writeFile(
    path.join(knowledgeRoot, "05_工作流SOP库", "内容SOP.md"),
    "---\ntitle: 内容SOP\nstatus: draft\nevidence_level: high\n---\n内容流程",
    "utf8"
  );
  await fs.writeFile(
    path.join(knowledgeRoot, "05_工作流SOP库", "已确认SOP.md"),
    "---\ntitle: 已确认SOP\nstatus: done\nevidence_level: high\n---\n已确认内容",
    "utf8"
  );
  await fs.writeFile(
    path.join(knowledgeRoot, "05_工作流SOP库", "待修改SOP.md"),
    "---\ntitle: 待修改SOP\nstatus: review\nevidence_level: high\n---\n她负责项目",
    "utf8"
  );
  await fs.writeFile(
    path.join(knowledgeRoot, "05_工作流SOP库", "失败回滚SOP.md"),
    "---\ntitle: 失败回滚SOP\nstatus: review\nevidence_level: high\n---\n失败时必须保留原文",
    "utf8"
  );
  for (const title of ["批量草稿A", "批量草稿B", "批量回滚A", "批量回滚B"]) {
    await fs.writeFile(
      path.join(knowledgeRoot, "05_工作流SOP库", `${title}.md`),
      `---\ntitle: ${title}\nstatus: draft\nevidence_level: medium\n---\n${title}正文`,
      "utf8"
    );
  }
  await fs.writeFile(
    path.join(knowledgeRoot, "05_工作流SOP库", "待回答SOP.md"),
    "---\ntitle: 待回答SOP\nstatus: done\nevidence_level: high\n---\n## 待确认\n\n1. 是否保留？",
    "utf8"
  );
  await fs.writeFile(
    path.join(knowledgeRoot, "05_工作流SOP库", "README.md"),
    "# 工程说明",
    "utf8"
  );
  await fs.mkdir(path.join(knowledgeRoot, "12_系统记录"), { recursive: true });
  await fs.mkdir(path.join(knowledgeRoot, "scripts"), { recursive: true });
  await fs.writeFile(path.join(knowledgeRoot, "scripts", "kb_status.py"), "print('ok')\n", "utf8");
  await fs.writeFile(
    path.join(knowledgeRoot, "12_系统记录", "QUESTIONS_待追问问题.md"),
    "# 待追问问题\n\n## 个人主档\n\n1. 最想使用的一句话介绍是什么？",
    "utf8"
  );
  await fs.writeFile(
    path.join(knowledgeRoot, "10_原始素材收件箱", "待整理", "待整理.md"),
    "---\ntitle: 待整理\nstatus: draft\n---\n原始材料",
    "utf8"
  );

  const opc = await import(`../lib/opc.mjs?test=${Date.now()}`);
  const todayBuckets = opc.buildToday({
    projects: [{ id: "active-project", status: "active" }],
    tasks: [
      { id: "waiting-overdue", projectId: "active-project", status: "waiting", dueAt: "2000-01-01" },
      { id: "actionable-overdue", projectId: "active-project", status: "in_progress", dueAt: "2000-01-01" },
      { id: "recommended", projectId: "active-project", status: "planned", dueAt: "" }
    ]
  });
  assert.deepEqual(todayBuckets.waiting.map((task) => task.id), ["waiting-overdue"]);
  assert.deepEqual(todayBuckets.overdue.map((task) => task.id), ["actionable-overdue"]);
  assert.deepEqual(todayBuckets.recommended.map((task) => task.id), ["recommended"]);
  const fallbackStructure = await opc.suggestTaskStructure({
    title: "拆解单周流量任务",
    summary: "1、三天完成淘汰制。2、每个剪辑目标20条留资。3、完成60个电话和14个预约。"
  });
  assert.equal(fallbackStructure.source, "fallback");
  assert.ok(fallbackStructure.checklist.length >= 3);
  assert.ok(fallbackStructure.metrics.some((metric) => metric.targetValue === 20));
  const seeded = await opc.ensureOpcState();
  assert.equal(seeded.projects.length, 1);
  assert.equal(seeded.tasks.length, 3);

  const project = await opc.createProject({
    name: "真实项目",
    goal: "拿到可验收结果",
    workflow: "content",
    currentStage: "执行",
    nextAction: "写脚本",
    deadline: "2026-08-08"
  });
  const task = await opc.createTask({
    projectId: project.id,
    title: "写一条内容",
    summary: "完成一条可以进入预测的内容脚本",
    kind: "content",
    priority: "high",
    dueAt: "2026-08-01",
    metrics: [{ name: "进入预测", operator: "gte", targetValue: 1, unit: "条" }],
    checklist: [{ title: "完成脚本" }]
  });
  await opc.updateTask({ taskId: task.id, status: "waiting", blocker: "等素材" });
  let state = await opc.readOpcState();
  assert.equal(state.tasks.find((item) => item.id === task.id).blocker, "等素材");

  const failedRun = await opc.runTaskWithCodex(task.id);
  assert.equal(failedRun.status, "failed");
  state = await opc.readOpcState();
  assert.equal(
    state.tasks.find((item) => item.id === task.id).status,
    "waiting",
    "failed Codex runs must not mutate task status"
  );

  state.runs.unshift({
    id: "accepted-run",
    taskId: task.id,
    action: "content_draft",
    status: "proposed",
    inputRefs: [],
    summary: "候选脚本",
    artifact: "# 可验收脚本\n\n正文",
    artifactPath: "",
    suggestedTaskStatus: "review",
    knowledgeGap: false,
    message: "",
    error: "",
    acceptedAt: "",
    createdAt: new Date().toISOString(),
    completedAt: new Date().toISOString()
  });
  await fs.writeFile(
    path.join(dataRoot, "workspace.json"),
    JSON.stringify(state, null, 2),
    "utf8"
  );
  const accepted = await opc.acceptRun("accepted-run");
  assert.equal(accepted.status, "accepted");
  assert.equal(await fs.readFile(accepted.artifactPath, "utf8"), "# 可验收脚本\n\n正文\n");
  state = await opc.readOpcState();
  assert.equal(state.tasks.find((item) => item.id === task.id).status, "review");

  const executionProject = await opc.createProject({
    name: "结构化执行项目",
    goal: "验证指标、完成项和项目收尾",
    workflow: "operations"
  });
  const executionTask = await opc.createTask({
    projectId: executionProject.id,
    title: "完成一次结构化执行",
    summary: "逐项执行并回填结果",
    metrics: [
      { name: "完成数量", operator: "gte", targetValue: 10, unit: "项" },
      { name: "错误数量", operator: "lte", targetValue: 1, unit: "项" },
      { name: "确认数量", operator: "eq", targetValue: 2, unit: "项" }
    ],
    checklist: [{ title: "完成第一步" }, { title: "完成第二步" }]
  });
  await opc.structureTask({ taskId: executionTask.id, title: "完成一次结构化执行 V1", summary: "重新整理后的任务说明", kind: "general", priority: "high", startDate: "2026-08-01", endDate: "2026-08-05", assigneeId: "vanya", metrics: executionTask.metrics, checklist: executionTask.checklist });
  state = await opc.readOpcState();
  assert.equal(state.tasks.find((item) => item.id === executionTask.id).title, "完成一次结构化执行 V1");
  assert.equal(opc.taskProgress(executionTask).resultStatus, "pending");
  await opc.updateTaskMetric(executionTask.id, executionTask.metrics[0].id, 9);
  await opc.updateTaskMetric(executionTask.id, executionTask.metrics[1].id, 1);
  await opc.updateTaskMetric(executionTask.id, executionTask.metrics[2].id, 2);
  state = await opc.readOpcState();
  assert.equal(opc.taskProgress(state.tasks.find((item) => item.id === executionTask.id)).resultStatus, "unmet");
  await opc.toggleTaskChecklist(executionTask.id, executionTask.checklist[0].id, true);
  state = await opc.readOpcState();
  assert.equal(state.tasks.find((item) => item.id === executionTask.id).status, "in_progress");
  await opc.toggleTaskChecklist(executionTask.id, executionTask.checklist[1].id, true);
  state = await opc.readOpcState();
  assert.equal(state.tasks.find((item) => item.id === executionTask.id).status, "done");
  assert.equal(state.projects.find((item) => item.id === executionProject.id).status, "closing");
  await assert.rejects(() => opc.createTask({
    projectId: executionProject.id,
    title: "不能新增",
    summary: "待收尾项目禁止新增",
    metrics: [{ name: "数量", targetValue: 1 }],
    checklist: [{ title: "执行" }]
  }));
  await assert.rejects(() => opc.closeProject(executionProject.id, ""));
  await opc.closeProject(executionProject.id, "执行完成，但完成数量未达标，下一轮先补齐缺少的一项。");
  state = await opc.readOpcState();
  assert.equal(state.projects.find((item) => item.id === executionProject.id).status, "done");
  assert.equal(state.projects.find((item) => item.id === executionProject.id).closeoutSnapshot.tasks.length, 1);
  await opc.reopenProject(executionProject.id);
  state = await opc.readOpcState();
  assert.equal(state.projects.find((item) => item.id === executionProject.id).status, "active");
  await opc.updateProject({ projectId: executionProject.id, name: "结构化执行项目 V1", goal: "验证完整编辑", currentStage: "排期", nextAction: "建立依赖", startDate: "2026-08-01", deadline: "2026-08-20", ownerId: "vanya" });
  const predecessor = await opc.createTask({ projectId: executionProject.id, title: "前置任务", summary: "先完成前置动作", startDate: "2026-08-04", endDate: "2026-08-06", metrics: [{ name: "完成", targetValue: 1 }], checklist: [{ title: "完成前置" }] });
  const successor = await opc.createTask({ projectId: executionProject.id, title: "后续任务", summary: "接着完成后续动作", startDate: "2026-08-05", endDate: "2026-08-07", metrics: [{ name: "完成", targetValue: 1 }], checklist: [{ title: "完成后续" }] });
  await opc.upsertTaskDependency({ predecessorTaskId: predecessor.id, successorTaskId: successor.id, type: "FS", lagDays: 1 });
  state = await opc.readOpcState();
  const dependencyRisk = opc.analyzeTaskDependencies(state)[0];
  assert.equal(dependencyRisk.dateConflict, true);
  assert.equal(dependencyRisk.requiredDate, "2026-08-07");
  await assert.rejects(() => opc.upsertTaskDependency({ predecessorTaskId: successor.id, successorTaskId: predecessor.id, type: "FS" }), /循环/);
  await opc.applyDependencySuggestions([successor.id]);
  state = await opc.readOpcState();
  assert.equal(state.tasks.find((item) => item.id === successor.id).startDate, "2026-08-07");
  assert.equal(state.projects.find((item) => item.id === executionProject.id).name, "结构化执行项目 V1");
  const dependencyMatrix = opc.analyzeTaskDependencies({ tasks: [{ id: "a", startDate: "2026-08-01", endDate: "2026-08-05", status: "done" }, { id: "b", startDate: "2026-08-03", endDate: "2026-08-04", status: "in_progress" }], taskDependencies: ["FS", "SS", "FF", "SF"].map((type) => ({ id: type, predecessorTaskId: "a", successorTaskId: "b", type, lagDays: 1 })) });
  assert.deepEqual(Object.fromEntries(dependencyMatrix.map((item) => [item.type, item.requiredDate])), { FS: "2026-08-06", SS: "2026-08-02", FF: "2026-08-06", SF: "2026-08-02" });

  const stages = ["draft", "predicted", "shot", "published", "retro"];
  for (const stage of stages) {
    const stem = `2026-08-01_${stage}_sample`;
    await fs.writeFile(path.join(projectRoot, "scripts", `${stem}.md`), stage, "utf8");
    if (stage !== "draft") {
      await fs.writeFile(
        path.join(projectRoot, "predictions", `${stem}.md`),
        stage === "published" ? "URL: https://example.com/video" : "## 预测",
        "utf8"
      );
    }
    if (stage === "shot" || stage === "retro") {
      await fs.mkdir(path.join(projectRoot, "videos", stem), { recursive: true });
      await fs.writeFile(path.join(projectRoot, "videos", stem, "script.md"), "拍摄稿", "utf8");
    }
    if (stage === "retro") {
      await fs.writeFile(path.join(projectRoot, "videos", stem, "report.md"), "复盘", "utf8");
    }
  }
  const workflow = await opc.readContentWorkflow();
  for (const stage of stages) {
    assert.ok(workflow.items.some((item) => item.id.includes(`_${stage}_`) && item.stage === stage));
  }

  const knowledge = await opc.indexKnowledgeBase();
  assert.equal(knowledge.available, true);
  assert.equal(knowledge.pendingCount, 1);
  assert.equal(
    knowledge.documents.find((item) => item.title === "内容SOP").safeForTaskContext,
    true
  );
  assert.equal(
    knowledge.documents.find((item) => item.title === "待整理").safeForTaskContext,
    false
  );
  assert.ok(knowledge.reviewItems.some((item) => item.title === "内容SOP"));
  assert.match(
    knowledge.reviewItems.find((item) => item.title === "内容SOP").excerpt,
    /内容流程/
  );
  assert.ok(knowledge.reviewItems.some((item) => item.title === "待回答SOP"));
  assert.ok(
    knowledge.reviewItems.some(
      (item) => item.title === "最想使用的一句话介绍是什么？" && item.kind === "question"
    )
  );
  assert.ok(!knowledge.reviewItems.some((item) => item.title === "已确认SOP"));
  assert.ok(!knowledge.reviewItems.some((item) => item.title === "待整理"));
  assert.ok(!knowledge.reviewItems.some((item) => item.title === "README"));
  const fullKnowledgeDocument = await opc.getKnowledgeDocument("05_工作流SOP库/内容SOP.md");
  assert.match(fullKnowledgeDocument.content, /内容流程/);
  await assert.rejects(() => opc.getKnowledgeDocument("../../private.md"));

  await opc.confirmKnowledgeDocument("05_工作流SOP库/内容SOP.md");
  const confirmedDocument = await opc.getKnowledgeDocument("05_工作流SOP库/内容SOP.md");
  assert.equal(confirmedDocument.status, "done");
  assert.equal(confirmedDocument.evidenceLevel, "high");
  assert.ok(!(await opc.indexKnowledgeBase()).reviewItems.some((item) => item.title === "内容SOP"));

  const batchConfirmed = await opc.confirmKnowledgeDocuments([
    "05_工作流SOP库/批量草稿A.md",
    "05_工作流SOP库/批量草稿B.md"
  ]);
  assert.deepEqual(batchConfirmed.map((item) => item.status), ["done", "done"]);
  assert.equal((await opc.getKnowledgeDocument("05_工作流SOP库/批量草稿A.md")).status, "done");
  assert.equal((await opc.getKnowledgeDocument("05_工作流SOP库/批量草稿B.md")).status, "done");

  await opc.reviseKnowledgeDocument(
    "05_工作流SOP库/待修改SOP.md",
    "把“她负责项目”改成“他负责项目”，其余内容保持不变。"
  );
  const revisedDocument = await opc.getKnowledgeDocument("05_工作流SOP库/待修改SOP.md");
  const revisedBody = revisedDocument.content.split("\n---\n").at(-1);
  assert.equal(revisedDocument.status, "done");
  assert.match(revisedBody, /他负责项目/);
  assert.doesNotMatch(revisedBody, /她负责项目/);

  const changelogPath = path.join(knowledgeRoot, "12_系统记录", "CHANGELOG.md");
  const changelogBeforeFailure = await fs.readFile(changelogPath, "utf8");
  await fs.writeFile(path.join(knowledgeRoot, "scripts", "kb_status.py"), "raise SystemExit(1)\n", "utf8");
  await assert.rejects(() => opc.confirmKnowledgeDocument("05_工作流SOP库/失败回滚SOP.md"));
  const rolledBackDocument = await opc.getKnowledgeDocument("05_工作流SOP库/失败回滚SOP.md");
  assert.equal(rolledBackDocument.status, "review");
  assert.equal(await fs.readFile(changelogPath, "utf8"), changelogBeforeFailure);
  await assert.rejects(() => opc.confirmKnowledgeDocuments([
    "05_工作流SOP库/批量回滚A.md",
    "05_工作流SOP库/批量回滚B.md"
  ]));
  assert.equal((await opc.getKnowledgeDocument("05_工作流SOP库/批量回滚A.md")).status, "draft");
  assert.equal((await opc.getKnowledgeDocument("05_工作流SOP库/批量回滚B.md")).status, "draft");
  await fs.writeFile(path.join(knowledgeRoot, "scripts", "kb_status.py"), "print('ok')\n", "utf8");

  const intakeA = await opc.createIntakeDraft({ title: "批量记录 A", content: "A" });
  const repeatedIntakeA = await opc.createIntakeDraft({ title: "批量记录 A", content: "A" });
  assert.equal(repeatedIntakeA.id, intakeA.id, "identical intake submissions must be idempotent");
  const intakeB = await opc.createIntakeDraft({ title: "批量记录 B", content: "B" });
  const promotedIntakes = await opc.promoteIntakeDrafts([intakeA.id, intakeB.id]);
  assert.deepEqual(promotedIntakes.map((item) => item.status), ["promoted", "promoted"]);
  assert.equal((await opc.readOpcState()).intakeDrafts.filter((item) => item.status === "pending").length, 0);
  await assert.rejects(() => opc.startDistillationBatch(["../../outside.md"]));
  const pendingForFailedBatch = (await opc.listPendingKnowledgeIntakes())[0];
  const failedBatch = await opc.startDistillationBatch([pendingForFailedBatch.relativePath]);
  assert.equal(failedBatch.status, "failed");
  assert.ok(await fs.stat(path.join(knowledgeRoot, pendingForFailedBatch.relativePath)));

  const fakeCodex = path.join(temp, "fake-codex.cjs");
  await fs.writeFile(fakeCodex, `#!/usr/bin/env node
const fs = require("fs");
const path = require("path");
const args = process.argv.slice(2);
const output = args[args.indexOf("--output-last-message") + 1];
if (fs.existsSync(path.join(process.cwd(), "task.json"))) {
  fs.writeFileSync(output, JSON.stringify({
    metrics: [{ name: "留资", operator: "gte", targetValue: 20, unit: "条" }],
    checklist: [{ title: "完成三天淘汰制" }, { title: "回填留资结果" }]
  }));
  return;
}
if (fs.existsSync(path.join(process.cwd(), "project-retro.json"))) {
  fs.writeFileSync(output, JSON.stringify({
    summary: "项目完成并形成了可复用判断，同时保留未达标项。",
    markdown: "# 项目复盘\\n\\n## 结果与证据\\n\\n项目已完成。\\n\\n## 有效动作\\n\\n按任务推进。\\n\\n## 问题与未验证项\\n\\n指标仍需复核。\\n\\n## 可复用方法\\n\\n保留人工验收。\\n\\n## 下一轮建议\\n\\n继续验证。"
  }));
  return;
}
const input = JSON.parse(fs.readFileSync(path.join(process.cwd(), "input.json"), "utf8"));
if (process.env.FAKE_CODEX_MODE === "timeout") return setTimeout(() => {}, 5000);
const target = process.env.FAKE_CODEX_MODE === "invalid" ? "../../越界.md" : "01_个人主档库/批次整理.md";
fs.writeFileSync(output, JSON.stringify({ proposals: input.sources.map((source) => ({
  source_path: source.sourcePath,
  target_path: target,
  operation: "create",
  markdown: "# 批次整理\\n\\n这是待确认的真实整理结果。",
  summary: "整理为个人主档草稿",
  evidence_level: "medium"
})) }));
`, "utf8");
  await fs.chmod(fakeCodex, 0o755);
  process.env.OPC_CODEX_BIN = fakeCodex;
  process.env.OPC_DISTILLATION_TIMEOUT_MS = "1000";
  state = await opc.readOpcState();
  const retrospectiveProject = state.projects.find((item) => item.id === executionProject.id);
  Object.assign(retrospectiveProject, { status: "done", completedAt: new Date().toISOString(), closeoutSummary: "完成了核心流程，但指标仍需下一轮验证。", closeoutSnapshot: { tasks: [] } });
  await fs.writeFile(path.join(dataRoot, "workspace.json"), JSON.stringify(state, null, 2), "utf8");
  const retrospectiveDraft = await opc.createProjectRetrospectiveDraft(executionProject.id);
  assert.equal(retrospectiveDraft.kind, "project_retrospective");
  assert.equal(retrospectiveDraft.status, "pending");
  assert.match(retrospectiveDraft.content, /结果与证据/);
  assert.equal((await opc.createProjectRetrospectiveDraft(executionProject.id)).id, retrospectiveDraft.id, "project retrospective generation must be idempotent");
  const codexStructure = await opc.suggestTaskStructure({ title: "流量任务", summary: "目标20条留资" });
  assert.equal(codexStructure.source, "codex");
  assert.equal(codexStructure.metrics[0].targetValue, 20);
  assert.equal(codexStructure.checklist.length, 2);
  const sourceRelative = path.join("10_原始素材收件箱", "待整理", "batch-source.md");
  await fs.writeFile(path.join(knowledgeRoot, sourceRelative), "---\ntitle: 批次素材\nstatus: draft\n---\n真实原始记录", "utf8");
  const readyBatch = await opc.startDistillationBatch([sourceRelative]);
  assert.equal(readyBatch.status, "ready");
  assert.equal((await opc.startDistillationBatch([sourceRelative])).id, readyBatch.id, "ready batch should resume instead of throwing duplicate error");
  const appliedBatch = await opc.applyDistillationBatch(readyBatch.id, [{
    proposalId: readyBatch.proposals[0].id,
    decision: "apply",
    markdown: "# 批次整理\n\n这是待确认的真实整理结果。"
  }]);
  assert.equal(appliedBatch.status, "completed");
  const distilledDocument = await fs.readFile(path.join(knowledgeRoot, "01_个人主档库", "批次整理.md"), "utf8");
  assert.match(distilledDocument, /status: draft/);
  await assert.rejects(() => fs.stat(path.join(knowledgeRoot, sourceRelative)));

  const freshSource = path.join("10_原始素材收件箱", "待整理", "fresh-source.md");
  const staleSource = path.join("10_原始素材收件箱", "待整理", "stale-source.md");
  const freshTarget = path.join("01_个人主档库", "有效提案.md");
  const staleTarget = path.join("01_个人主档库", "不应重复创建.md");
  await fs.writeFile(path.join(knowledgeRoot, freshSource), "仍待整理的素材", "utf8");
  await fs.writeFile(path.join(knowledgeRoot, "10_原始素材收件箱", "已整理", "stale-source.md"), "已被其他流程整理", "utf8");
  state = await opc.readOpcState();
  state.distillationBatches.unshift({
    id: "batch-stale-source",
    sourcePaths: [freshSource, staleSource],
    status: "ready",
    proposals: [
      { id: "proposal-fresh", sourcePath: freshSource, targetPath: freshTarget, operation: "create", markdown: "# 有效提案", summary: "正常应用", evidenceLevel: "medium", decision: "pending", rejectionReason: "" },
      { id: "proposal-stale", sourcePath: staleSource, targetPath: staleTarget, operation: "create", markdown: "# 重复提案", summary: "应跳过", evidenceLevel: "medium", decision: "pending", rejectionReason: "" }
    ],
    error: "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });
  await fs.writeFile(path.join(dataRoot, "workspace.json"), JSON.stringify(state, null, 2), "utf8");
  const reconciledBatch = await opc.applyDistillationBatch("batch-stale-source", [
    { proposalId: "proposal-fresh", decision: "apply", markdown: "# 有效提案" },
    { proposalId: "proposal-stale", decision: "apply", markdown: "# 重复提案" }
  ]);
  assert.equal(reconciledBatch.status, "completed");
  assert.equal(reconciledBatch.proposals.find((item) => item.id === "proposal-stale").decision, "superseded");
  assert.equal(reconciledBatch.proposals.find((item) => item.id === "proposal-stale").reconciledStatus, "distilled");
  assert.match(await fs.readFile(path.join(knowledgeRoot, freshTarget), "utf8"), /有效提案/);
  await assert.rejects(() => fs.stat(path.join(knowledgeRoot, staleTarget)));

  const invalidSource = path.join("10_原始素材收件箱", "待整理", "invalid-source.md");
  await fs.writeFile(path.join(knowledgeRoot, invalidSource), "非法目标测试", "utf8");
  process.env.FAKE_CODEX_MODE = "invalid";
  assert.equal((await opc.startDistillationBatch([invalidSource])).status, "failed");
  assert.equal(await fs.readFile(path.join(knowledgeRoot, invalidSource), "utf8"), "非法目标测试");
  const timeoutSource = path.join("10_原始素材收件箱", "待整理", "timeout-source.md");
  await fs.writeFile(path.join(knowledgeRoot, timeoutSource), "超时测试", "utf8");
  process.env.FAKE_CODEX_MODE = "timeout";
  process.env.OPC_DISTILLATION_TIMEOUT_MS = "50";
  assert.equal((await opc.startDistillationBatch([timeoutSource])).status, "failed");
  assert.equal(await fs.readFile(path.join(knowledgeRoot, timeoutSource), "utf8"), "超时测试");
  delete process.env.FAKE_CODEX_MODE;

  const rollbackSource = path.join("10_原始素材收件箱", "待整理", "rollback-source.md");
  const rollbackTarget = path.join("01_个人主档库", "回滚目标.md");
  await fs.writeFile(path.join(knowledgeRoot, rollbackSource), "回滚来源", "utf8");
  await fs.writeFile(path.join(knowledgeRoot, rollbackTarget), "原始目标内容", "utf8");
  state = await opc.readOpcState();
  state.distillationBatches.unshift({
    id: "batch-rollback",
    sourcePaths: [rollbackSource],
    status: "ready",
    proposals: [{
      id: "proposal-rollback",
      sourcePath: rollbackSource,
      targetPath: rollbackTarget,
      operation: "update",
      markdown: "# 已修改",
      summary: "测试失败回滚",
      evidenceLevel: "low",
      decision: "pending",
      rejectionReason: ""
    }],
    error: "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });
  await fs.writeFile(path.join(dataRoot, "workspace.json"), JSON.stringify(state, null, 2), "utf8");
  await fs.writeFile(path.join(knowledgeRoot, "scripts", "kb_status.py"), "raise SystemExit(1)\n", "utf8");
  await assert.rejects(() => opc.applyDistillationBatch("batch-rollback", [{
    proposalId: "proposal-rollback",
    decision: "apply",
    markdown: "# 已修改"
  }]));
  assert.equal(await fs.readFile(path.join(knowledgeRoot, rollbackTarget), "utf8"), "原始目标内容");
  assert.equal(await fs.readFile(path.join(knowledgeRoot, rollbackSource), "utf8"), "回滚来源");
  await fs.writeFile(path.join(knowledgeRoot, "scripts", "kb_status.py"), "print('ok')\n", "utf8");

  const workspacesRoot = path.join(temp, "workspaces");
  process.env.OPC_WORKSPACES_DIR = workspacesRoot;
  const workspaceId = "new-user";
  const workspaceDir = path.join(workspacesRoot, workspaceId);
  await fs.mkdir(workspaceDir, { recursive: true });
  const bundle = {
    workspace: {
      id: workspaceId,
      name: "新用户",
      role: "顾问",
      industry: "服务业",
      primaryGoal: "完成一个真实交付",
      targetTask: "product",
      onboarding: { status: "in_progress", distilledOnce: true },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    knowledgeItems: [{
      id: "own-draft",
      module: "products",
      title: "自己的服务",
      content: "帮助客户梳理交付方案",
      status: "draft",
      evidenceLevel: "medium",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }],
    startProject: {
      name: "首次交付",
      goal: "交付一份可执行方案",
      currentStage: "资料整理",
      expectedOutput: "交付方案",
      blocker: "缺少客户资料",
      deadline: "2026-08-10"
    },
    taskProposals: [],
    conversations: [{}],
    gaps: [],
    exportPackages: [],
    pendingDraftItemIds: ["own-draft"]
  };
  await fs.writeFile(path.join(workspaceDir, "workspace.json"), JSON.stringify(bundle), "utf8");
  const proposals = await opc.generateInitialTaskProposals(bundle);
  assert.equal(proposals.length, 3, "Codex failure must fall back to exactly three tasks");
  const scoped = await opc.finalizeWorkspaceOpc(workspaceId, bundle, proposals);
  assert.equal(scoped.projects.length, 1);
  assert.equal(scoped.tasks.length, 3);
  const repeated = await opc.finalizeWorkspaceOpc(workspaceId, bundle, proposals);
  assert.deepEqual(repeated.tasks.map((item) => item.id), scoped.tasks.map((item) => item.id));
  const scopedDashboard = await opc.getOpcDashboard(workspaceId);
  assert.ok(scopedDashboard.knowledge.reviewItems.some((item) => item.title === "自己的服务"));
  assert.ok(!scopedDashboard.knowledge.documents.some((item) => item.title === "内容SOP"));

  const storage = await import(`../lib/storage.js?coverage=${Date.now()}`);
  assert.equal((await storage.getWorkspaceBundle(workspaceId)).workspace.accountType, "personal");
  const demoBundle = await storage.createWorkspaceBundle({
    name: "隔离演示",
    role: "演示",
    industry: "演示",
    primaryGoal: "演示",
    accountType: "demo"
  });
  assert.ok(!(await storage.listWorkspaces()).some((item) => item.id === demoBundle.workspace.id));
  assert.ok((await storage.listWorkspaces({ accountType: "demo" })).some((item) => item.id === demoBundle.workspace.id));
  await storage.renameWorkspace(workspaceId, "已改名工作台");
  assert.equal((await storage.getWorkspaceBundle(workspaceId)).workspace.name, "已改名工作台");
  await storage.setWorkspaceArchived(workspaceId, true);
  assert.ok(!(await storage.listWorkspaces()).some((item) => item.id === workspaceId));
  assert.ok((await storage.listWorkspaces({ includeArchived: true })).some((item) => item.id === workspaceId));
  await storage.setWorkspaceArchived(workspaceId, false);
  const deleteBundle = await storage.createWorkspaceBundle({
    name: "待删除工作台",
    role: "测试",
    industry: "测试",
    primaryGoal: "测试"
  });
  await assert.rejects(() => storage.deleteWorkspace(deleteBundle.workspace.id, "错误名称"));
  await storage.deleteWorkspace(deleteBundle.workspace.id, "待删除工作台");
  await assert.rejects(() => storage.getWorkspaceBundle(deleteBundle.workspace.id));
  await storage.updateKnowledgeItem(workspaceId, "own-draft", "confirm", "修改后确认的服务");
  const confirmedBundle = await storage.getWorkspaceBundle(workspaceId);
  assert.equal(confirmedBundle.knowledgeItems[0].status, "confirmed");
  assert.equal(confirmedBundle.knowledgeItems[0].content, "修改后确认的服务");
  assert.equal((await opc.getOpcDashboard(workspaceId)).knowledge.reviewItems.length, 0);
  const coverageBundle = {
    ...bundle,
    knowledgeItems: [
      { module: "user_profile", title: "服务对象", content: "创业者" },
      { module: "user_profile", title: "不希望被误解", content: "不是工具课" },
      { module: "cases", title: "案例", content: "真实案例" },
      { module: "products", title: "产品", content: "顾问服务" },
      { module: "style", title: "喜欢的表达一", content: "真实" }
    ]
  };
  assert.equal(storage.calculateOnboardingCoverage(coverageBundle).percent, 70);
  coverageBundle.knowledgeItems.push({ module: "style", title: "喜欢的表达二", content: "口语" });
  assert.equal(storage.calculateOnboardingCoverage(coverageBundle).percent, 80);

  await fs.rm(temp, { recursive: true, force: true });
});
