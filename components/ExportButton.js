import { generateExportAction } from "@/app/actions";

export function ExportButton({ id, packageType, label }) {
  return (
    <form action={generateExportAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="packageType" value={packageType} />
      <button className="button secondary" type="submit">
        生成 {label}
      </button>
    </form>
  );
}
