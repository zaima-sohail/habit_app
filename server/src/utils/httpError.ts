export interface HttpError {
  status: number;
  message: string;
}

export function isHttpError(err: unknown): err is HttpError {
  if (!err || typeof err !== "object") return false;
  const maybe = err as { status?: unknown; message?: unknown };
  return (
    typeof maybe.status === "number" &&
    Number.isFinite(maybe.status) &&
    typeof maybe.message === "string"
  );
}

export function getHttpStatus(err: unknown, defaultStatus = 500): number {
  return isHttpError(err) ? err.status : defaultStatus;
}

export function getHttpMessage(err: unknown, defaultMessage = "Server error"): string {
  if (isHttpError(err)) return err.message;
  if (err instanceof Error) return err.message || defaultMessage;
  return defaultMessage;
}

