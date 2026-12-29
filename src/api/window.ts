import type { Disposable } from "./disposable";

interface WindowNamespace {
  /**Show an information message with a blue info icon in the Snackbar.
   *
   *  Use the `persisting` parameter to control the dismissable behaviour.
   */
  showInformationMessage(
    /**The message displayed in the info message */
    message: string,
    /**false by default, set it to true to keep the message showing until a manual dismissal */
    persisting?: boolean
  ): Promise<void>;

  /**Show a warning message with a yellow warning icon in the Snackbar.
   *
   * Use the `persisting` parameter to control the dismissable behaviour.
   */
  showWarningMessage(
    /**The message displayed in the warning message */
    message: string,
    /**false by default, set it to true to keep the message showing until a manual dismissal */
    persisting?: boolean
  ): Promise<void>;

  /**Show an error message with a red info error in the Snackbar.
   *
   * Use the `persisting` parameter to control the dismissable behaviour.
   */
  showErrorMessage(
    /**The message displayed in the error message */
    message: string,
    /**false by default, set it to true to keep the message showing until a manual dismissal */
    persisting?: boolean
  ): Promise<void>;

  /**Show a persisting loading message with an optional progress. */
  showLoadingMessage(
    /**The message displayed in the loading message */
    message: string,
    /**Null by default, set it for showing progress in the loading message*/
    progress?: number
  ): Promise<void>;

  /** Opens a webview tab for a file. `viewType` must match a `viewers` entry in the manifest. */
  openWebview(viewType: string, filePath: string, title?: string): Promise<void>;
  
  /** `message` is sent as a string; use JSON for structured data. */
  postWebviewMessage(viewType: string, filePath: string, message: string): Promise<void>;
  
  /** For sidebar panels, `instanceId` is an empty string. */
  onDidReceiveWebviewMessage(
    viewType: string,
    callback: (instanceId: string, message: string) => void
  ): Disposable;
}

export declare const window: WindowNamespace;