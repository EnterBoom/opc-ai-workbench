const PROVIDERS = [
  { id: "deepseek", label: "DeepSeek", key: "DEEPSEEK_API_KEY", base: "DEEPSEEK_BASE_URL", defaultBase: "https://api.deepseek.com", model: "DEEPSEEK_MODEL", defaultModel: "deepseek-chat" },
  { id: "qwen", label: "通义千问", key: "DASHSCOPE_API_KEY", base: "QWEN_BASE_URL", defaultBase: "https://dashscope.aliyuncs.com/compatible-mode/v1", model: "QWEN_MODEL", defaultModel: "qwen-plus" },
  { id: "openai", label: "OpenAI", key: "OPENAI_API_KEY", base: "OPENAI_BASE_URL", defaultBase: "https://api.openai.com/v1", model: "OPENAI_MODEL", defaultModel: "gpt-5-mini" },
  { id: "compatible", label: "OpenAI-compatible", key: "OPC_OPENAI_COMPATIBLE_API_KEY", base: "OPC_OPENAI_COMPATIBLE_BASE_URL", defaultBase: "", model: "OPC_OPENAI_COMPATIBLE_MODEL", defaultModel: "" }
];

export function configuredAIProviders(env = process.env) {
  return PROVIDERS.flatMap((provider) => {
    const baseUrl = String(env[provider.base] || provider.defaultBase).replace(/\/$/, "");
    const model = String(env[provider.model] || provider.defaultModel);
    return env[provider.key] && baseUrl && model ? [{ id: provider.id, label: provider.label, model, baseUrl }] : [];
  });
}

export async function generateAIText({ providerId, model, prompt, system = "你是珠峰 AI Work OS 报告助理。只根据提供的证据起草，不补写未发生的工作，不评价员工绩效。", env = process.env, fetchImpl = fetch } = {}) {
  const provider = PROVIDERS.find((item) => item.id === providerId);
  if (!provider || !env[provider.key]) throw new Error("所选 AI Provider 未配置");
  const baseUrl = String(env[provider.base] || provider.defaultBase).replace(/\/$/, "");
  const selectedModel = String(model || env[provider.model] || provider.defaultModel);
  if (!baseUrl.startsWith("https://") || !selectedModel) throw new Error("AI Provider 地址或模型无效");
  const response = await fetchImpl(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: { authorization: `Bearer ${env[provider.key]}`, "content-type": "application/json" },
    body: JSON.stringify({ model: selectedModel, temperature: 0.2, messages: [{ role: "system", content: String(system).slice(0, 2000) }, { role: "user", content: String(prompt || "").slice(0, 20000) }] })
  });
  const result = await response.json();
  const text = result?.choices?.[0]?.message?.content?.trim();
  if (!response.ok || !text) throw new Error(result?.error?.message || `AI 草稿生成失败：${response.status}`);
  return { text: text.slice(0, 12000), provider: provider.id, model: selectedModel };
}
