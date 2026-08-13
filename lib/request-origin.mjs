function hostname(value) {
  try {
    return new URL(String(value).includes("://") ? value : `http://${value}`).hostname
      .toLowerCase()
      .replace(/^(localhost|0\.0\.0\.0)$/, "127.0.0.1");
  } catch {
    return "";
  }
}

export function isSameRequestOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  return hostname(origin) === hostname(request.headers.get("host") || request.url);
}
