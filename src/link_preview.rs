//! Open Graph previews for share links.
//!
//! Chat apps build a link card from the HTML meta tags of the page behind a
//! link. A share link answers with the file itself, so preview crawlers get a
//! small HTML page instead. Everyone else still gets the file.

use axum::http::{HeaderMap, HeaderValue, header};
use axum::response::{Html, IntoResponse, Response};

/// User-agent fragments of preview crawlers, lowercase. Instagram, Messenger
/// and iMessage fetch as `facebookexternalhit`. Do not add "instagram": that
/// matches people using Instagram's in-app browser.
const PREVIEW_BOTS: [&str; 8] = [
    "whatsapp",
    "facebookexternalhit",
    "twitterbot",
    "telegrambot",
    "slackbot",
    "discordbot",
    "linkedinbot",
    "skypeuripreview",
];

pub fn is_preview_bot(headers: &HeaderMap) -> bool {
    header_str(headers, header::USER_AGENT.as_str()).is_some_and(|agent| {
        let agent = agent.to_ascii_lowercase();
        PREVIEW_BOTS.iter().any(|bot| agent.contains(bot))
    })
}

/// Crawlers need absolute URLs, so rebuild the public origin from the request.
pub fn public_origin(headers: &HeaderMap) -> Option<String> {
    let host = header_str(headers, "x-forwarded-host")
        .or_else(|| header_str(headers, header::HOST.as_str()))?;
    let is_local = host.starts_with("localhost") || host.starts_with("127.0.0.1");
    let scheme = match header_str(headers, "x-forwarded-proto") {
        Some("http") => "http",
        Some(_) => "https",
        None if is_local => "http",
        None => "https",
    };
    Some(format!("{scheme}://{host}"))
}

pub fn preview_page(title: &str, page_url: &str, image_url: Option<&str>) -> Response {
    let title = escape_html(title);
    let page_url = escape_html(page_url);
    let image_tags = image_url
        .map(|url| {
            let url = escape_html(url);
            format!(
                r#"<meta property="og:image" content="{url}">
  <meta property="og:image:type" content="image/jpeg">
  <meta name="twitter:card" content="summary_large_image">"#
            )
        })
        .unwrap_or_default();

    let mut response = Html(format!(
        r#"<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>{title}</title>
  <meta property="og:type" content="website">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="Shared file">
  <meta property="og:url" content="{page_url}">
  {image_tags}
</head>
<body><a href="{page_url}">{title}</a></body>
</html>"#
    ))
    .into_response();

    // The same URL returns the file to browsers, so no cache may reuse this.
    let headers = response.headers_mut();
    headers.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
    headers.insert(header::VARY, HeaderValue::from_static("User-Agent"));
    response
}

fn header_str<'a>(headers: &'a HeaderMap, name: &str) -> Option<&'a str> {
    headers.get(name).and_then(|value| value.to_str().ok())
}

fn escape_html(value: &str) -> String {
    value
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}

#[cfg(test)]
mod tests {
    use super::*;

    fn headers(pairs: &[(&'static str, &str)]) -> HeaderMap {
        let mut map = HeaderMap::new();
        for (name, value) in pairs {
            map.insert(*name, HeaderValue::from_str(value).unwrap());
        }
        map
    }

    #[test]
    fn detects_crawlers_but_not_in_app_browsers() {
        assert!(is_preview_bot(&headers(&[("user-agent", "WhatsApp/2.23 A")])));
        assert!(is_preview_bot(&headers(&[(
            "user-agent",
            "facebookexternalhit/1.1"
        )])));
        assert!(!is_preview_bot(&headers(&[(
            "user-agent",
            "Mozilla/5.0 (iPhone) Mobile Instagram 300.0"
        )])));
        assert!(!is_preview_bot(&HeaderMap::new()));
    }

    #[test]
    fn builds_the_public_origin() {
        assert_eq!(
            public_origin(&headers(&[("host", "karam-test.com")])).as_deref(),
            Some("https://karam-test.com")
        );
        assert_eq!(
            public_origin(&headers(&[("host", "localhost:3000")])).as_deref(),
            Some("http://localhost:3000")
        );
    }

    #[test]
    fn escapes_markup() {
        assert_eq!(escape_html(r#"<a "&">"#), "&lt;a &quot;&amp;&quot;&gt;");
    }
}
