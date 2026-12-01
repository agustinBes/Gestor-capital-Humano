export async function GET(request: Request) {
  const backendUrl = (process.env.BACKEND_API_URL ?? "http://localhost:8080").replace(/\/+$/, "");
  const query = new URL(request.url).search;
  const response = await fetch(`${backendUrl}/gestionar-preguntas/buscar/${query}`, {
    cache: "no-store",
  });

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: {
      "content-type": response.headers.get("content-type") ?? "application/json",
    },
  });
}
