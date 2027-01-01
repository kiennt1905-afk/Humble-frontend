"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import {
  consumeGoogleReturnTo,
  getAuthSessionApi,
  getProfileStatusApi,
  googleCallbackApi,
  startGoogleLogin,
  translateAuthErrorMessage,
} from "@/lib/api/authApi";

function GoogleCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hydrated, loginFromApi, staffLoginFromApi } = useStore();

  const state = searchParams.get("state") ?? "";
  const code = searchParams.get("code") ?? undefined;
  const errorParam = searchParams.get("error") ?? undefined;
  const messageParam = searchParams.get("message") ?? undefined;

  const [errorMsg, setErrorMsg] = useState<string | null>(() => {
    if (messageParam) return translateAuthErrorMessage(messageParam);
    if (errorParam && !state) return translateAuthErrorMessage(errorParam);
    return null;
  });
  const calledRef = useRef(false);

  useEffect(() => {
    if (!hydrated || calledRef.current) return;
    if (errorMsg) return;
    calledRef.current = true;

    const controller = new AbortController();

    const finishBySessionRole = async (deviceId?: string) => {
      const session = await getAuthSessionApi(controller.signal);
      const role = session.role ?? "CUSTOMER";

      if (role === "ADMIN") {
        staffLoginFromApi({
          email: "admin-google@humble.vn",
          fullName: session.fullName ?? undefined,
          userId: session.userId ?? undefined,
          role: "ADMIN",
        });
        router.replace("/admin");
        return;
      }
      if (role === "STORAGE_MANAGER") {
        staffLoginFromApi({
          email: "sm-google@humble.vn",
          fullName: session.fullName ?? undefined,
          userId: session.userId ?? undefined,
          role: "SM",
        });
        router.replace("/storage");
        return;
      }
      if (role === "STAFF") {
        staffLoginFromApi({
          email: "staff-google@humble.vn",
          fullName: session.fullName ?? undefined,
          userId: session.userId ?? undefined,
          role: "STAFF",
        });
        router.replace("/staff");
        return;
      }

      loginFromApi({
        email: session.email ?? "",
        fullName: session.fullName ?? undefined,
        userId: session.userId ?? undefined,
        deviceId: deviceId ?? session.deviceId ?? undefined,
        authProvider: "google",
      });

      const returnTo = consumeGoogleReturnTo();
      try {
        const status = await getProfileStatusApi(controller.signal);
        if (!status.hasPhone || !status.hasAddress) {
          router.replace(
            `/account/update-profile?next=${encodeURIComponent(returnTo)}`
          );
          return;
        }
      } catch {
        // Nếu không kiểm tra được profile-status, vẫn cho phép cập nhật nếu là tài khoản Google mới
      }
      router.replace(returnTo);
    };

    if (!state && !code && !errorParam) {
      // Backend đã xác thực Google OAuth, set HttpOnly cookies và redirect về GOOGLE_REDIRECT_FE_URI
      void finishBySessionRole();
      return () => controller.abort();
    }

    if (!state) {
      window.requestAnimationFrame(() => {
        setErrorMsg("Thiếu tham số state từ Google OAuth.");
      });
      return () => controller.abort();
    }

    googleCallbackApi(
      { state, code, error: errorParam },
      controller.signal
    )
      .then((res) => finishBySessionRole(res.deviceId))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Đăng nhập bằng Google thất bại."
        );
      });

    return () => controller.abort();
  }, [
    code,
    errorMsg,
    errorParam,
    hydrated,
    loginFromApi,
    router,
    staffLoginFromApi,
    state,
  ]);

  if (errorMsg) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center space-y-5">
        <h1 className="font-display text-xl font-medium tracking-[0.06em] uppercase text-[#141413]">
          ĐĂNG NHẬP GOOGLE KHÔNG THÀNH CÔNG
        </h1>
        <div className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {errorMsg}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => startGoogleLogin()}
            className="font-display bg-[#141413] px-5 py-3 text-xs font-medium tracking-[0.14em] text-white uppercase hover:bg-neutral-800 cursor-pointer"
          >
            CHỌN TÀI KHOẢN GOOGLE KHÁC
          </button>
          <Link
            href="/login"
            className="font-display border border-[#141413] px-5 py-3 text-xs font-medium tracking-[0.14em] text-[#141413] uppercase hover:bg-[#FAF9F7]"
          >
            QUAY LẠI ĐĂNG NHẬP
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center space-y-3">
      <p className="font-display text-sm font-medium tracking-[0.14em] uppercase text-[#141413]">
        ĐANG XÁC THỰC ĐĂNG NHẬP GOOGLE...
      </p>
      <p className="text-xs text-neutral-500">
        Vui lòng chờ trong giây lát, hệ thống đang chuyển hướng.
      </p>
    </div>
  );
}

export default function GoogleCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-xs tracking-[0.2em] text-neutral-400 uppercase">
          ĐANG XỬ LÝ ĐĂNG NHẬP GOOGLE...
        </div>
      }
    >
      <GoogleCallbackContent />
    </Suspense>
  );
}
