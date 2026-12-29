import { randomBytes, timingSafeEqual } from "node:crypto";
import { WebSocket, WebSocketServer, type RawData } from "ws";
import {
  PROTOCOL_VERSION,
  type AppToCli,
  type CliToApp,
  type HelloMessage,
  type StatusMessage,
} from "../protocol";

export interface ServerOptions {
  host: string;
  port: number;
  token: string;
}

export interface ServerHooks {
  log(line: string): void;
  onReady(sendTo: (message: CliToApp) => void, peer: string): void;
  onStatus(status: StatusMessage): void;
}

export interface DevServer {
  readonly session: string;
  broadcast(message: CliToApp): number;
  close(): Promise<void>;
}

const AUTH_TIMEOUT_MS = 5000;

export function startServer(options: ServerOptions, hooks: ServerHooks): Promise<DevServer> {
  const session = randomBytes(4).toString("hex");
  const expected = Buffer.from(options.token);
  const authed = new Set<WebSocket>();

  return new Promise((resolve, reject) => {
    const wss = new WebSocketServer({ host: options.host, port: options.port });
    let listening = false;

    wss.on("error", (error: NodeJS.ErrnoException) => {
      if (!listening) {
        reject(
          error.code === "EADDRINUSE"
            ? new Error(`port ${options.port} is already in use. Pass --port to choose another.`)
            : error,
        );
      } else {
        hooks.log(`server error: ${error.message}`);
      }
    });

    wss.on("listening", () => {
      listening = true;
      resolve({
        session,
        broadcast(message) {
          const payload = JSON.stringify(message);
          let sent = 0;
          for (const socket of authed) {
            if (socket.readyState === WebSocket.OPEN) {
              socket.send(payload);
              sent++;
            }
          }
          return sent;
        },
        close() {
          return new Promise<void>((done) => {
            for (const socket of wss.clients) socket.terminate();
            wss.close(() => done());
          });
        },
      });
    });

    wss.on("connection", (socket: WebSocket, req) => {
      const peer = req.socket.remoteAddress ?? "unknown";
      let isAuthed = false;
      hooks.log(`connection from ${peer}`);

      const authTimer = setTimeout(() => {
        if (!isAuthed) {
          hooks.log(`${peer}: no response within ${AUTH_TIMEOUT_MS} ms, closing`);
          socket.close(4003, "request timeout");
        }
      }, AUTH_TIMEOUT_MS);

      socket.on("message", (data: RawData) => {
        let msg: unknown;
        try {
          msg = JSON.parse(data.toString());
        } catch {
          hooks.log(`${peer}: dropped non-JSON message`);
          return;
        }
        if (typeof msg !== "object" || msg === null) return;

        if (!isAuthed) {
          const hello = msg as Partial<HelloMessage>;

          if (hello.type !== "hello" || typeof hello.token !== "string" || !tokenMatches(hello.token)) {
            hooks.log(`${peer}: rejected (bad token)`);
            socket.close(4001, "unauthorized");
            return;
          }
          if (hello.apiVersion !== PROTOCOL_VERSION) {
            hooks.log(`${peer}: rejected (protocol ${hello.apiVersion}, expected ${PROTOCOL_VERSION})`);
            socket.close(4002, "protocol mismatch");
            return;
          }

          isAuthed = true;
          clearTimeout(authTimer);
          authed.add(socket);
          hooks.log(`authenticated ${peer} (app ${hello.appVersion ?? "unknown"})`);

          const sendTo = (out: CliToApp) => {
            if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(out));
          };
          sendTo({ type: "welcome", session });
          hooks.onReady(sendTo, peer);
          return;
        }

        const incoming = msg as AppToCli;
        if (incoming.type === "status") {
          hooks.onStatus(incoming);
        } else {
          hooks.log(`${peer}: unexpected message type "${(incoming as { type?: string }).type}"`);
        }
      });

      socket.on("error", (error) => hooks.log(`${peer}: socket error: ${error.message}`));

      socket.on("close", () => {
        clearTimeout(authTimer);
        if (authed.delete(socket)) hooks.log(`device disconnected (${peer})`);
      });
    });

    function tokenMatches(candidate: string): boolean {
      const got = Buffer.from(candidate);
      return got.length === expected.length && timingSafeEqual(got, expected);
    }
  });
}