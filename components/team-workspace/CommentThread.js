import { addTeamCommentAction } from "@/app/actions";
import { FormDialog } from "@/components/FormDialog";
import { memberName } from "@/components/team-workspace/shared";

export function CommentThread({ state, targetType, targetId, title }) {
  const comments = state.comments.filter(
    (item) => item.targetType === targetType && item.targetId === targetId,
  );
  return (
    <FormDialog
      label={`评论 ${comments.length || ""}`}
      title={`评论：${title}`}
      secondary
    >
      <div className="comment-list">
        {comments.length ? (
          comments.map((comment) => (
            <article key={comment.id}>
              <strong>{memberName(state.members, comment.authorId)}</strong>
              <p>{comment.body}</p>
              <time>{comment.createdAt?.slice(0, 16).replace("T", " ")}</time>
            </article>
          ))
        ) : (
          <p>还没有评论。</p>
        )}
      </div>
      <form action={addTeamCommentAction} className="stack-form">
        <input type="hidden" name="teamWorkspaceId" value={state.workspaceId} />
        <input type="hidden" name="targetType" value={targetType} />
        <input type="hidden" name="targetId" value={targetId} />
        <textarea
          name="body"
          rows={3}
          placeholder={`写评论；输入 ${
            state.members
              .filter((member) => member.id !== state.userId)
              .slice(0, 3)
              .map((member) => `@${member.name}`)
              .join("、") || "@成员名"
          } 可提醒成员`}
          required
        />
        <button className="button" type="submit">
          发布评论
        </button>
      </form>
    </FormDialog>
  );
}
