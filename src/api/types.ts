export interface Position {
  line: number;
  character: number;
}

export interface Range {
  start: Position;
  end: Position;
}

export interface WorkspaceFolder {
  readonly name: string;
  readonly path: string;
}

export interface WorkspaceItem {
  type: "file" | "folder";
  name: string;
  path: string;
  size: number;
  filesCount?: number;
}

export interface EditBuilder {
  replace(range: Range, text: string): void;
  insert(position: Position, text: string): void;
  delete(range: Range): void;
}

export interface TextDocument {
  readonly fileName: string;
  readonly lineCount: number;
  readonly languageId: string;
  readonly isUntitled: boolean;

  getText(range?: Range): Promise<string>;
  setText(text: string): Promise<void>;
  lineAt(line: number): Promise<{ text: string; lineNumber: number }>;
  save(): Promise<void>;
}

export interface TextEditor {
  readonly document: TextDocument;
  readonly isActive: boolean;
  readonly viewColumn: number;

  selection(): Promise<Range>;
  setSelection(range: Range): Promise<void>;
  edit(builder: (editBuilder: EditBuilder) => void): Promise<void>;
  revealRange(range: Range): Promise<void>;
  close(): Promise<void>;
}

export interface TextDocumentChangeEvent {
  document: { path: string; parent: string };
  contentChanges: { text: string }[];
}