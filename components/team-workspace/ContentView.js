import Link from "next/link";

export function ContentView() {
  return (
      <section className="workspace-section team-content-boundary">
        <div className="section-heading">
          <div>
            <div className="eyebrow">03 · Content Loop</div>
            <h2>内容运营仍属于个人流程</h2>
            <p className="section-note">
              团队 Workspace 不会自动读取或共享个人内容素材。
            </p>
          </div>
          <Link className="button ghost" href="/?view=content">
            回到本地个人工作台
          </Link>
        </div>
      </section>
    );
}
