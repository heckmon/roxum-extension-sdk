interface LspNamespace {
  register(provider: LspProvider): Promise<void>;
  unregister(id: string): Promise<void>
}

interface LspProvider {
  /**The list of file extensions that can invoke the LSP server.
   * 
   * eg ['py', 'pyi'] for python
   */
  fileExtensions: string[];
  /**The shell command to start this LSP server in alpine linux.
   * 
   * eg: "clangd" for clangd
   */
  command: string;
  /**The optional arguments for the `command`.
   * 
   * eg: ['--stdio']
    */
  args?: string[];
  /**The installation command for the corresponding language server in the alpine linux.
   * 
   * eg: for, ccls the installation command is `apk add ccls musl-dev`
   */
  install: string;
  /**The command that uninstalls the installed language server.
   * 
   * eg: `apk del ccls`
   */
  uninstall: string;
  /**The optional environment variables for the alpine shell instance that runs the LSP server.*/
  env?: Record<string, string>;
}

export declare const lsp: LspNamespace;