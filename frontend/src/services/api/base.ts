// Shared error + response shapes for the swappable service layer.
// Mock services throw MockApiError; the future production adapter (real fetch) will
// throw the same type built from HTTP status + parsed body (see docs/API_CONTRACT.md).
export class MockApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

// NO artificial delay: mock services resolve immediately. A production adapter only
// replaces the transport, never the response shapes.
export const ok = <T,>(value: T): Promise<T> => Promise.resolve(value);
