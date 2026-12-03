export async function postAI<TReq, TRes>(endpoint: string, payload: TReq): Promise<TRes> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.error === "string" && data.error.length > 0
        ? data.error
        : `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data as TRes;
}
