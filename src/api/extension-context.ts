import type { Disposable } from "./disposable";

export interface ExtensionContext {
  /**
   * An array of resources that will be disposed
   * when the extension is deactivated.
   */
  subscriptions: Disposable[]
  /**
   * The unique identifier for the extension.
   */ 
  extensionId: string
}