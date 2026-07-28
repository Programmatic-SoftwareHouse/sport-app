import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { LogIn, UserPlus, QrCode } from "lucide-react";
import { useSessionStore } from "@/app/store";
import { usePageTitle } from "@/hooks/use-page-title";

export const PENDING_INVITE_CODE_KEY = "pendingInviteCode";

export const InvitePage = () => {
  usePageTitle("Club Invitation");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const code = searchParams.get("code")?.trim().toUpperCase() ?? "";
  const token = useSessionStore((state) => state.token);

  useEffect(() => {
    if (!code) return;
    // Always persist the code so it survives login / register flows
    localStorage.setItem(PENDING_INVITE_CODE_KEY, code);

    if (token) {
      // User is already authenticated → go straight to join page
      navigate(`/clubs/join?code=${encodeURIComponent(code)}`, { replace: true });
    }
  }, [code, token, navigate]);

  if (!code) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f6fb] p-4">
        <div className="w-full max-w-sm rounded-2xl border border-[#dde3f0] bg-white p-8 text-center shadow-lg">
          <p className="text-base font-semibold text-tertiary">Invalid invitation link</p>
          <p className="mt-2 text-sm text-[#64708b]">The invite link is missing a code. Please ask the club admin for a new link.</p>
        </div>
      </div>
    );
  }

  const inviteLink = `${window.location.origin}/invite?code=${encodeURIComponent(code)}`;

  return (
    <div className="flex min-h-screen items-center justify-center bg-linear-to-br from-[#eef3ff] via-[#f7faff] to-[#f5f0ff] p-4">
      <div className="w-full max-w-md space-y-5">

        {/* Card */}
        <div className="overflow-hidden rounded-3xl border border-[#dde3f0] bg-white shadow-xl">

          {/* Top gradient bar */}
          <div className="h-2 bg-linear-to-r from-[#3d5bdb] via-[#6d28d9] to-[#059669]" />

          <div className="p-8">
            {/* Header */}
            <div className="mb-6 flex flex-col items-center gap-3 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-tertiary text-white shadow-md">
                <QrCode size={26} />
              </div>
              <div>
                <h1 className="text-xl font-bold text-tertiary">You're invited!</h1>
                <p className="mt-1 text-sm text-[#64708b]">Scan the QR code or log in to join the club.</p>
              </div>
            </div>

            {/* QR code */}
            <div className="flex justify-center">
              <div className="rounded-2xl border-4 border-[#eef3ff] bg-white p-4 shadow-md">
                <QRCodeSVG
                  value={inviteLink}
                  size={160}
                  bgColor="#ffffff"
                  fgColor="#1e2d5a"
                  level="M"
                  includeMargin={false}
                />
              </div>
            </div>

            {/* Code badge */}
            <div className="mt-6 flex flex-col items-center gap-1.5">
              <p className="text-xs font-medium uppercase tracking-widest text-[#8b98b6]">invite code</p>
              <code className="rounded-xl border-2 border-[#c7d4f5] bg-[#f0f4ff] px-7 py-3 text-2xl font-black tracking-[0.3em] text-tertiary shadow-sm">
                {code}
              </code>
            </div>

            {/* Divider */}
            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#eef1f8]" />
              <p className="text-xs font-medium text-[#a0aec0]">Sign in to continue</p>
              <div className="h-px flex-1 bg-[#eef1f8]" />
            </div>

            {/* Auth buttons */}
            <div className="space-y-3">
              <button
                onClick={() => navigate("/login")}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-tertiary px-4 py-3 text-sm font-semibold text-white shadow-md transition-all hover:opacity-90 active:scale-[0.98]"
              >
                <LogIn size={16} />
                Log in to join
              </button>
              <button
                onClick={() => navigate("/register")}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#dde3f0] bg-white px-4 py-3 text-sm font-semibold text-tertiary transition-all hover:bg-[#f4f6fb] active:scale-[0.98]"
              >
                <UserPlus size={16} />
                Create an account
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-[#a0aec0]">
          The invite code will be pre-filled automatically after you log in.
        </p>
      </div>
    </div>
  );
};
