function hasMatch(items, module, matcher) {
  return items.some((item) => {
    if (item.status !== "confirmed") return false;
    if (module && item.module !== module) return false;
    return matcher(item);
  });
}

export function buildSignals(bundle) {
  const items = bundle.knowledgeItems;
  const workspace = bundle.workspace;

  const identity = Boolean(workspace.role) || hasMatch(items, "user_profile", () => true);
  const targetTask = Boolean(workspace.targetTask);
  const serviceObject = hasMatch(
    items,
    null,
    (item) => /服务|客户|对象|老师|专家|老板/.test(item.content)
  );
  const notMisunderstood = hasMatch(
    items,
    "user_profile",
    (item) => /误解|不是|不想被理解|不希望/.test(item.title + item.content)
  );
  const cases = items.filter((item) => item.status === "confirmed" && item.module === "cases");
  const products = items.filter((item) => item.status === "confirmed" && item.module === "products");
  const style = items.filter((item) => item.status === "confirmed" && item.module === "style");
  const workflows = items.filter((item) => item.status === "confirmed" && item.module === "workflows");
  const exportsCount = bundle.exportPackages.length;

  const styleLikes = style.filter((item) => /喜欢|风格|句式|口语|表达/.test(item.title + item.content)).length;
  const styleDislikes = style.filter((item) => /不喜欢|不要|官话|AI 味|AI味/.test(item.title + item.content)).length;

  return {
    identity,
    targetTask,
    serviceObject,
    notMisunderstood,
    caseCount: cases.length,
    productCount: products.length,
    styleCount: style.length,
    styleLikes,
    styleDislikes,
    workflowCount: workflows.length,
    exportsCount
  };
}

export function calculateLevel(bundle) {
  const s = buildSignals(bundle);

  const l1 = s.identity && s.targetTask;
  const l2 =
    l1 &&
    s.caseCount >= 1 &&
    s.productCount >= 1 &&
    s.styleLikes >= 2 &&
    s.styleDislikes >= 1;
  const l3 =
    l2 &&
    s.caseCount >= 3 &&
    s.productCount >= 1 &&
    s.styleCount >= 4 &&
    s.workflowCount >= 1;
  const l4 = l3 && s.exportsCount >= 3;

  if (l4) return "L4";
  if (l3) return "L3";
  if (l2) return "L2";
  return "L1";
}

export function levelDescription(level) {
  const map = {
    L1: "初步认识",
    L2: "可以协作",
    L3: "可以交付",
    L4: "可以复制"
  };
  return map[level] || "初步认识";
}
