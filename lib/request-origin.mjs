function authority(value) {
  try {
    const url = new URL(String(value).includes("://") ? value : `http://${value}`);
    const host = url.hostname.toLowerCase().replace(/^(localhost|0\.0\.0\.0)$/, "127.0.0.1");
    return `${host}${url.port ? `:${url.port}` : ""}`;
  } catch {
    return "";
  }
}

export function isSameRequestOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  return authority(origin) === authority(request.headers.get("host") || request.url);
}
