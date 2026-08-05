import { createId } from "@/lib/storage";
import { chatJson, hasLlm } from "@/lib/llm";

const VALID_MODULES = new Set(["user_profile", "cases", "products", "style", "workflows"]);
const VALID_EVIDENCE = new Set(["low", "medium", "high"]);

function splitSentences(text) {
  return text
    .split(/[\n。！？!?\r]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function normalizeEvidence(sentence) {
  if (/\d|月|万|%|客户|项目|案例|从.+到.+/.test(sentence)) return "high";
  if (/觉得|希望|想|通常/.test(sentence)) return "medium";
  return "low";
}

function draftItem(module, title, content, source, evidence) {
  const now = new Date().toISOString();
  return {
    id: createId(),
    module,
    title,
    content,
    source,
    evidenceLevel: VALID_EVIDENCE.has(evidence) ? evidence : normalizeEvidence(content),
    status: "draft",
    followUpQuestion: "",
    createdAt: now,
    updatedAt: now
  };
}

function cleanClause(text) {
  return text.replace(/^[,，:：\s]+|[,，:：\s]+$/g, "").trim();
}

export function createSourceMaterialItem({
  title,
  content,
  source,
  status = "draft"
}) {
  const now = new Date().toISOString();
  return {
    id: createId(),
    module: "source_materials",
    title,
    content,
    source,
    evidenceLevel: "high",
    status,
    followUpQuestion: "",
    createdAt: now,
    updatedAt: now
  };
}

function dedupeItems(items) {
  const seen = new Set();
  return items.filter((item) => {
    const key = `${item.module}-${item.title}-${item.content}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ---------- 抽取入口：优先 DeepSeek，失败/无 key 回退正则（最坏不退化） ----------
export async function extractKnowledgeItems(answer, source = "chat") {
  const text = (answer || "").trim();
  if (!text) return [];

  if (hasLlm()) {
    try {
      const items = await extractWithLlm(text, source);
      if (items.length > 0) return items;
    } catch (err) {
      console.error("[extraction] LLM 抽取失败，回退正则：", err?.message || err);
    }
  }
  return extractWithRegex(text, source);
}

async function extractWithLlm(text, source) {
  const system =
    "你是个人知识库的「信息抽取器」。从用户提供的一段话/素材中，抽取可长期沉淀的知识条目，" +
    "判断每条归属哪个模块，给出标题、提炼后的内容和证据等级。只抽取用户真实陈述的信息，绝不编造或推断不存在的事实。";
  const user = [
    "请从下面的内容里抽取知识条目，只输出 JSON 对象：",
    '{"items":[{"module":"","title":"","content":"","evidence_level":""}]}',
    "约束：",
    "- module 必须是以下之一：user_profile(身份/定位/服务对象/不希望被误解)、cases(代表案例/项目/成果)、products(产品/课程/服务/交付/报价)、style(文案风格/表达偏好/句式/样本)、workflows(工作流程/步骤/SOP)。",
    "- title：简短归类标题（如 服务对象 / 代表案例 / 喜欢的表达 / 工作流程）。",
    "- content：提炼成一句话，保留原意与具体数字。",
    "- evidence_level：high(含数字/案例/具体结果) | medium(主张/偏好) | low(模糊)。",
    '- 没有可沉淀信息就返回 {"items":[]}。不要编造。',
    "",
    "内容：",
    text
  ].join("\n");

  const raw = await chatJson({ system, user });
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const m = raw.match(/\{[\s\S]*\}/);
    parsed = m ? JSON.parse(m[0]) : { items: [] };
  }
  const rows = Array.isArray(parsed?.items) ? parsed.items : [];
  const items = [];
  for (const r of rows) {
    const module = String(r?.module || "").trim();
    const title = String(r?.title || "").trim();
    const content = String(r?.content || "").trim();
    if (!VALID_MODULES.has(module) || !content) continue;
    items.push(draftItem(module, title || "知识条目", content, source, String(r?.evidence_level || "")));
  }
  return dedupeItems(items);
}

// ---------- 正则保底（原实现，LLM 不可用时兜底） ----------
function extractWithRegex(answer, source = "chat") {
  const items = [];
  const sentences = splitSentences(answer);

  for (const sentence of sentences) {
    if (/我是|我现在主要|我的身份|我主要做/.test(sentence)) {
      items.push(draftItem("user_profile", "身份定位", sentence, source));
    }
    if (/定位|介绍我|别人如何介绍/.test(sentence)) {
      items.push(draftItem("user_profile", "对外定位", sentence, source));
    }
    if (/服务|客户|对象|主要帮|主要做给/.test(sentence)) {
      items.push(draftItem("user_profile", "服务对象", sentence, source));
    }
    if (/不希望|不想被|不是|不要把我理解成/.test(sentence)) {
      items.push(draftItem("user_profile", "不希望被误解", sentence, source));
    }
    if (/案例|客户|项目|从.+到.+|结果是|做到/.test(sentence)) {
      items.push(draftItem("cases", "代表案例线索", sentence, source));
    }
    if (/产品|课程|卖的是|产品是|服务是|交付|报价|版本|套餐/.test(sentence)) {
      items.push(draftItem("products", "产品信息", sentence, source));
    }
    if (/喜欢|风格|口语|表达|句式/.test(sentence)) {
      const likePart = cleanClause(sentence.split(/不喜欢|不要|别写成|避免/)[0] || sentence);
      if (likePart) items.push(draftItem("style", "喜欢的表达", likePart, source));
    }
    if (/样本|口播|短视频|朋友圈文案/.test(sentence)) {
      items.push(draftItem("style", "风格样本", sentence, source));
    }
    if (/不喜欢|官话|AI 味|AI味|不要写成/.test(sentence)) {
      const dislikePart = cleanClause(sentence.split(/不喜欢|不要写成|避免/).slice(1).join(" "));
      items.push(draftItem("style", "不喜欢的表达", dislikePart || sentence, source));
    }
    if (/第一步|第二步|第三步|流程是|步骤|每次我都会|通常.*(先|再)|标准是|输出应该/.test(sentence)) {
      items.push(draftItem("workflows", "工作流程", sentence, source));
    }
  }

  if (items.length === 0) {
    items.push(draftItem("source_materials", "原始回答", answer.trim(), source));
  }
  return dedupeItems(items);
}
