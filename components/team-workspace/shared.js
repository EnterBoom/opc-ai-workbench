export const ROLE_LABELS = { owner: "负责人", admin: "管理员", member: "成员" };

export const TASK_STATUS_LABELS = {
  inbox: "收件箱",
  planned: "已计划",
  in_progress: "进行中",
  waiting: "等待中",
  review: "待验收",
  done: "已完成",
};

export function href(workspaceId, view, extra = {}) {
  return `/?${new URLSearchParams({ team: workspaceId, view, ...extra }).toString()}`;
}

export function memberName(members, id) {
  return members.find((member) => member.id === id)?.name || "暂未指派";
}
