import { buildSignals } from "@/lib/level";

const PRIORITY_SCORE = {
  high: 90,
  medium: 60,
  low: 30
};

const TASK_BOOSTS = {
  writing: {
    style: 18,
    cases: 14,
    products: 8,
    workflows: 4
  },
  ip: {
    user_profile: 18,
    cases: 14,
    style: 8,
    products: 4
  },
  product: {
    products: 20,
    cases: 10,
    workflows: 8,
    user_profile: 5
  },
  sales: {
    products: 16,
    cases: 14,
    workflows: 10,
    user_profile: 6
  },
  review: {
    workflows: 16,
    cases: 12,
    products: 8
  },
  agent: {
    workflows: 18,
    products: 10,
    user_profile: 6
  },
  diagnosis: {
    user_profile: 12,
    cases: 10,
    products: 8,
    style: 8,
    workflows: 6
  }
};

function makeGap(module, title, description, priority, questions) {
  return {
    id: `${module}-${title}`,
    module,
    title,
    description,
    priority,
    questionToAsk: questions[0],
    questions,
    status: "open",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

export function detectGaps(bundle) {
  const s = buildSignals(bundle);
  const gaps = [];
  const targetTask = bundle.workspace.targetTask || "diagnosis";
  const boosts = TASK_BOOSTS[targetTask] || TASK_BOOSTS.diagnosis;

  function addGap(module, title, description, priority, questions) {
    gaps.push(
      {
        ...makeGap(module, title, description, priority, questions),
        score: PRIORITY_SCORE[priority] + (boosts[module] || 0)
      }
    );
  }

  if (!s.identity) {
    addGap(
      "user_profile",
      "身份不清",
      "AI 还说不清你是谁，后续所有内容都会发空。",
      "high",
      [
        "你现在最主要的身份是什么？最好用一句话说清。",
        "如果别人介绍你，最希望先说你是哪一类人？",
        "你当前最主要的业务方向是什么？"
      ]
    );
  }

  if (!s.serviceObject) {
    addGap(
      "user_profile",
      "服务对象不清",
      "不知道你主要服务谁，AI 很难写准介绍和产品文案。",
      "high",
      [
        "你主要服务哪一类客户？他们通常是什么身份？",
        "他们最常见的痛点是什么？",
        "为什么他们会找你，而不是找同行？"
      ]
    );
  }

  if (!s.notMisunderstood) {
    addGap(
      "user_profile",
      "误解边界不清",
      "AI 还不知道你不希望被理解成什么样的人。",
      "high",
      [
        "你最不希望 AI 把你误解成什么样的人？",
        "为什么这个误解对你来说不对？",
        "那更准确的说法应该是什么？"
      ]
    );
  }

  if (s.caseCount < 1) {
    addGap(
      "cases",
      "缺少代表案例",
      "没有真实案例，AI 输出会显得很空。",
      "high",
      [
        "你过去有没有一个最能证明你能力的案例？简单说结果、动作和对象就行。",
        "这个案例开始时是什么状态，最后变成了什么结果？",
        "你在里面做的 2 到 3 个关键动作是什么？"
      ]
    );
  }

  if (s.styleLikes < 2) {
    addGap(
      "style",
      "喜欢的表达不足",
      "缺少风格样本，AI 很难像你一样说话。",
      "medium",
      [
        "你喜欢什么样的表达？可以直接说 2 到 3 个关键词。",
        "有没有一句你自己很满意的话，可以直接贴给我？",
        "你希望别人听完你的内容后，感受到的是判断力、亲切感，还是锋利感？"
      ]
    );
  }

  if (s.styleDislikes < 1) {
    addGap(
      "style",
      "不喜欢的表达不足",
      "不知道禁区，AI 很容易写出你讨厌的内容。",
      "medium",
      [
        "你最不喜欢什么样的表达？比如太官话、太鸡汤、太 AI 味都可以。",
        "有没有一类你看到就会想删掉重写的话术？",
        "如果要你总结 3 个表达禁区，会是哪 3 个？"
      ]
    );
  }

  if (s.productCount < 1) {
    addGap(
      "products",
      "产品说明不足",
      "AI 还讲不清你卖什么、解决什么问题。",
      "medium",
      [
        "你现在主要卖什么产品或服务？",
        "这个产品最适合谁？核心解决什么问题？",
        "你会交付什么，不会交付什么？"
      ]
    );
  }

  if (s.workflowCount < 1 && s.caseCount >= 1) {
    addGap(
      "workflows",
      "流程信息不足",
      "如果没有做事流程，AI 很难替你真正干活。",
      "low",
      [
        "你做这类事情时通常第一步做什么？",
        "中间最关键的 2 到 3 步是什么？",
        "最后什么样的输出，才算你认可的合格结果？"
      ]
    );
  }

  return gaps.sort((a, b) => b.score - a.score);
}

export function getTopQuestions(bundle, count = 3) {
  const [primaryGap] = detectGaps(bundle);
  if (!primaryGap) return [];

  return primaryGap.questions
    .slice(0, count)
    .map((gap) => ({
      title: primaryGap.title,
      reason: primaryGap.description,
      question: gap,
      priority: primaryGap.priority
    }));
}

export function getOnboardingStarterQuestions() {
  return [
    {
      title: "你主要服务谁",
      question: "你主要服务哪一类人？他们现在最想解决的具体问题是什么？",
      reason: "先明确对象，后面的项目、内容和 AI 输出才不会泛。",
      priority: "基础 1 / 3"
    },
    {
      title: "一个代表案例",
      question: "请讲一个最能证明你能力的真实案例：开始是什么状态，你做了什么，最后拿到什么结果？",
      reason: "真实案例能让系统理解你的能力，而不是只记住职位名称。",
      priority: "基础 2 / 3"
    },
    {
      title: "你的做事流程",
      question: "你做这类项目通常怎么推进？最关键的三步是什么，什么样才算交付合格？",
      reason: "把判断变成流程，工作台后面才知道该如何替你推进任务。",
      priority: "基础 3 / 3"
    }
  ];
}
