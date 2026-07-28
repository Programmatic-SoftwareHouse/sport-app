import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSessionStore } from "@/app/store";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageLoader } from "@/components/ui/page-loader";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import { env } from "@/lib/env";
import { clubsService } from "@/services/clubs.service";
import { profileService } from "@/services/profile.service";
import { PENDING_INVITE_CODE_KEY } from "@/pages/invite-page";

type VerifiedInvite = {
  inviteCode: string;
  clubId: string;
  clubName: string;
};

export const JoinClubPage = () => {
  usePageTitle("Join Club");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const setSelectedClubId = useSessionStore((state) => state.setSelectedClubId);
  const setSelectedSportId = useSessionStore((state) => state.setSelectedSportId);
  const [searchParams] = useSearchParams();

  // Seed the code from URL param (?code=) or localStorage (set by invite page)
  const seedCode = (() => {
    const fromUrl = searchParams.get("code")?.trim().toUpperCase() ?? "";
    if (fromUrl) return fromUrl;
    return (localStorage.getItem(PENDING_INVITE_CODE_KEY) ?? "").trim().toUpperCase();
  })();

  const [inviteCode, setInviteCode] = useState(seedCode);
  const [verifiedInvite, setVerifiedInvite] = useState<VerifiedInvite | null>(null);

  const profileQuery = useQuery({
    queryKey: ["profile", "me"],
    queryFn: profileService.getProfile,
  });

  // Auto-verify when a code was pre-seeded from URL / invite page
  useEffect(() => {
    if (!seedCode) return;
    // Clear the stored code so it doesn't persist after this page visit
    localStorage.removeItem(PENDING_INVITE_CODE_KEY);
    verifyInviteMutation.mutate(seedCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const verifyInviteMutation = useMutation({
    mutationFn: (code: string) => clubsService.verifyInviteCode(code),
    onSuccess: (response, code) => {
      setVerifiedInvite({
        inviteCode: code,
        clubId: response.data?.id ?? "",
        clubName: response.data?.name ?? "Club",
      });
      pushToast("Invite code verified.", "success");
    },
    onError: (error: Error) => {
      setVerifiedInvite(null);
      pushToast(error.message, "error");
    },
  });
  const joinInviteMutation = useMutation({
    mutationFn: async (payload: { userId: string; code: string }) =>
      clubsService.joinClubByInvite({ userId: payload.userId, inviteCode: payload.code }),
    onSuccess: async (response) => {
      pushToast(response.message ?? "Joined club successfully.", "success");
      const clubsResponse = await queryClient.fetchQuery({
        queryKey: ["clubs", "list"],
        queryFn: clubsService.getClubs,
      });
      if (!env.clubId) {
        const firstClub = clubsResponse.data?.[0];
        if (firstClub) {
          setSelectedClubId(firstClub.id);
          const firstSportId = firstClub.sports.find((sport) => sport.isActive)?.id ?? firstClub.sports[0]?.id ?? null;
          setSelectedSportId(firstSportId);
        }
      }
      navigate("/", { replace: true });
    },
    onError: (error: Error) => {
      pushToast(error.message, "error");
    },
  });

  const normalizedInviteCode = inviteCode.trim().toUpperCase();
  const isVerifiedCurrentCode = verifiedInvite?.inviteCode === normalizedInviteCode;

  if (profileQuery.isLoading) return <PageLoader label="Loading user profile..." />;

  return (
    <Card className="mx-auto max-w-xl">
      <div className="mb-4 flex items-center gap-2 text-[var(--color-tertiary)]">
        <ShieldCheck size={20} />
        <h2 className="text-lg font-semibold">Join club by invite code</h2>
      </div>
      <p className="mb-5 text-sm text-[#64708b]">
        If your account has no clubs yet, enter an invite code, verify it, then join.
      </p>

      <div className="space-y-3">
        <div>
          <label className="mb-1 block text-sm font-medium">Invite code</label>
          <Input
            value={inviteCode}
            onChange={(event) => setInviteCode(event.target.value)}
            placeholder="Enter invite code"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => verifyInviteMutation.mutate(normalizedInviteCode)}
            isLoading={verifyInviteMutation.isPending}
            disabled={!normalizedInviteCode}
          >
            Verify code
          </Button>
          <Button
            type="button"
            onClick={() => {
              const userId = profileQuery.data?.data.id;
              if (!userId || !normalizedInviteCode || !isVerifiedCurrentCode) return;
              joinInviteMutation.mutate({ userId, code: normalizedInviteCode });
            }}
            isLoading={joinInviteMutation.isPending}
            disabled={!profileQuery.data?.data.id || !normalizedInviteCode || !isVerifiedCurrentCode}
          >
            Join club
          </Button>
        </div>
      </div>

      {isVerifiedCurrentCode && verifiedInvite ? (
        <div className="mt-4 rounded-xl border border-[#cae7d3] bg-[#eefaf2] p-3 text-sm text-[#175d34]">
          <p className="flex items-center gap-2 font-medium">
            <CheckCircle2 size={16} />
            Verified invite code
          </p>
          <p className="mt-1">
            Club: <span className="font-semibold">{verifiedInvite.clubName}</span>
          </p>
        </div>
      ) : null}
    </Card>
  );
};
