use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent,
};
use tauri_plugin_notification::NotificationExt;

const SERVER_BASE: &str = "http://127.0.0.1:3002";

fn show_main(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn safe_full_path(path: &str) -> bool {
    path.starts_with('/') && !path.starts_with("//") && !path.contains('\r') && !path.contains('\n')
}

fn open_full(app: &tauri::AppHandle, path: &str) -> Result<(), String> {
    if !safe_full_path(path) {
        return Err("完整版路径无效".into());
    }
    if let Some(window) = app.get_webview_window("full") {
        window.show().map_err(|error| error.to_string())?;
        window.set_focus().map_err(|error| error.to_string())?;
        return Ok(());
    }
    let url = format!("{SERVER_BASE}{path}")
        .parse()
        .map_err(|_| "完整版地址无效")?;
    WebviewWindowBuilder::new(app, "full", WebviewUrl::External(url))
        .title("OPC AI 协作型工作台")
        .inner_size(1240.0, 820.0)
        .min_inner_size(900.0, 640.0)
        .build()
        .map_err(|error| error.to_string())?;
    Ok(())
}

#[tauri::command]
fn open_full_workbench(app: tauri::AppHandle, path: String) -> Result<(), String> {
    open_full(&app, &path)
}

#[tauri::command]
fn set_always_on_top(window: WebviewWindow, enabled: bool) -> Result<(), String> {
    window
        .set_always_on_top(enabled)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn show_notification(app: tauri::AppHandle, title: String, body: String) -> Result<(), String> {
    let title: String = title.trim().chars().take(80).collect();
    let body: String = body.trim().chars().take(240).collect();
    if title.is_empty() {
        return Err("通知标题不能为空".into());
    }
    app.notification()
        .builder()
        .title(title)
        .body(body)
        .show()
        .map_err(|error| error.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .invoke_handler(tauri::generate_handler![
            open_full_workbench,
            set_always_on_top,
            show_notification
        ])
        .setup(|app| {
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);

            let url = format!("{SERVER_BASE}/desktop").parse()?;
            let main = WebviewWindowBuilder::new(app, "main", WebviewUrl::External(url))
                .title("OPC 今日工作台")
                .inner_size(420.0, 660.0)
                .min_inner_size(380.0, 560.0)
                .resizable(true)
                .build()?;
            let close_window = main.clone();
            main.on_window_event(move |event| {
                if let WindowEvent::CloseRequested { api, .. } = event {
                    api.prevent_close();
                    let _ = close_window.hide();
                }
            });

            let show = MenuItem::with_id(app, "show", "显示今日小窗", true, None::<&str>)?;
            let full = MenuItem::with_id(app, "full", "打开完整版", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "退出 OPC", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show, &full, &quit])?;
            let mut tray = TrayIconBuilder::new()
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => show_main(app),
                    "full" => {
                        let _ = open_full(app, "/?view=today");
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        show_main(tray.app_handle());
                    }
                });
            if let Some(icon) = app.default_window_icon() {
                tray = tray.icon(icon.clone());
            }
            tray.build(app)?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("failed to run OPC desktop shell");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn full_window_path_stays_on_the_local_service() {
        assert!(safe_full_path("/?view=today"));
        for unsafe_path in [
            "https://example.com",
            "//example.com",
            "/ok\nhttps://example.com",
        ] {
            assert!(!safe_full_path(unsafe_path));
        }
    }
}
