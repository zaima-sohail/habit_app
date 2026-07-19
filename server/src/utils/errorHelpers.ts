// src/utils/errorHelpers.ts

// Narrows an unknown caught error into a safe shape we can read message/code from
export function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  if (typeof err === "object" && err !== null && "message" in err) {
    return String((err as { message: unknown }).message);
  }
  return "An unexpected error occurred";
}

export function getErrorCode(err: unknown): number | string | undefined {
  if (typeof err === "object" && err !== null && "code" in err) {
    return (err as { code: number | string }).code;
  }
  return undefined;
}

export function getErrorStatus(err: unknown): number | undefined {
  if (typeof err === "object" && err !== null && "status" in err) {
    return (err as { status: number }).status;
  }
  return undefined;
}