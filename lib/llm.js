// DeepSeek（OpenAI 兼容）轻封装，用于知识抽取。
// 无 key 或调用失败时，由调用方回退到正则抽取——保证最坏不退化。

const BASE = process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com";
const MODEL = process.env.DEEPSEEK_MODEL || "deepseek-chat";

export function hasLlm() {
  return Boolean(process.env.DEEPSEEK_API_KEY);
}

export async function chatJson({ system, user, maxTokens = 1500 }) {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) throw new Error("missing DEEPSEEK_API_KEY");

  const res = await fetch(`${BASE.replace(/\/+$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        ...(system ? [{ role: "system", content: system }] : []),
        { role: "user", content: user }
      ],
      max_tokens: maxTokens,
      temperature: 0.2,
      response_format: { type: "json_object" },
      stream: false
    })
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`DeepSeek ${res.status}: ${detail.slice(0, 200)}`);
  }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content ?? "";
}
