use crate::app_state::AppState;
use crate::pages::share_not_found_page;
use crate::routes;
use axum::http::{HeaderValue, header};
use axum::serve;
use axum::{Router, routing::get};
use tokio::net::TcpListener;
use tower_http::{services::ServeDir, set_header::SetResponseHeaderLayer};
use tracing::info;

pub struct Server {
    bind_target: String,
    state: AppState,
}

impl Server {
    pub fn new(host: String, port: u16, state: AppState) -> Self {
        Self {
            bind_target: format!("{}:{}", host, port),
            state,
        }
    }

    pub async fn run(self) {
        // Asset file names are fixed (no content hashes), so browsers must
        // revalidate on every load or they keep running an old app.js after a
        // deploy. Unchanged files still come back as a cheap 304.
        let assets = Router::new()
            .nest_service("/assets", ServeDir::new("web/assets"))
            .layer(SetResponseHeaderLayer::overriding(
                header::CACHE_CONTROL,
                HeaderValue::from_static("no-cache"),
            ));

        let app = Router::new()
            .route("/", get(|| async { "Rust Compression Server 🚀" }))
            .merge(assets)
            .merge(routes::router())
            .fallback(|| async { share_not_found_page() })
            .with_state(self.state);

        let listener = TcpListener::bind(&self.bind_target).await.unwrap();
        let addr = listener.local_addr().unwrap();
        info!("server running at http://{}", addr);
        serve(listener, app).await.unwrap();
    }
}
