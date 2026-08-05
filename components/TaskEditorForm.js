"use client";

import { useRef, useState } from "react";

function useRows(initialRows, emptyRow) {
  const counter = useRef(initialRows.length);
  const [rows, setRows] = useState(
    initialRows.map((row, index) => ({ ...row, key: `initial-${index}` }))
  );
  const add = () => {
    counter.current += 1;
    setRows((current) => [...current, { ...emptyRow, key: `new-${counter.current}` }]);
  };
  const remove = (key) => setRows((current) => current.length > 1 ? current.filter((row) => row.key !== key) : current);
  const replace = (nextRows) => {
    counter.current += nextRows.length;
    setRows(nextRows.map((row, index) => ({ ...row, key: `suggested-${counter.current}-${index}` })));
  };
  return [rows, add, remove, replace];
}

export function TaskEditorForm({
  action,
  workspaceId = "",
  projects = [],
  defaultProjectId = "",
  taskId = "",
  initialTitle = "",
  initialSummary = "",
  initialKind = "general",
  initialPriority = "normal",
  initialDueAt = "",
  initialStartDate = "",
  initialEndDate = "",
  initialAssigneeId = "",
  members = [],
  initialMetrics = [],
  initialChecklist = [],
  suggestAction,
  submitLabel = "加入工作台",
  fullEdit = false
}) {
  const formRef = useRef(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisMessage, setAnalysisMessage] = useState("");
  const [metrics, addMetric, removeMetric, replaceMetrics] = useRows(
    initialMetrics.length ? initialMetrics : [{ name: "", operator: "gte", targetValue: "", unit: "" }],
    { name: "", operator: "gte", targetValue: "", unit: "" }
  );
  const [checklist, addChecklist, removeChecklist, replaceChecklist] = useRows(
    initialChecklist.length ? initialChecklist : [{ title: "" }],
    { title: "" }
  );
  const analyze = async () => {
    const formData = new FormData(formRef.current);
    const summary = String(formData.get("summary") || "").trim();
    const title = String(formData.get("title") || initialTitle).trim();
    if (!summary && !title) {
      setAnalysisMessage("先用语音或文字说清任务，再让 Codex 拆解。");
      return;
    }
    setAnalyzing(true);
    setAnalysisMessage("Codex 正在从任务说明中提取指标和完成项，不会执行任务。");
    try {
      const result = await suggestAction({ title, summary });
      replaceMetrics(result.metrics);
      replaceChecklist(result.checklist);
      setAnalysisMessage(result.source === "codex"
        ? `已提取 ${result.metrics.length} 个指标和 ${result.checklist.length} 个完成项；请核对后再保存。`
        : `Codex 暂时不可用，已按原文编号和数字先拆出 ${result.checklist.length} 个完成项；请重点核对。`);
    } catch (error) {
      setAnalysisMessage(error?.message || "这次没有拆出可用结构，请保留原文后重试。");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <form ref={formRef} action={action} className="stack-form task-editor-form">
      <input type="hidden" name="workspaceId" value={workspaceId} />
      {taskId ? <input type="hidden" name="taskId" value={taskId} /> : null}
      {projects.length ? (
        <label className="field-label">
          所属项目
          <select name="projectId" required defaultValue={defaultProjectId}>
            <option value="" disabled>选择项目</option>
            {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
          </select>
        </label>
      ) : null}
      {!taskId || fullEdit ? <label className="field-label">任务标题<input name="title" defaultValue={initialTitle} placeholder="一句话写清下一步" required /></label> : null}
      <label className="field-label">
        任务说明
        <textarea name="summary" rows={4} defaultValue={initialSummary} placeholder="可以直接语音转文字，说清要做什么、目标数字和关键动作" required />
      </label>
      {suggestAction ? (
        <section className="task-ai-assist" aria-live="polite">
          <div><strong>先说，再让 AI 拆</strong><span>Codex 只分析这段任务说明，自动填充下方指标与一级完成项。</span></div>
          <button type="button" className="button ghost" onClick={analyze} disabled={analyzing}>
            {analyzing ? "正在拆解…" : "用 Codex 提取指标和完成项"}
          </button>
          {analysisMessage ? <p>{analysisMessage}</p> : null}
        </section>
      ) : null}
      {!taskId || fullEdit ? (
        <div className="grid-3 compact-grid">
          <label className="field-label">任务类型<select name="kind" defaultValue={initialKind}><option value="general">项目任务</option><option value="content">内容任务</option></select></label>
          <label className="field-label">优先级<select name="priority" defaultValue={initialPriority}><option value="high">高优先级</option><option value="normal">普通</option><option value="low">低优先级</option></select></label>
          <label className="field-label">负责人<select name="assigneeId" defaultValue={initialAssigneeId}><option value="">暂不指派</option>{members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label>
        </div>
      ) : null}
      {!taskId || fullEdit ? <div className="grid-2 compact-grid"><label className="field-label">开始日期<input name="startDate" type="date" defaultValue={initialStartDate} /></label><label className="field-label">结束日期<input name="endDate" type="date" defaultValue={initialEndDate || initialDueAt} /></label></div> : null}

      <section className="task-form-section">
        <div className="task-form-section-heading"><div><strong>数据指标</strong><span>创建时填目标，执行后回填实际值</span></div><button type="button" className="text-button" onClick={addMetric}>+ 增加指标</button></div>
        {metrics.map((metric) => (
          <div className="metric-edit-row" key={metric.key}>
            <input name="metricName" defaultValue={metric.name} placeholder="指标名称，例如：预约到店" required />
            <select name="metricOperator" defaultValue={metric.operator || "gte"} aria-label="指标判断方式"><option value="gte">≥</option><option value="lte">≤</option><option value="eq">=</option></select>
            <input name="metricTarget" type="number" step="any" defaultValue={metric.targetValue ?? ""} placeholder="目标值" required />
            <input name="metricUnit" defaultValue={metric.unit} placeholder="单位" />
            <button type="button" className="row-remove" onClick={() => removeMetric(metric.key)} aria-label="删除这项指标">×</button>
          </div>
        ))}
      </section>

      <section className="task-form-section">
        <div className="task-form-section-heading"><div><strong>完成项</strong><span>全部勾选后，任务自动完成</span></div><button type="button" className="text-button" onClick={addChecklist}>+ 增加完成项</button></div>
        {checklist.map((item, index) => (
          <div className="checklist-edit-row" key={item.key}>
            <span>{index + 1}</span>
            <input name="checklistTitle" defaultValue={item.title} placeholder="一个可以直接打勾的动作" required />
            <button type="button" className="row-remove" onClick={() => removeChecklist(item.key)} aria-label="删除这个完成项">×</button>
          </div>
        ))}
      </section>
      <button className="button" type="submit">{submitLabel}</button>
    </form>
  );
}
