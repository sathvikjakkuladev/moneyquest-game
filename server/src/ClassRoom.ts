// One Durable Object per class: the class's WebSockets, using the hibernation API so an idle class
// costs nothing. Each socket's state lives in its attachment, so it survives hibernation; pings are
// answered automatically without waking the object.
import { DurableObject } from 'cloudflare:workers';
import { CLOSE, MAX_MESSAGE, parseClient, BATCH_MS } from '../../src/net/protocol.ts';
import { sha256 } from './crypto.ts';
import type { Env } from './env.ts';
import { TICK_MS } from './duels.ts';
import type { Conn, Member, Out } from './hub.ts';
import { Hub } from './hub.ts';
import { goalFor } from './progress.ts';

interface Attachment { pid: number; classId: string; opened: number; conn: Conn | null }

/** Teacher actions, sent by the Worker after it updates D1 (see roomAdmin in classes.ts). */
export type RoomAdmin =
  | { kind: 'mute'; memberId: string; on: boolean }
  | { kind: 'kick'; memberId: string | null }
  | { kind: 'goal'; n: number; of: number } // the weekly goal changed: tell everyone connected
  | { kind: 'roster' } // who's online and where, for the teacher dashboard
  | { kind: 'world'; memberId: string | null; on: boolean }; // world mode changed for one student or the whole class

const HELLO_TIMEOUT_MS = 5000;

export class ClassRoom extends DurableObject<Env> {
  hub = new Hub();
  timer: ReturnType<typeof setTimeout> | null = null;
  duelTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}'));
    for (const ws of ctx.getWebSockets()) {
      const a = ws.deserializeAttachment() as Attachment | null;
      if (a?.conn) this.hub.restore(a.conn);
      else if (a) this.hub.reserve(a.pid); // still saying hello: keep its id unique
    }
  }

  override async fetch(req: Request): Promise<Response> {
    // Teacher actions. Only the Worker can send these: it forwards nothing but /ws/class/<code> upgrades.
    if (new URL(req.url).pathname === '/admin' && req.method === 'POST' && req.headers.get('Upgrade') === null) return this.admin((await req.json()) as RoomAdmin);
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    const classId = req.headers.get('X-Class-Id') ?? '';
    const { 0: client, 1: server } = new WebSocketPair();
    const pid = this.hub.newPid();
    this.ctx.acceptWebSocket(server, [String(pid)]);
    server.serializeAttachment({ pid, classId, opened: Date.now(), conn: null } satisfies Attachment);
    setTimeout(() => {
      const a = server.deserializeAttachment() as Attachment | null;
      if (a && !a.conn) this.close(server, CLOSE.badHello, 'Say hello first');
    }, HELLO_TIMEOUT_MS);
    return new Response(null, { status: 101, webSocket: client });
  }

  override async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    if (typeof data !== 'string' || data.length > MAX_MESSAGE) return this.close(ws, CLOSE.policy, 'Message too big');
    const a = ws.deserializeAttachment() as Attachment;
    const msg = parseClient(data);
    const now = Date.now();

    if (!a.conn) {
      if (!msg || msg.t !== 'hello') return this.close(ws, CLOSE.badHello, 'Say hello first');
      const m = await this.env.DB.prepare('SELECT id, public_name, muted FROM members WHERE token_hash = ? AND class_id = ?').bind(await sha256(msg.token), a.classId).first<Member>();
      if (!m) return this.close(ws, CLOSE.notMember, 'Not in this class');
      // One connection per student: a new one (another tab or device) replaces the old.
      for (const other of this.ctx.getWebSockets()) {
        const oa = other.deserializeAttachment() as Attachment | null;
        if (other !== ws && oa?.conn?.memberId === m.id) {
          this.send(this.hub.leave(oa.pid));
          this.close(other, CLOSE.replaced, 'Opened somewhere else');
        }
      }
      const out = this.hub.hello(a.pid, m, msg, now);
      a.conn = this.hub.conns.get(a.pid)!;
      ws.serializeAttachment(a);
      const goal = await goalFor(this.env, a.classId, now);
      const w = await this.env.DB.prepare('SELECT c.world_mode, m.world_muted FROM members m JOIN classes c ON c.id = m.class_id WHERE m.id = ?').bind(m.id).first<{ world_mode: number; world_muted: number }>();
      this.send([...out, { to: a.pid, msg: { t: 'goal', n: goal.n, of: goal.of } }, { to: a.pid, msg: { t: 'world', on: !!w?.world_mode && !w.world_muted } }]);
      await this.env.DB.prepare('UPDATE members SET last_seen = ? WHERE id = ?').bind(now, m.id).run();
      return;
    }

    const r = this.hub.handle(a.pid, msg, now);
    a.conn = this.hub.conns.get(a.pid) ?? null;
    ws.serializeAttachment(a);
    this.send(r.out);
    if (r.close) return this.close(ws, CLOSE.policy, 'Too many bad messages');
    if (r.report && a.conn) {
      await this.env.DB.prepare('INSERT INTO reports (id, reporter_id, reporter_class, target_id, target_class, world, history, created_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?)')
        .bind(crypto.randomUUID(), a.conn.memberId, a.classId, r.report.targetMemberId, a.classId, JSON.stringify(r.report.history), now)
        .run();
    }
    if (this.hub.dirty.size && !this.timer) this.timer = setTimeout(() => this.flush(), BATCH_MS);
    this.duelTick();
  }

  override async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    this.drop(ws);
    this.close(ws, code === 1005 || code === 1006 ? 1000 : code, 'Bye');
  }

  override async webSocketError(ws: WebSocket): Promise<void> {
    this.drop(ws);
  }

  /** A teacher muted, unmuted or removed a student (or deleted the class): apply it now. */
  private admin(cmd: RoomAdmin): Response {
    if (cmd.kind === 'roster') return Response.json({ online: this.hub.roster() });
    if (cmd.kind === 'world') {
      // Tell the games, and say which screens they're on so the Worker can close their world sockets.
      const hit = [...this.hub.conns.values()].filter((c) => cmd.memberId === null || c.memberId === cmd.memberId);
      this.send(hit.map((c) => ({ to: c.pid, msg: { t: 'world' as const, on: cmd.on } })));
      return Response.json({ screens: [...new Set(hit.map((c) => c.s).filter(Boolean))] });
    }
    if (cmd.kind === 'goal') {
      this.send([...this.hub.conns.keys()].map((to) => ({ to, msg: { t: 'goal' as const, n: cmd.n, of: cmd.of } })));
    } else if (cmd.kind === 'mute') {
      const { out, pids } = this.hub.setMuted(cmd.memberId, !!cmd.on);
      for (const pid of pids) this.saveConn(pid);
      this.send(out);
    } else {
      for (const pid of this.hub.pidsOf(cmd.memberId)) {
        const ws = this.ctx.getWebSockets(String(pid))[0];
        this.send(this.hub.leave(pid));
        if (ws) this.close(ws, CLOSE.notMember, 'Removed from the class');
      }
    }
    return new Response(null, { status: 204 });
  }

  private saveConn(pid: number): void {
    const ws = this.ctx.getWebSockets(String(pid))[0];
    const a = ws?.deserializeAttachment() as Attachment | null;
    if (ws && a) ws.serializeAttachment({ ...a, conn: this.hub.conns.get(pid) ?? null });
  }

  private drop(ws: WebSocket): void {
    const a = ws.deserializeAttachment() as Attachment | null;
    if (a) this.send(this.hub.leave(a.pid));
  }

  /** Duels need timeouts (unanswered challenges and questions): tick while any are going on. */
  private duelTick(): void {
    if (this.duelTimer || !this.hub?.duels.active) return;
    this.duelTimer = setTimeout(() => {
      this.duelTimer = null;
      if (this.hub) this.send(this.hub.duels.tick(Date.now()));
      this.duelTick();
    }, TICK_MS);
  }

  private flush(): void {
    this.timer = null;
    this.send(this.hub.flush());
  }

  private send(out: Out[]): void {
    for (const o of out) {
      const ws = this.ctx.getWebSockets(String(o.to))[0];
      try {
        ws?.send(JSON.stringify(o.msg));
      } catch {
        /* closing: the close handler tidies up */
      }
    }
  }

  private close(ws: WebSocket, code: number, reason: string): void {
    try {
      ws.close(code, reason);
    } catch {
      /* already closed */
    }
  }
}
