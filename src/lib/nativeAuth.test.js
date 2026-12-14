import { describe, it, expect, vi } from "vitest";
import { completeNativeSignIn, NATIVE_AUTH_REDIRECT } from "./nativeAuth.js";

function fakeAuth(result = { data: {}, error: null }) {
  return { exchangeCodeForSession: vi.fn().mockResolvedValue(result), setSession: vi.fn() };
}

describe("completeNativeSignIn", () => {
  it("exchanges a PKCE code for a session", async () => {
    const auth = fakeAuth();
    const result = await completeNativeSignIn(`${NATIVE_AUTH_REDIRECT}?code=abc123`, auth);
    expect(auth.exchangeCodeForSession).toHaveBeenCalledWith("abc123");
    expect(result).toEqual({ status: "signed-in" });
  });

  it("reports a failed exchange instead of claiming success", async () => {
    const auth = fakeAuth({ data: {}, error: { message: "invalid flow state" } });
    const result = await completeNativeSignIn(`${NATIVE_AUTH_REDIRECT}?code=abc123`, auth);
    expect(result).toEqual({ status: "error", message: "invalid flow state" });
  });

  it("reports an exchange that throws", async () => {
    const auth = { exchangeCodeForSession: vi.fn().mockRejectedValue(new Error("offline")) };
    const result = await completeNativeSignIn(`${NATIVE_AUTH_REDIRECT}?code=abc123`, auth);
    expect(result).toEqual({ status: "error", message: "offline" });
  });

  it("refuses tokens placed directly in the link", async () => {
    const auth = fakeAuth();
    const result = await completeNativeSignIn(
      `${NATIVE_AUTH_REDIRECT}#access_token=evil&refresh_token=evil&token_type=bearer`,
      auth,
    );
    expect(result.status).toBe("rejected");
    expect(auth.setSession).not.toHaveBeenCalled();
    expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it("passes on Supabase's error for an expired link", async () => {
    const auth = fakeAuth();
    const result = await completeNativeSignIn(
      `${NATIVE_AUTH_REDIRECT}?error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired`,
      auth,
    );
    expect(result).toEqual({ status: "error", message: "Email link is invalid or has expired" });
    expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it("reads an error from the fragment too", async () => {
    const result = await completeNativeSignIn(
      `${NATIVE_AUTH_REDIRECT}#error=access_denied&error_description=expired`,
      fakeAuth(),
    );
    expect(result).toEqual({ status: "error", message: "expired" });
  });

  it("ignores deep links that aren't the sign-in callback", async () => {
    const auth = fakeAuth();
    expect(await completeNativeSignIn("tideline://somewhere-else?code=abc", auth)).toEqual({ status: "ignored" });
    expect(await completeNativeSignIn("https://evil.example/auth-callback?code=abc", auth)).toEqual({ status: "ignored" });
    expect(await completeNativeSignIn("not a url", auth)).toEqual({ status: "ignored" });
    expect(await completeNativeSignIn(NATIVE_AUTH_REDIRECT, auth)).toEqual({ status: "ignored" });
    expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
  });
});
