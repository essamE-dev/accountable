export type FieldErrors = Record<string, string>;

export class ApiError extends Error {
  status: number;
  fieldErrors: FieldErrors;

  constructor(status: number, message: string, fieldErrors: FieldErrors = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

/** How the client gets a token, and who it tells when the backend refuses one. */
export type SignInConnection = {
  token: () => Promise<string | null>;
  refused: (token: string) => void;
};

let signIn: SignInConnection | null = null;

/** Called by the sign-in feature, so that shared/ never has to import from it. */
export function connectSignIn(connection: SignInConnection | null): void {
  signIn = connection;
}

function failure(status: number, data: { errors?: FieldErrors } | null): ApiError {
  if (status === 422 && data?.errors) {
    return new ApiError(422, "Some fields need attention.", data.errors);
  }
  if (status === 404) return new ApiError(404, "This record no longer exists.");
  if (status === 503) {
    return new ApiError(
      503,
      "Accountable can't check your sign-in right now. Try again in a minute.",
    );
  }
  return new ApiError(status, "Something went wrong. Please try again.");
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = await signIn?.token();
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (body !== undefined) headers.set("Content-Type", "application/json");
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check it is running and try again.");
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (response.ok) return data as T;
  // Without a token it's a refused sign-in, which the sign-in screen explains itself.
  if (response.status === 401 && token) signIn?.refused(token);
  throw failure(response.status, data);
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body: unknown) => request<T>("POST", path, body),
  put: <T>(path: string, body: unknown) => request<T>("PUT", path, body),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  del: (path: string) => request<void>("DELETE", path),
};
