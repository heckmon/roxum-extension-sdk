import type { TextDocument, TextDocumentChangeEvent, TextEditor, WorkspaceFolder, WorkspaceItem } from "./types";

interface WorkspaceNamespace {
  /**Get an array contains the file and folders in the workspace. */
  getWorkspaceItems(): Promise<WorkspaceItem[] | null>;
  /**List the directories in the workspace. */
  listDirectory(path: string): Promise<WorkspaceItem[]>;

  /**List of currently opened text editors. */
  readonly visibleTextEditors: TextEditor[];

  /**Current active/focusing text editor. */
  readonly activeTextEditor: TextEditor | undefined;
  readonly workspaceFolders: WorkspaceFolder[];

  /**Read the contents of a text file in the workspace. */
  readTextFile(path: string): Promise<string>;

  /**Open a workspace document in the editor.
   * 
  Throws error when try to open a document outside the workspace. */
  openTextDocument(path: string): Promise<void>;

  /**A listener that listens to the workspace and lists opened and removed editors. */
  onDidChangeWorkspaceFolders(
    callback: (event: { added: WorkspaceFolder[]; removed: WorkspaceFolder[] }) => void
  ): Disposable;

  /**A listener that listens to the change in active/focusing editor. */
  onDidChangeActiveTextEditor(callback: (editor: TextEditor | undefined) => void): Disposable;

  /**A listener fires when a document is opened in the editor. */
  onDidOpenTextDocument(callback: (document: TextDocument) => void): Disposable;

  /**A listener fires when a document is closed from the editor. */
  onDidCloseTextDocument(callback: (id: string) => void): Disposable;

  /**A listener fires when the editor active/focusing editor changes. */
  onDidChangeTextDocument(callback: (event: TextDocumentChangeEvent) => void): Disposable;
}

export declare const workspace: WorkspaceNamespace;