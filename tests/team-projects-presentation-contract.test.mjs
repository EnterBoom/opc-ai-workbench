import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import test from "node:test";

const projectsSource = fs.readFileSync(
  new URL("../components/team-workspace/ProjectsView.js", import.meta.url),
  "utf8",
);
const drawerSource = fs.readFileSync(
  new URL("../components/team-workspace/TaskEditDrawer.js", import.meta.url),
  "utf8",
);
const workspaceSource = fs.readFileSync(
  new URL("../components/TeamWorkspace.js", import.meta.url),
  "utf8",
);

function matches(source, pattern) {
  return [...source.matchAll(pattern)].map((match) => match[1] ?? match[0]);
}

test("Team Projects presentation keeps the frozen form and action contract", () => {
  const inputs = matches(projectsSource, /<input\b[\s\S]*?>/g);
  const contract = {
    actions: matches(projectsSource, /\baction=\{([A-Za-z0-9_]+)\}/g),
    formActions: matches(projectsSource, /\bformAction=\{([A-Za-z0-9_]+)\}/g),
    names: matches(projectsSource, /\bname="([^"]+)"/g),
    hiddenNames: inputs
      .filter((input) => /type="hidden"/.test(input))
      .map((input) => input.match(/name="([^"]+)"/)?.[1])
      .filter(Boolean),
    required: matches(projectsSource, /\brequired\b/g).length,
    forms: matches(projectsSource, /<form\b/g).length,
    details: matches(projectsSource, /<details\b/g).length,
    summaries: matches(projectsSource, /<summary\b/g).length,
    formDialogs: matches(projectsSource, /<FormDialog\b/g).length,
    comments: matches(projectsSource, /<CommentThread\b/g).length,
    ids: matches(projectsSource, /\bid=\{?(`[^`]+`|"[^"]+")\}?/g),
  };

  const fingerprint = crypto
    .createHash("sha256")
    .update(JSON.stringify(contract))
    .digest("hex");

  assert.equal(
    fingerprint,
    "14d890685e4a0729d7c0407d11b59633a52cc494cf4fcc852b28379945eb71b9",
  );
  assert.deepEqual(contract.actions, [
    "createDeliveryCohortAction",
    "createDeliveryExceptionAction",
    "createDeliveryDayPlanAction",
    "createDeliveryGroupAction",
    "createDeliveryLearnerAction",
    "updateTeamProjectOwnerAction",
    "createTeamProjectMemberAction",
    "createTeamTaskAction",
    "createTeamMilestoneAction",
    "updateTeamMilestoneStatusAction",
    "createTeamRiskAction",
    "updateTeamRiskStatusAction",
    "createTeamDecisionAction",
    "createTeamProjectAction",
    "enableTeamDeliveryAction",
  ]);
});

test("Team Projects scan rows expose one inspect affordance and no permanent task editor", () => {
  const taskRow = projectsSource.slice(
    projectsSource.indexOf("function TaskRow"),
    projectsSource.indexOf("function DeliveryModule"),
  );
  assert.equal(matches(projectsSource, /<MemberCheckboxPicker\b/g).length, 0);
  assert.equal(matches(projectsSource, /<CommentThread\b/g).length, 1);
  assert.equal(matches(projectsSource, /<FormDialog\b/g).length, 11);
  assert.equal(matches(projectsSource, /<details\b/g).length, 11);
  assert.equal(matches(projectsSource, /<summary\b/g).length, 11);
  assert.equal(matches(taskRow, /<Link\b/g).length, 1);
  assert.match(taskRow, /className="project-task-inspect"/);
  assert.match(taskRow, /href\(state\.workspaceId, "projects", \{ task: task\.id \}\)/);
  assert.match(taskRow, /id=\{`team-task-\$\{task\.id\}`\}/);
  assert.doesNotMatch(
    taskRow,
    /<(?:form|input|select|textarea|button|MemberCheckboxPicker|FormDialog|CommentThread)\b/,
  );
});

test("Team Projects routes the selected task into the shared drawer", () => {
  assert.match(projectsSource, /export function ProjectsView\(\{ state, focusTaskId = "" \}\)/);
  assert.match(projectsSource, /state\.tasks\.find\(\(task\) => task\.id === focusTaskId\)/);
  assert.match(projectsSource, /<TaskEditDrawer[\s\S]*?returnView="projects"/);
  assert.match(workspaceSource, /<ProjectsView state=\{state\} focusTaskId=\{focusTaskId\}/);
});

test("shared task drawer preserves the Projects edit, result and comment capabilities", () => {
  const projectsFields = drawerSource.slice(
    drawerSource.indexOf("function ProjectsTaskEditFields"),
    drawerSource.indexOf("function ProjectsTaskInspect"),
  );
  const sharedFields = drawerSource.slice(
    drawerSource.indexOf("function SharedTaskEditFields"),
    drawerSource.indexOf("function ProjectsTaskEditFields"),
  );
  assert.deepEqual(matches(drawerSource, /\baction=\{([A-Za-z0-9_]+)\}/g), [
    "submitTeamWorkResultAction",
    "updateTeamTaskAction",
  ]);
  for (const name of ["title", "summary", "workType", "projectId"]) {
    assert.match(projectsFields, new RegExp(`type="hidden"[\\s\\S]{0,100}name="${name}"`));
  }
  for (const name of [
    "assigneeId",
    "waitingOnUserId",
    "priority",
    "status",
    "blocker",
  ]) {
    assert.match(sharedFields, new RegExp(`name="${name}"`));
  }
  assert.equal(matches(drawerSource, /<MemberCheckboxPicker\b/g).length, 1);
  assert.equal(matches(drawerSource, /<CommentThread\b/g).length, 1);
  assert.equal(matches(drawerSource, /<FormDialog\b/g).length, 1);
  assert.match(drawerSource, /name="returnView" value=\{returnView\}/);
  assert.match(drawerSource, /className="task-drawer-latest-result"/);
  assert.match(drawerSource, /你可以查看这项任务，但当前不在你的业务编辑范围内/);
  assert.ok(
    drawerSource.indexOf("你可以查看这项任务") <
      drawerSource.indexOf('className="drawer-secondary-actions"'),
  );
});
