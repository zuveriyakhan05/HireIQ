export function authHeaders(additional: Record<string,string> = {}): Record<string,string> {
  const token = localStorage.getItem("auth_token");
  return token
    ? { ...additional, Authorization: `Bearer ${token}` }
    : additional;
}

export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = localStorage.getItem("auth_token");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(input, { ...init, headers });
}
