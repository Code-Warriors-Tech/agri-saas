import { looksLikeJsonParseError } from "./http-errors";

export const SERVICE_UNAVAILABLE_MESSAGE =
  "Something went wrong on our end. Please try again in a moment.";

function looksLikeHtmlResponse(text: string) {
  const trimmed = text.trimStart().toLowerCase();
  return trimmed.startsWith("<!doctype") || trimmed.startsWith("<html") || trimmed.startsWith("<");
}

function httpErrorMessage(status: number) {
  if (status === 404) {
    return "The requested service was not found. Please refresh and try again.";
  }
  if (status >= 500) {
    return SERVICE_UNAVAILABLE_MESSAGE;
  }
  if (status === 401 || status === 403) {
    return "You don't have permission to do that.";
  }
  return "Unable to complete your request. Please try again.";
}

export async function parseJsonResponse<T>(response: Response): Promise<T> {
  const text = await response.text();

  if (!text.trim()) {
    if (!response.ok) {
      throw new Error(httpErrorMessage(response.status));
    }
    return {} as T;
  }

  if (looksLikeHtmlResponse(text)) {
    throw new Error(httpErrorMessage(response.status));
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(SERVICE_UNAVAILABLE_MESSAGE);
  }
}

export async function readApiResponse<T>(
  response: Response,
  fallback = "Unable to complete your request. Please try again.",
): Promise<T> {
  const data = await parseJsonResponse<T>(response);

  if (!response.ok) {
    const error =
      typeof data === "object" &&
      data !== null &&
      "error" in data &&
      typeof data.error === "string"
        ? data.error.trim()
        : "";
    throw new Error(error || fallback);
  }

  return data;
}

export function toUserFetchError(error: unknown, fallback = SERVICE_UNAVAILABLE_MESSAGE) {
  if (error instanceof Error) {
    const message = error.message.trim();
    if (!message || looksLikeJsonParseError(message)) {
      return fallback;
    }
    return message;
  }

  return fallback;
}
