import {
  createOpcTaskAction,
  suggestOpcTaskStructureAction
} from "@/app/actions";
import { EmptyState } from "@/components/personal-workspace/EmptyState";
import { FormDialog } from "@/components/FormDialog";
import { TaskEditorForm } from "@/components/TaskEditorForm";

export function NewTaskDialog({
  activeProjects,
  defaultProjectId,
  initialKind,
  initialSummary,
  initialTitle,
  initiallyOpen = false,
  label = "+ 新建任务",
  workspaceId,
  members = []
}) {
  return (
    <FormDialog label={label} title="新建任务" initiallyOpen={initiallyOpen}>
      {activeProjects.length ? (
        <TaskEditorForm
          action={createOpcTaskAction}
          workspaceId={workspaceId}
          projects={activeProjects}
          defaultProjectId={defaultProjectId}
          initialTitle={initialTitle}
          initialSummary={initialSummary}
          initialKind={initialKind}
          suggestAction={suggestOpcTaskStructureAction}
          members={members}
        />
      ) : <EmptyState>先新建或重新开启一个项目。</EmptyState>}
    </FormDialog>
  );
}
