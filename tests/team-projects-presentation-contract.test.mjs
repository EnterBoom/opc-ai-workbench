import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import test from "node:test";

const source = fs.readFileSync(
  new URL("../components/team-workspace/ProjectsView.js", import.meta.url),
  "utf8",
);

function matches(pattern) {
  return [...source.matchAll(pattern)].map((match) => match[1] ?? match[0]);
}

test("Team Projects presentation keeps the frozen form and action contract", () => {
  const inputs = matches(/<input\b[\s\S]*?>/g);
  const contract = {
    actions: matches(/\baction=\{([A-Za-z0-9_]+)\}/g),
    formActions: matches(/\bformAction=\{([A-Za-z0-9_]+)\}/g),
    names: matches(/\bname="([^"]+)"/g),
    hiddenNames: inputs
      .filter((input) => /type="hidden"/.test(input))
      .map((input) => input.match(/name="([^"]+)"/)?.[1])
      .filter(Boolean),
    required: matches(/\brequired\b/g).length,
    forms: matches(/<form\b/g).length,
    details: matches(/<details\b/g).length,
    summaries: matches(/<summary\b/g).length,
    formDialogs: matches(/<FormDialog\b/g).length,
    comments: matches(/<CommentThread\b/g).length,
    ids: matches(/\bid=\{?(`[^`]+`|"[^"]+")\}?/g),
  };

  const fingerprint = crypto
    .createHash("sha256")
    .update(JSON.stringify(contract))
    .digest("hex");

  assert.equal(
    fingerprint,
    "1f10379970ff65361f31dcfe7280350e61d2756f1320bc523b21ab1823aa0134",
  );
  assert.deepEqual(contract.actions, [
    "updateTeamTaskAction",
    "submitTeamWorkResultAction",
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

test("Team Projects keeps the permanent editor and does not start the shared drawer", () => {
  assert.equal(matches(/<MemberCheckboxPicker\b/g).length, 1);
  assert.equal(matches(/<CommentThread\b/g).length, 2);
  assert.equal(matches(/<FormDialog\b/g).length, 12);
  assert.equal(matches(/<details\b/g).length, 11);
  assert.equal(matches(/<summary\b/g).length, 11);
  assert.match(source, /className="inline-form"[\s\S]*?name="assigneeId"/);
  assert.match(source, /name="waitingOnUserId"/);
  assert.match(source, /name="priority"/);
  assert.match(source, /name="status"/);
  assert.match(source, /name="blocker"/);
  assert.doesNotMatch(source, /task-edit-drawer|TaskEditDrawer/);
});
