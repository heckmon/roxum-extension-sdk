import type { Disposable } from "./disposable";

export interface EventsNamespace {
  on(event: string, callback: (data: unknown) => void): Disposable;
}

export declare const event: EventsNamespace;