export const PROTOCOL_VERSION = 1;
export const APP_VERSION = "3.0.0";

export interface HelloMessage {
  type: "hello";
  token: string;
  apiVersion: number;
  appVersion: string;
}

export interface WelcomeMessage {
  type: "welcome";
  session: string;
}

export interface InstallFile {
  path: string;
  content: string;
  encoding?: "utf8" | "base64";
}

export interface InstallMessage {
  type: "install";
  id: string;
  files: InstallFile[];
}

export interface UnloadMessage {
  type: "unload";
  id: string;
}

export interface StatusMessage {
  type: "status";
  id: string;
  ok: boolean;
  error?: string;
}

export interface LogMessage {
  type: "log";
  level: "log" | "info" | "warn" | "error";
  text: string;
}

export type AppToCli = HelloMessage | StatusMessage;
export type CliToApp = WelcomeMessage | InstallMessage | UnloadMessage | LogMessage;