export interface WindowNamespace {
  showInformationMessage(
      message: string
  ): Promise<void>;

  showWarningMessage(
      message: string
  ): Promise<void>;

  showErrorMessage(
      message: string
  ): Promise<void>;
}