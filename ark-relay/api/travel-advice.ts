import { timingSafeEqual } from "node:crypto"
import type { IncomingMessage, ServerResponse } from "node:http"

const ARK_ENDPOINT = "https://ark.cn-beijing.volces.com/api/plan/v3/chat/completions"
const MAX_BODY_BYTES = 20_000

interface RelayRequest extends IncomingMessage {
  body?: unknown
}

function authorized(request: RelayRequest) {
  const expected = process.env.ARK_RELAY_SECRET
  const authorization = request.headers.authorization
  if (!expected || !authorization?.startsWith("Bearer ")) return false

  const received = authorization.slice(7)
  const expectedBuffer = Buffer.from(expected)
  const receivedBuffer = Buffer.from(received)
  return expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer)
}

async function readBody(request: RelayRequest) {
  if (request.body !== undefined) {
    return typeof request.body === "string" ? request.body : JSON.stringify(request.body)
  }

  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += buffer.length
    if (size > MAX_BODY_BYTES) throw new Error("request_too_large")
    chunks.push(buffer)
  }
  return Buffer.concat(chunks).toString("utf8")
}

function validArkRequest(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false
  const body = value as Record<string, unknown>
  return body.model === "ark-code-latest" &&
    body.stream === true &&
    Array.isArray(body.messages) &&
    body.messages.length === 2 &&
    typeof body.max_tokens === "number" &&
    body.max_tokens > 0 &&
    body.max_tokens <= 1_200
}

export default async function handler(request: RelayRequest, response: ServerResponse) {
  if (request.method === "GET") {
    response.writeHead(200, { "Content-Type": "application/json; charset=utf-8" })
    response.end(JSON.stringify({ ok: true, service: "travel-footprint-ark-relay" }))
    return
  }
  if (request.method !== "POST") {
    response.writeHead(405, { Allow: "GET, POST" })
    response.end()
    return
  }
  if (!authorized(request)) {
    response.writeHead(401, { "Content-Type": "application/json; charset=utf-8" })
    response.end(JSON.stringify({ ok: false, error: "unauthorized" }))
    return
  }
  if (!process.env.ARK_AGENT_PLAN_API_KEY) {
    response.writeHead(503, { "Content-Type": "application/json; charset=utf-8" })
    response.end(JSON.stringify({ ok: false, error: "ark_not_configured" }))
    return
  }

  try {
    const bodyText = await readBody(request)
    if (Buffer.byteLength(bodyText, "utf8") > MAX_BODY_BYTES) throw new Error("request_too_large")
    const body = JSON.parse(bodyText) as unknown
    if (!validArkRequest(body)) {
      response.writeHead(400, { "Content-Type": "application/json; charset=utf-8" })
      response.end(JSON.stringify({ ok: false, error: "invalid_request" }))
      return
    }

    response.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Accel-Buffering": "no",
      "X-Relay-Region": process.env.VERCEL_REGION ?? "unknown",
    })
    response.write(": relay-connected\n\n")

    const upstream = await fetch(ARK_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.ARK_AGENT_PLAN_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: bodyText,
      signal: AbortSignal.timeout(180_000),
    })

    if (!upstream.ok) {
      let upstreamCode = "unknown"
      try {
        const payload = await upstream.json() as {
          code?: unknown
          error?: { code?: unknown } | unknown
        }
        const candidate = typeof payload.code === "string"
          ? payload.code
          : typeof payload.error === "object" && payload.error &&
              "code" in payload.error && typeof payload.error.code === "string"
            ? payload.error.code
            : "unknown"
        if (/^[A-Za-z0-9_-]{1,80}$/.test(candidate)) upstreamCode = candidate
      } catch {
        upstreamCode = "unreadable"
      }
      console.warn("ark_upstream_error", JSON.stringify({
        status: upstream.status,
        code: upstreamCode,
        region: process.env.VERCEL_REGION ?? "unknown",
      }))
      response.write(`event: relay-error\ndata: ${JSON.stringify({
        status: upstream.status,
        code: upstreamCode,
      })}\n\n`)
      response.end()
      return
    }
    if (!upstream.body) {
      response.end()
      return
    }

    const reader = upstream.body.getReader()
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      response.write(Buffer.from(value))
    }
    response.end()
  } catch (error) {
    const code = error instanceof Error ? error.message : "relay_error"
    console.error(
      "ark_relay_error",
      code === "request_too_large" ? code : "upstream_fetch_failed",
    )
    if (!response.headersSent) {
      response.writeHead(code === "request_too_large" ? 413 : 502, {
        "Content-Type": "application/json; charset=utf-8",
      })
      response.end(JSON.stringify({ ok: false, error: code === "request_too_large" ? code : "relay_error" }))
      return
    }
    response.write(`event: relay-error\ndata: ${JSON.stringify({ error: "relay_error" })}\n\n`)
    response.end()
  }
}
