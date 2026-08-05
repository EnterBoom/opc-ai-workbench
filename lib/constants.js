export const TARGET_TASKS = [
  {
    value: "writing",
    label: "帮我写短视频 / 朋友圈 / 文案"
  },
  {
    value: "ip",
    label: "帮我梳理个人 IP / 个人介绍"
  },
  {
    value: "product",
    label: "帮我设计产品 / 课程 / 服务"
  },
  {
    value: "sales",
    label: "帮我分析客户 / 生成销售话术"
  },
  {
    value: "review",
    label: "帮我整理项目资料 / 复盘"
  },
  {
    value: "agent",
    label: "帮我搭建一个专属 Agent"
  },
  {
    value: "diagnosis",
    label: "我还不确定，先帮我诊断"
  }
];

export const MODULE_LABELS = {
  user_profile: "认识我",
  cases: "代表案例",
  products: "懂我的业务",
  style: "学我的风格",
  workflows: "替我干活",
  gaps: "缺口",
  exports: "导出包",
  source_materials: "原始素材"
};

export const EXPORT_TYPES = [
  {
    value: "general_context",
    fileName: "general_context.md",
    label: "通用 AI 速读包",
    description: "给 GPT / Claude / 豆包快速理解你是谁。"
  },
  {
    value: "writing_style",
    fileName: "writing_style.md",
    label: "文案风格包",
    description: "给文案类 Agent 使用。"
  },
  {
    value: "business_knowledge",
    fileName: "business_knowledge.md",
    label: "业务知识包",
    description: "给产品、销售、交付类 AI 使用。"
  }
];
