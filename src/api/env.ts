interface EnvNamespace {
  /**Get the copied text from the clipboard */
  getClipboardText(): Promise<string>

  /**Set a text to the device clipboard, and the user can paste it anywhere. */
  setClipboardText(text: string): Promise<void>
}

export declare const env: EnvNamespace;