import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import postcss from "postcss";
import test from "node:test";

const drawer = fs.readFileSync(
  new URL("../components/team-workspace/TaskEditDrawer.js", import.meta.url),
  "utf8",
);

test("shared task drawer permission predicate stays aligned with Migration 018", () => {
  const predicate = drawer.slice(
    drawer.indexOf("export function canEditTask"),
    drawer.indexOf("function TodayTaskEditFields"),
  );
  assert.match(predicate, /task\.assigneeId === state\.userId/);
  assert.match(predicate, /task\.createdBy === state\.userId/);
  assert.match(predicate, /managementScope\?\.businessRole === "boss"/);
  assert.match(predicate, /member\?\.managerId === state\.userId/);
  assert.match(predicate, /project\?\.ownerId === state\.userId/);
  assert.doesNotMatch(predicate, /state\.role|===\s*["'](?:owner|admin)["']/);
});

test("shared task drawer keeps Today and Projects presentation branches explicit", () => {
  assert.match(drawer, /const projectsContext = returnView === "projects"/);
  assert.match(drawer, /<ProjectsTaskEditFields[\s\S]*?: \([\s\S]*?<TodayTaskEditFields/);
  assert.match(drawer, /<ProjectsTaskInspect state=\{state\} task=\{task\} \/>/);
  assert.match(drawer, /href\(state\.workspaceId, "projects"\)[\s\S]*?#team-task-/);
  assert.match(drawer, /href\(state\.workspaceId, "today"\)/);
  assert.doesNotMatch(drawer, /useState|createContext|useContext/);
});

test("frozen task transaction sources remain unchanged", () => {
  const frozen = new Map([
    ["../components/FormDialog.js", "7b725398fe0ce95c3ce7e632d20bf5600e0ba8c42096ae172f2bb237ed1e1d1b"],
    ["../components/team-workspace/CommentThread.js", "5c6218838280ce0c257bd0c45ba3d5ee182799c4576e26e10ea47ff76cf0e2f3"],
    ["../components/team-workspace/MemberCheckboxPicker.js", "87b5c1f8f77761357207f1049ef1fd820fd124544a118fcdb91a752288aec349"],
    ["../app/actions.js", "1eb313af03adcb6683b5ad3bdbcecaf8591974e69c79d9760767a1e2cc2ae7e3"],
  ]);
  for (const [file, expected] of frozen) {
    const source = fs.readFileSync(new URL(file, import.meta.url));
    assert.equal(crypto.createHash("sha256").update(source).digest("hex"), expected, file);
  }
});

test("task overlay CSS is Team-scoped and avoids specificity escalation", () => {
  const css = fs.readFileSync(
    new URL("../app/styles/v5/task-overlay.css", import.meta.url),
    "utf8",
  );
  const selectors = [];
  postcss.parse(css).walkRules((rule) => selectors.push(rule.selector));
  assert.equal((css.match(/!important/g) || []).length, 0);
  assert.equal((css.match(/:has\(/g) || []).length, 0);
  assert.ok(selectors.every((selector) =>
    selector.split(",").every((part) => part.trim().startsWith(".team-workspace-app")),
  ));
});
