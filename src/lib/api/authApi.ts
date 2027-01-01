export type BackendUserRole =
  | "CUSTOMER"
  | "STAFF"
  | "STORAGE_MANAGER"
  | "ADMIN";

export interface AuthSessionInfo {
  authenticated: boolean;
  userId?: string | null;
  deviceId?: string | null;
  fullName?: string | null;
  email?: string | null;
  role?: BackendUserRole | null;
  expired?: boolean;
}

export interface LoginRequestBody {
  email: string;
  password: string;
}

export interface LoginResponse {
  deviceId?: string;
  [key: string]: unknown;
}

export interface RegisterRequestBody {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  address: string;
}

export interface RegisterResponse {
  id?: string;
  email?: string;
  fullName?: string;
  phone?: string;
  address?: string;
  message?: string;
  [key: string]: unknown;
}

export interface RefreshTokenResponse {
  deviceId?: string;
  [key: string]: unknown;
}

export interface SendOtpRequestBody {
  email: string;
}

export interface VerifyOtpRequestBody {
  email: string;
  otp: string;
}

export interface ChangePasswordRequestBody {
  currentPassword: string;
  newPassword: string;
}

export interface ForgotPasswordRequestBody {
  email: string;
}

export interface ResetPasswordRequestBody {
  token: string;
  newPassword: string;
}

export interface ProfileStatusResponse {
  isComplete: boolean;
  hasFullName: boolean;
  hasPhone: boolean;
  hasAddress: boolean;
}

export interface UpdateUserProfileRequestBody {
  phone?: string;
  address?: string;
}

export interface UpdateUserProfileResponse {
  userId?: string;
  email?: string;
  fullName?: string;
  phone?: string;
  address?: string;
  role?: BackendUserRole;
  [key: string]: unknown;
}

export interface ApiMessageResponse {
  message?: string;
  verified?: boolean;
  [key: string]: unknown;
}

const AUTH_API_BASE = "/api/v1/auth";
const MAIL_API_BASE = "/api/v1/mail";
const USERS_API_BASE = "/api/v1/users";
const BACKEND_PUBLIC_URL =
  process.env.NEXT_PUBLIC_BACKEND_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:3000";

export interface GoogleCallbackParams {
  state: string;
  code?: string;
  error?: string;
}

export interface GoogleCallbackResponse {
  deviceId?: string;
  [key: string]: unknown;
}

export const GOOGLE_LOGIN_URL = `${BACKEND_PUBLIC_URL}/api/v1/auth/google`;
const GOOGLE_RETURN_TO_KEY = "humble_google_return_to";

/**
 * GET http://localhost:3000/api/v1/auth/google
 * Lưu lại trang cần quay về (trang vừa xem / redirect) rồi điều hướng sang Google OAuth.
 */
export function startGoogleLogin(returnTo?: string): void {
  if (typeof window === "undefined") return;
  try {
    let target = returnTo?.trim() || "";
    if (!target || target === "/login") {
      const ref = document.referrer;
      if (ref && ref.startsWith(window.location.origin)) {
        const refPath = ref.slice(window.location.origin.length) || "/";
        if (!refPath.startsWith("/login") && !refPath.startsWith("/auth/")) {
          target = refPath;
        }
      }
    }
    window.sessionStorage.setItem(GOOGLE_RETURN_TO_KEY, target || "/");
  } catch {
    // ignore storage errors
  }
  window.location.assign(GOOGLE_LOGIN_URL);
}

export function consumeGoogleReturnTo(): string {
  if (typeof window === "undefined") return "/";
  try {
    const saved = window.sessionStorage.getItem(GOOGLE_RETURN_TO_KEY);
    window.sessionStorage.removeItem(GOOGLE_RETURN_TO_KEY);
    if (saved && saved.startsWith("/") && !saved.startsWith("//")) {
      return saved;
    }
  } catch {
    // ignore
  }
  return "/";
}

/**
 * GET /api/v1/auth/google/callback?state=...&code=...&error=...
 * Xác thực callback từ Google (gửi kèm HttpOnly cookie `googleOAuth`) để nhận
 * HttpOnly cookies `accessToken` + `refreshToken` và `{ deviceId }`.
 */
export async function googleCallbackApi(
  params: GoogleCallbackParams,
  signal?: AbortSignal
): Promise<GoogleCallbackResponse> {
  const qs = new URLSearchParams({ state: params.state });
  if (params.code) qs.set("code", params.code);
  if (params.error) qs.set("error", params.error);

  const res = await fetch(`${AUTH_API_BASE}/google/callback?${qs.toString()}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "include",
    cache: "no-store",
    signal,
  });

  if (!res.ok) {
    throw new Error(
      await parseErrorMessage(res, "Xác thực đăng nhập Google thất bại")
    );
  }

  if (res.status === 204) return {};
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as GoogleCallbackResponse;
  } catch {
    return {};
  }
}

export function translateAuthErrorMessage(raw: string): string {
  const lower = raw.trim().toLowerCase();
  if (lower.includes("email already registered with another account")) {
    return "Email này đã được đăng ký bằng mật khẩu trước đó. Vui lòng đăng nhập bằng Email & Mật khẩu hoặc chọn tài khoản Google khác.";
  }
  if (lower.includes("email already registered")) {
    return "Email này đã được đăng ký trên hệ thống.";
  }
  if (lower.includes("invalid google oauth state")) {
    return "Phiên đăng nhập Google đã hết hạn hoặc không hợp lệ. Vui lòng bấm Đăng nhập bằng Google lại từ đầu.";
  }
  if (lower.includes("google login was denied")) {
    return "Bạn đã hủy đăng nhập bằng Google.";
  }
  if (lower.includes("invalid email or password") || lower.includes("invalid credentials")) {
    return "Email hoặc mật khẩu chưa chính xác.";
  }
  if (lower.includes("email otp is not verified")) {
    return "Mã OTP chưa được xác thực hoặc đã hết hạn. Vui lòng gửi lại mã OTP.";
  }
  if (lower.includes("please wait before requesting another")) {
    return "Vui lòng đợi khoảng 60 giây trước khi gửi lại yêu cầu.";
  }
  if (lower.includes("google accounts cannot reset password")) {
    return "Tài khoản đăng nhập bằng Google không sử dụng mật khẩu riêng. Vui lòng đăng nhập bằng Google.";
  }
  if (lower.includes("account is inactive")) {
    return "Tài khoản hiện đang tạm khóa.";
  }
  return raw;
}

async function parseErrorMessage(
  res: Response,
  fallback: string
): Promise<string> {
  try {
    const data = (await res.json()) as {
      message?: string | string[];
      error?: string;
    };
    if (Array.isArray(data.message) && data.message.length > 0) {
      return translateAuthErrorMessage(data.message.join(", "));
    }
    if (typeof data.message === "string" && data.message.trim()) {
      return translateAuthErrorMessage(data.message);
    }
    if (typeof data.error === "string" && data.error.trim()) {
      return translateAuthErrorMessage(data.error);
    }
  } catch {
    // Response body is not JSON
  }
  return `${fallback} (HTTP ${res.status})`;
}

/**
 * GET /api/auth/session (Next.js Route Handler)
 * Đọc HttpOnly cookie `accessToken` từ server để lấy `role`, `fullName`, `userId`
 * phục vụ điều hướng đúng trang theo role (CUSTOMER / STAFF / STORAGE_MANAGER / ADMIN).
 */
export async function getAuthSessionApi(
  signal?: AbortSignal
): Promise<AuthSessionInfo> {
  try {
    const res = await fetch("/api/auth/session", {
      method: "GET",
      headers: { Accept: "application/json" },
      credentials: "include",
      cache: "no-store",
      signal,
    });
    if (!res.ok) return { authenticated: false };
    return (await res.json()) as AuthSessionInfo;
  } catch {
    return { authenticated: false };
  }
}

/**
 * POST /api/v1/auth/login
 * Request body: { email, password }
 * Backend trả về { deviceId } và set HttpOnly cookies `accessToken` + `refreshToken`.
 */
export async function loginApi(
  payload: LoginRequestBody,
  signal?: AbortSignal
): Promise<LoginResponse> {
  const res = await fetch(`${AUTH_API_BASE}/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    credentials: "include",
    body: JSON.stringify({
      email: payload.email.trim(),
      password: payload.password,
    }),
    signal,
  });

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Đăng nhập thất bại"));
  }

  if (res.status === 204) return {};
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as LoginResponse;
  } catch {
    return {};
  }
}

/**
 * POST /api/v1/auth/register
 * Request body: { email, password, fullName, phone, address }
 */
export async function registerApi(
  payload: RegisterRequestBody,
  signal?: AbortSignal
): Promise<RegisterResponse> {
  const res = await fetch(`${AUTH_API_BASE}/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    credentials: "include",
    body: JSON.stringify({
      email: payload.email.trim(),
      password: payload.password,
      fullName: payload.fullName.trim(),
      phone: payload.phone.trim(),
      address: payload.address.trim(),
    }),
    signal,
  });

  if (!res.ok) {
    throw new Error(
      await parseErrorMessage(res, "Đăng ký tài khoản thất bại")
    );
  }

  if (res.status === 204) {
    return {};
  }

  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as RegisterResponse;
  } catch {
    return { message: text };
  }
}

let inflightRefreshPromise: Promise<RefreshTokenResponse> | null = null;

/**
 * POST /api/v1/auth/refresh-token
 * Tự động gửi HttpOnly cookie `refreshToken` qua credentials: "include"
 * và gộp các request refresh đồng thời để tránh rotate token trùng lặp.
 */
export async function refreshTokenApi(
  signal?: AbortSignal
): Promise<RefreshTokenResponse> {
  if (!inflightRefreshPromise) {
    inflightRefreshPromise = (async () => {
      const res = await fetch(`${AUTH_API_BASE}/refresh-token`, {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
        credentials: "include",
        signal,
      });

      if (!res.ok) {
        throw new Error(
          await parseErrorMessage(res, "Làm mới phiên đăng nhập thất bại")
        );
      }

      if (res.status === 204) return {};
      const text = await res.text();
      if (!text) return {};
      try {
        return JSON.parse(text) as RefreshTokenResponse;
      } catch {
        return {};
      }
    })().finally(() => {
      inflightRefreshPromise = null;
    });
  }

  return inflightRefreshPromise;
}

/**
 * POST /api/v1/auth/logout
 * Gửi HttpOnly cookie `refreshToken` để thu hồi phiên và xóa cookie trên backend.
 */
export async function logoutApi(signal?: AbortSignal): Promise<void> {
  const res = await fetch(`${AUTH_API_BASE}/logout`, {
    method: "POST",
    headers: {
      Accept: "application/json",
    },
    credentials: "include",
    signal,
  });

  if (!res.ok && res.status !== 204) {
    throw new Error(await parseErrorMessage(res, "Đăng xuất thất bại"));
  }
}

/**
 * Helper gọi API có bảo vệ JWT cookie: nếu nhận 401 sẽ tự gọi
 * POST /api/v1/auth/refresh-token 1 lần rồi thử lại request ban đầu.
 */
export async function fetchWithAuthRefresh(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const firstRes = await fetch(input, {
    ...init,
    credentials: "include",
  });

  if (firstRes.status !== 401) {
    return firstRes;
  }

  const urlStr = typeof input === "string" ? input : input.toString();
  if (
    urlStr.includes("/api/v1/auth/refresh-token") ||
    urlStr.includes("/api/v1/auth/logout")
  ) {
    return firstRes;
  }

  try {
    await refreshTokenApi();
  } catch {
    return firstRes;
  }

  return fetch(input, {
    ...init,
    credentials: "include",
  });
}

async function parseJsonOrMessage<T>(res: Response): Promise<T> {
  if (res.status === 204) return {} as T;
  const text = await res.text();
  if (!text) return {} as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return { message: text } as T;
  }
}

/**
 * POST /api/v1/mail/send-otp
 * Request body: { email }
 */
export async function sendOtpApi(
  payload: SendOtpRequestBody,
  signal?: AbortSignal
): Promise<ApiMessageResponse> {
  const res = await fetch(`${MAIL_API_BASE}/send-otp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    credentials: "include",
    body: JSON.stringify({ email: payload.email.trim() }),
    signal,
  });

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Gửi mã OTP thất bại"));
  }
  return parseJsonOrMessage<ApiMessageResponse>(res);
}

/**
 * POST /api/v1/mail/verify-otp
 * Request body: { email, otp }
 */
export async function verifyOtpApi(
  payload: VerifyOtpRequestBody,
  signal?: AbortSignal
): Promise<ApiMessageResponse> {
  const res = await fetch(`${MAIL_API_BASE}/verify-otp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    credentials: "include",
    body: JSON.stringify({
      email: payload.email.trim(),
      otp: payload.otp.trim(),
    }),
    signal,
  });

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Xác thực mã OTP thất bại"));
  }
  return parseJsonOrMessage<ApiMessageResponse>(res);
}

/**
 * PATCH /api/v1/auth/change-password
 * Request body: { currentPassword, newPassword }
 * Yêu cầu đã verify OTP email trước đó; sau khi đổi mật khẩu BE sẽ xóa cookie đăng nhập.
 */
export async function changePasswordApi(
  payload: ChangePasswordRequestBody,
  signal?: AbortSignal
): Promise<ApiMessageResponse> {
  const res = await fetchWithAuthRefresh(`${AUTH_API_BASE}/change-password`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      currentPassword: payload.currentPassword,
      newPassword: payload.newPassword,
    }),
    signal,
  });

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Đổi mật khẩu thất bại"));
  }
  return parseJsonOrMessage<ApiMessageResponse>(res);
}

/**
 * POST /api/v1/auth/forgot-password
 * Request body: { email }
 */
export async function forgotPasswordApi(
  payload: ForgotPasswordRequestBody,
  signal?: AbortSignal
): Promise<ApiMessageResponse> {
  const res = await fetch(`${AUTH_API_BASE}/forgot-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    credentials: "include",
    body: JSON.stringify({ email: payload.email.trim() }),
    signal,
  });

  if (!res.ok) {
    throw new Error(
      await parseErrorMessage(res, "Gửi yêu cầu quên mật khẩu thất bại")
    );
  }
  return parseJsonOrMessage<ApiMessageResponse>(res);
}

/**
 * POST /api/v1/auth/reset-password
 * Request body: { token, newPassword }
 */
export async function resetPasswordApi(
  payload: ResetPasswordRequestBody,
  signal?: AbortSignal
): Promise<ApiMessageResponse> {
  const res = await fetch(`${AUTH_API_BASE}/reset-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    credentials: "include",
    body: JSON.stringify({
      token: payload.token.trim(),
      newPassword: payload.newPassword,
    }),
    signal,
  });

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Đặt lại mật khẩu thất bại"));
  }
  return parseJsonOrMessage<ApiMessageResponse>(res);
}

/**
 * GET /api/v1/auth/profile-status
 * Trả về { isComplete, hasFullName, hasPhone, hasAddress }
 */
export async function getProfileStatusApi(
  signal?: AbortSignal
): Promise<ProfileStatusResponse> {
  const res = await fetchWithAuthRefresh(`${AUTH_API_BASE}/profile-status`, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal,
  });

  if (!res.ok) {
    throw new Error(
      await parseErrorMessage(res, "Không thể kiểm tra trạng thái hồ sơ")
    );
  }
  const data = await parseJsonOrMessage<Partial<ProfileStatusResponse>>(res);
  return {
    isComplete: Boolean(data.isComplete),
    hasFullName: Boolean(data.hasFullName),
    hasPhone: Boolean(data.hasPhone),
    hasAddress: Boolean(data.hasAddress),
  };
}

/**
 * PATCH /api/v1/users
 * Request body: { phone?, address? }
 * Yêu cầu đã verify OTP email trước đó.
 */
export async function updateUserProfileApi(
  payload: UpdateUserProfileRequestBody,
  signal?: AbortSignal
): Promise<UpdateUserProfileResponse> {
  const body: UpdateUserProfileRequestBody = {};
  if (payload.phone?.trim()) body.phone = payload.phone.trim();
  if (payload.address?.trim()) body.address = payload.address.trim();

  const res = await fetchWithAuthRefresh(USERS_API_BASE, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok) {
    throw new Error(
      await parseErrorMessage(res, "Cập nhật thông tin tài khoản thất bại")
    );
  }
  return parseJsonOrMessage<UpdateUserProfileResponse>(res);
}
