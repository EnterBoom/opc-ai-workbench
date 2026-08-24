export function MemberCheckboxPicker({
  members,
  name = "collaboratorIds",
  selectedIds = [],
  label = "协作人",
}) {
  const selected = new Set(selectedIds);
  return (
    <details className="member-picker">
      <summary>{label} {selected.size ? selected.size : "0"}</summary>
      <div className="member-picker-options">
        {members.map((member) => (
          <label key={member.id}>
            <input
              type="checkbox"
              name={name}
              value={member.id}
              defaultChecked={selected.has(member.id)}
            />
            <span>{member.name}</span>
          </label>
        ))}
      </div>
    </details>
  );
}
