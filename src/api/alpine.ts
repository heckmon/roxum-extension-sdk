interface AlpineNamespace {
  /**Set an environment variable in the underlying alpine backend of Roxum. */
  setEnvironmentVariable(key: string, value: string): Promise<void>;

  /**Get the value of an environment variable form the alpine linux OS running in Roxum. */
  getEnvironmentVariable(key: string): Promise<string>;

  /**Run a shell command in the alpine linux backend of Roxum. */
  runCommand(command: string): Promise<void>
}

export declare const alpine: AlpineNamespace;