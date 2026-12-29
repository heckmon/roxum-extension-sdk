type CommandCallback = (...args: any[]) => unknown;

interface CommandsNamespace {
  /**Register a command that can be executed later on demand. */
  
  registerCommand(command: string, callback: CommandCallback): Disposable;

  /**Execute a registered command */
  executeCommand<T = unknown>(command: string, ...args: unknown[]): Promise<T>;
}

export declare const commands: CommandsNamespace;