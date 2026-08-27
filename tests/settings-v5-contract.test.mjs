import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import postcss from "postcss";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("Settings V5 keeps one bounded owner and the four frozen configuration grammars", async () => {
  const [members, workflows, integrations, workspaces, memberRow, css, layout, globals, light, company, ia] = await Promise.all([
    read("app/settings/members/page.js"),
    read("app/settings/workflows/page.js"),
    read("app/settings/integrations/page.js"),
    read("app/settings/workspaces/page.js"),
    read("components/MemberRow.js"),
    read("app/styles/v5/settings.css"),
    read("app/layout.js"),
    read("app/globals.css"),
    read("app/styles/light-operating-system.css"),
    read("app/styles/company-pilot.css"),
    read("app/styles/work-os-ia-overrides.css"),
  ]);

  const root = postcss.parse(css);
  const selectors = [];
  const declarations = [];
  root.walkRules((rule) => selectors.push(...rule.selectors));
  root.walkDecls((declaration) => declarations.push(declaration));

  assert.ok(selectors.length > 0);
  assert.equal(selectors.every((selector) => selector.startsWith(".settings-page")), true);
  assert.equal((css.match(/!important/g) || []).length, 0);
  assert.equal((css.match(/:has\(/g) || []).length, 0);
  assert.equal(declarations.filter((declaration) => declaration.prop.startsWith("--")).length, 0);
  assert.doesNotMatch(css, /#[a-zA-Z_-]|\[href|\[class\*=|view=|settings-workspace-app|settings-system|admin-page/);
  assert.match(layout, /import "\.\/styles\/v5\/settings\.css";/);

  for (const source of [members, workflows, integrations, workspaces]) {
    assert.match(source, /<main className="[^"]*settings-page[^"]*">/);
  }

  for (const contract of [
    [members, /MemberRow/],
    [members, /ProvisionMemberForm/],
    [workflows, /saveTeamReportPolicyAction/],
    [workflows, /className="workflow-rule/],
    [integrations, /createTeamWorkspaceSettingsAction/],
    [integrations, /createTeamDepartmentAction/],
    [integrations, /saveTeamAISettingsAction/],
    [integrations, /FeishuBindingPanel/],
    [workspaces, /renameWorkspaceAction/],
    [workspaces, /archiveWorkspaceAction/],
    [workspaces, /deleteWorkspaceAction/],
    [workspaces, /name="confirmation"/],
    [memberRow, /updateTeamMemberRoleAction/],
    [memberRow, /updateTeamMemberBusinessRoleAction/],
    [memberRow, /updateTeamMemberOrgAction/],
    [memberRow, /removeTeamMemberAction/],
  ]) assert.match(contract[0], contract[1]);

  const exclusiveLegacy = [
    "account-settings-shell", "members-settings-shell", "account-current-card",
    "account-admin-heading", "account-member-row", "account-member-actions",
    "account-workspaces-card", "account-workspace-list", "inline-setting-form",
    "temporary-password-card", "member-detail-grid", "settings-workflow-shell",
    "workflow-status-strip", "workflow-rule-list", "workflow-rule",
    "workflow-policy-form", "workflow-policy-main", "workflow-time-row",
    "workflow-audience-grid", "workflow-binding-list", "weekday-picker",
    "integration-command", "feishu-setup", "feishu-command-list",
    "ai-provider-settings", "workspace-settings-shell", "workspace-management-list",
    "workspace-management-row", "workspace-default-row", "workspace-management-meta",
    "workspace-rename-form", "workspace-management-actions", "workspace-danger-zone",
  ];
  for (const legacy of exclusiveLegacy) {
    const pattern = new RegExp(`^\\s*\\.${legacy}(?:\\s|,|\\{|:|>)`, "m");
    for (const [name, source] of [["globals", globals], ["light", light], ["company", company], ["ia", ia]]) {
      assert.equal(pattern.test(source), false, `${name}:${legacy}`);
    }
  }
});
