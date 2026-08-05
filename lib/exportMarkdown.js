import { EXPORT_TYPES } from "@/lib/constants";

function byModule(bundle, module) {
  return bundle.knowledgeItems.filter(
    (item) => item.status === "confirmed" && item.module === module
  );
}

function renderItems(items) {
  if (items.length === 0) return "- 暂无已确认内容";
  return items.map((item) => `- ${item.title}：${item.content}`).join("\n");
}

export function generatePackageContent(bundle, packageType) {
  const workspace = bundle.workspace;
  const profile = byModule(bundle, "user_profile");
  const cases = byModule(bundle, "cases");
  const products = byModule(bundle, "products");
  const style = byModule(bundle, "style");
  const workflows = byModule(bundle, "workflows");

  if (packageType === "general_context") {
    return [
      `# ${workspace.name} 通用 AI 速读包`,
      "",
      "## 我是谁",
      renderItems(profile.filter((item) => /身份|对象|行业/.test(item.title + item.content))),
      "",
      "## 我不是谁 / 不希望被误解",
      renderItems(profile.filter((item) => /误解|不是|不希望/.test(item.title + item.content))),
      "",
      "## 代表案例",
      renderItems(cases),
      "",
      "## 产品方向",
      renderItems(products),
      "",
      "## 表达偏好",
      renderItems(style),
      "",
      "## AI 协作原则",
      `- 当前主要目标：${workspace.primaryGoal}`,
      `- 优先任务：${workspace.targetTask || "尚未设置"}`,
      "- 只使用已确认信息，不要编造。"
    ].join("\n");
  }

  if (packageType === "writing_style") {
    return [
      `# ${workspace.name} 文案风格包`,
      "",
      "## 基础身份",
      renderItems(profile.filter((item) => /身份|对象|行业/.test(item.title + item.content))),
      "",
      "## 风格偏好",
      renderItems(style.filter((item) => /喜欢|风格|句式/.test(item.title + item.content))),
      "",
      "## 风格禁区",
      renderItems(style.filter((item) => /不喜欢|官话|AI/.test(item.title + item.content))),
      "",
      "## 可用案例",
      renderItems(cases),
      "",
      "## 写作提醒",
      "- 先抓观点，再组织结构。",
      "- 避免官话、空话和模板腔。"
    ].join("\n");
  }

  return [
    `# ${workspace.name} 业务知识包`,
    "",
    "## 服务对象",
    renderItems(profile.filter((item) => /服务|客户|对象/.test(item.title + item.content))),
    "",
    "## 产品体系",
    renderItems(products),
    "",
    "## 代表案例",
    renderItems(cases),
    "",
    "## 工作流程",
    renderItems(workflows),
    "",
    "## 协作边界",
    renderItems(profile.filter((item) => /误解|不是|不希望/.test(item.title + item.content))),
    "",
    "## 使用提醒",
    "- 优先使用真实案例，不要补虚构数据。",
    "- 如果产品边界不完整，先追问再输出。"
  ].join("\n");
}

export function getExportMeta(packageType) {
  return EXPORT_TYPES.find((item) => item.value === packageType);
}
