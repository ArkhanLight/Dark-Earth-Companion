#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod assets;
mod catalog;
mod film;
mod gallery;
mod install;

use std::{
    sync::{Arc, RwLock},
    time::{Duration, Instant},
};
use tao::{
    dpi::LogicalSize,
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder},
    window::{Icon, Theme, WindowBuilder},
};
use wry::{NewWindowResponse, WebContext, WebViewBuilder};

enum Command {
    OnTop(bool),
    Check(i32),
    Pick,
    Picked(Result<Option<String>, String>),
    Save(String),
    Loaded(Result<Box<assets::Library>, String>),
    Theme(Theme),
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let check = std::env::args().any(|a| a == "--check");
    let library = assets::Library::new(check);
    let links = library.catalog.references.clone();
    let library = Arc::new(RwLock::new(library));
    let source = library.clone();
    let event_loop = EventLoopBuilder::<Command>::with_user_event().build();
    let proxy = event_loop.create_proxy();
    let mon = event_loop.primary_monitor();
    let (width, height) = mon
        .map(|m| {
            let dims = m.size().to_logical::<f64>(m.scale_factor());
            (
                (dims.width - 68.).clamp(580., 1430.),
                (dims.height - 105.).clamp(490., 935.),
            )
        })
        .unwrap_or((1280., 820.));
    let icon = Icon::from_rgba(
        include_bytes!(concat!(env!("OUT_DIR"), "/sun.rgba")).to_vec(),
        64,
        64,
    )?;
    let window = WindowBuilder::new()
        .with_title("Dark Earth  •  Companion  —  Playthrough preview")
        .with_inner_size(LogicalSize::new(width, height))
        .with_min_inner_size(LogicalSize::new(480., 440.))
        .with_theme(Some(Theme::Dark))
        .with_window_icon(Some(icon))
        .with_visible(!check)
        .build(&event_loop)?;
    let mut dir = install::home();
    let worker = proxy.clone();
    dir.push(if check { "WebView-Test" } else { "WebView" });
    let mut context = WebContext::new(Some(dir));
    let webview = WebViewBuilder::new_with_web_context(&mut context)
        .with_background_color((11, 28, 33, 255))
        .with_asynchronous_custom_protocol("sparta".into(), move |_, r, responder| {
            if r.uri().path().starts_with("/films/") {
                let source = source.clone();
                std::thread::spawn(move || responder.respond(source.read().unwrap().serve(&r)));
            } else {
                responder.respond(source.read().unwrap().serve(&r))
            }
        })
        .with_navigation_handler(|s| {
            matches!(
                s.as_str(),
                "sparta://localhost/"
                    | "sparta://localhost"
                    | "http://sparta.localhost/"
                    | "https://sparta.localhost/"
                    | "about:blank"
            )
        })
        .with_new_window_req_handler(move |s, _| {
            if links.contains(&s) {
                let _ = webbrowser::open(&s);
            }
            NewWindowResponse::Deny
        })
        .with_ipc_handler(move |req| {
            let cmd = match req.body().as_str() {
                "top:on" => Command::OnTop(true),
                "top:off" => Command::OnTop(false),
                "check:ok" if check => Command::Check(0),
                "check:failed" if check => Command::Check(3),
                "theme:light" => Command::Theme(Theme::Light),
                "theme:dark" => Command::Theme(Theme::Dark),
                "folder:browse" if !check => Command::Pick,
                msg if !check && msg.starts_with("folder:save:") => Command::Save(msg[12..].into()),
                _ => return,
            };
            let _ = proxy.send_event(cmd);
        })
        .with_url("sparta://localhost/")
        .build(&window)?;
    let timeout = Instant::now() + Duration::from_secs(30);
    let mut busy = false;
    event_loop.run(move |event, _, flow| {
        *flow = if check {
            ControlFlow::WaitUntil(timeout)
        } else {
            ControlFlow::Wait
        };
        if check && Instant::now() >= timeout {
            *flow = ControlFlow::ExitWithCode(4);
            return;
        }
        match event {
            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => *flow = ControlFlow::Exit,
            Event::UserEvent(Command::Theme(theme)) => window.set_theme(Some(theme)),
            Event::UserEvent(Command::Pick) if !busy => {
                busy = true;
                let tx = worker.clone();
                std::thread::spawn(move || {
                    let _ = tx.send_event(Command::Picked(install::choose()));
                });
            }
            Event::UserEvent(Command::Picked(result)) => {
                busy = false;
                let (path, error) = match result {
                    Ok(p) => (p, None),
                    Err(e) => (None, Some(e)),
                };
                let _ = webview.evaluate_script(&format!(
                    "settings.result({},{})",
                    serde_json::json!(path),
                    serde_json::json!(error)
                ));
            }
            Event::UserEvent(Command::Save(path)) if !busy => {
                busy = true;
                let tx = worker.clone();
                std::thread::spawn(move || {
                    let loaded = install::save(&path).map(|p| {
                        Box::new(assets::Library::from_folder(p, false, String::new(), false))
                    });
                    let _ = tx.send_event(Command::Loaded(loaded));
                });
            }
            Event::UserEvent(Command::Loaded(result)) => {
                busy = false;
                match result {
                    Ok(next) => {
                        *library.write().unwrap() = *next;
                        let _ = webview.evaluate_script("location.reload()");
                    }
                    Err(e) => {
                        let _ = webview.evaluate_script(&format!(
                            "settings.result(null,{})",
                            serde_json::json!(e)
                        ));
                    }
                }
            }
            Event::UserEvent(Command::OnTop(on)) => window.set_always_on_top(on),
            Event::UserEvent(Command::Check(code)) => *flow = ControlFlow::ExitWithCode(code),
            _ => {}
        }
    });
}
