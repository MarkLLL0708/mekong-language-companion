import { createFileRoute } from '@tanstack/react-router'
import { verifyWsTicket } from '@/lib/video-ticket'
import { signalingFrameMetadata } from '@/lib/signaling-diagnostics'

// Vidu's control WebSocket requires the API key in an Authorization header,
// which browsers cannot set on a WebSocket handshake. This route proxies the
// connection server-side: the browser presents a short-lived signed ticket
// (minted by startVideoCall), we verify it, then open the upstream socket to
// Vidu with the key in the header. The key never reaches the browser.

interface WorkerWebSocket extends WebSocket {
  accept(): void
}

const UPSTREAM_BASE = 'https://api.vidu.com/live/ws/live/connect'

export const Route = createFileRoute('/api/public/vidu-ws')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const traceId = crypto.randomUUID()
        const begun = Date.now()
        const trace = (event: string, detail: Record<string, unknown> = {}) =>
          console.log('[call] vidu-ws', { traceId, event, elapsedMs: Date.now() - begun, ...detail })
        trace('handler_entered')
        if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') {
          return Response.json({ ok: false, reason: 'websocket upgrade required', supported: typeof (globalThis as Record<string, unknown>)['WebSocketPair'] === 'function' }, { status: 426, headers: { 'Cache-Control': 'no-store' } })
        }
        const url = new URL(request.url)
        const ticket = url.searchParams.get('ticket') ?? ''
        const connId = url.searchParams.get('conn_id') ?? ''
        const apiKey = process.env['VIDU_API_KEY']
        const ticketSecret = process.env['WS_TICKET_SECRET']
        if (!apiKey || !ticketSecret) {
          return Response.json({ ok: false, reason: 'server not configured' }, { status: 500 })
        }
        console.log('[call] vidu-ws relay request received')
        const liveId = await verifyWsTicket(ticket, ticketSecret)
        if (!liveId || !/^[0-9a-f-]{36}$/i.test(connId)) {
          trace('ticket_rejected')
          return Response.json({ ok: false, reason: 'invalid ticket' }, { status: 403 })
        }

        console.log('[call] vidu-ws ticket verified', { liveId })
        const PairCtor = (globalThis as Record<string, unknown>)['WebSocketPair'] as
          | (new () => { 0: WorkerWebSocket; 1: WorkerWebSocket })
          | undefined
        if (!PairCtor) {
          trace('runtime_has_no_websocket_pair')
          return Response.json({ ok: false, reason: 'websocket not supported here' }, { status: 501 })
        }

        // Open the upstream socket to Vidu with the API key in the header.
        const upstreamUrl = `${UPSTREAM_BASE}?live_id=${encodeURIComponent(liveId)}&conn_id=${encodeURIComponent(connId)}`
        let upstream: WebSocket
        try {
          trace('upstream_handshake_started')
          const res = await fetch(upstreamUrl, {
            headers: {
              Upgrade: 'websocket',
              Authorization: `Token ${apiKey}`,
            },
          })
          const socket = (res as unknown as { webSocket?: WorkerWebSocket }).webSocket
          if (res.status !== 101 || !socket) {
            console.error('[call] vidu-ws upstream rejected', res.status)
            return Response.json({ ok: false, reason: 'upstream rejected' }, { status: 502 })
          }
          upstream = socket
          socket.accept()
          console.log('[call] vidu-ws upstream opened')
          trace('upstream_handshake_accepted')
        } catch (err) {
          trace('upstream_handshake_exception', { errorType: err instanceof Error ? err.name : 'unknown' })
          return Response.json({ ok: false, reason: 'upstream unavailable' }, { status: 502 })
        }

        const pair = new PairCtor()
        const client = pair[0]
        const server = pair[1]
        server.accept()
        let inbound = 0
        let outbound = 0
        trace('client_upgrade_accepted')

        server.addEventListener('message', (event) => {
          trace('client_frame', { sequence: ++inbound, ...signalingFrameMetadata(event.data) })
          try { upstream.send(event.data as string) } catch { trace('upstream_send_failed') }
        })
        upstream.addEventListener('message', (event) => {
          trace('upstream_frame', { sequence: ++outbound, ...signalingFrameMetadata(event.data) })
          try { server.send(event.data as string) } catch { trace('client_send_failed') }
        })
        server.addEventListener('close', (event) => {
          trace('client_closed', { code: event.code, clean: event.wasClean, inbound, outbound })
          try { upstream.close() } catch { /* already closed */ }
        })
        upstream.addEventListener('close', (event) => {
          trace('upstream_closed', { code: event.code, clean: event.wasClean, inbound, outbound })
          try { server.close() } catch { /* already closed */ }
        })
        server.addEventListener('error', () => {
          trace('client_socket_error', { inbound, outbound })
          try { upstream.close() } catch { /* already closed */ }
        })
        upstream.addEventListener('error', () => {
          trace('upstream_socket_error', { inbound, outbound })
          try { server.close() } catch { /* already closed */ }
        })

        return new Response(null, {
          status: 101,
          webSocket: client,
        } as ResponseInit & { webSocket: WorkerWebSocket })
      },
    },
  },
})
