export type CommandHandler = (...args: unknown[]) => unknown

export interface CommandsNamespace {
  registerCommand(command: string, callback: CommandHandler): void
  executeCommand(command: string, ...args: unknown[]): void
}