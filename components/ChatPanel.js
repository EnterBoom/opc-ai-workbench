import {
  submitAnswerAction,
  uploadMaterialAction
} from "@/app/actions";

export function ChatPanel({ id, questions, onboarding = false }) {
  return (
    <section className="chat-layout">
      <div className="card card-elevated interview-panel">
        <h2>{onboarding ? "基础知识采集" : "知识补充"}</h2>
        <p className="muted">
          {onboarding
            ? "从下面三个问题开始，合并成一段自然语言回答即可，不需要逐题填表。"
            : "每次只推进一个关键知识缺口，直接用自然语言回答即可。"}
        </p>
        <div className="question-list">
          {questions.map((item, index) => (
            <article key={`${item.title}-${index}`} className="question-card">
              <div className="eyebrow">{item.priority}</div>
              <h3>{item.title}</h3>
              <p>{item.question}</p>
              <p className="muted">{item.reason}</p>
            </article>
          ))}
        </div>
        <form action={submitAnswerAction} className="stack-form">
          <input type="hidden" name="id" value={id} />
          <textarea
            name="answer"
            rows={8}
            placeholder="例如：我主要服务知识型 IP 和专家顾问，我不想被理解成只会教工具的人。我做过一个从月 5 万到 50 万的案例……"
            required
          />
          <button className="button" type="submit">
            提交回答并提取
          </button>
        </form>
        <div className="upload-divider" />
        <form action={uploadMaterialAction} className="stack-form">
          <input type="hidden" name="id" value={id} />
          <input
            name="material"
            type="file"
            accept=".txt,.md,.markdown,.json,.csv,.tsv,.html,.htm,text/plain,text/markdown,application/json,text/csv"
            required
          />
          <textarea
            name="note"
            rows={3}
            placeholder="可选：补一句备注，例如“这是我最近一篇满意的口播稿”"
          />
          <button className="button ghost" type="submit">
            上传素材并提取
          </button>
        </form>
      </div>
    </section>
  );
}
