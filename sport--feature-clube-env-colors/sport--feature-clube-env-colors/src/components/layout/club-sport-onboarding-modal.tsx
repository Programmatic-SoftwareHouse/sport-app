import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import { useSessionStore } from "@/app/store";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { env } from "@/lib/env";
import { clubsService } from "@/services/clubs.service";
import { sportsService } from "@/services/sports.service";

type Step = "club" | "sport";

export const ClubSportOnboardingModal = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const selectedClubId = useSessionStore((state) => state.selectedClubId);
  const selectedSportId = useSessionStore((state) => state.selectedSportId);
  const setSelectedClubId = useSessionStore((state) => state.setSelectedClubId);
  const setSelectedSportId = useSessionStore((state) => state.setSelectedSportId);
  const [step, setStep] = useState<Step>("club");
  const [draftClubId, setDraftClubId] = useState<string>("");
  const [draftSportId, setDraftSportId] = useState<string>("");

  const clubsQuery = useQuery({
    queryKey: ["clubs", "list"],
    queryFn: clubsService.getClubs,
    retry: (failureCount, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        return false;
      }
      return failureCount < 2;
    },
  });
  const draftClubSportsQuery = useQuery({
    queryKey: ["sports", "club", draftClubId],
    queryFn: () => sportsService.getSportsByClub(draftClubId),
    enabled: Boolean(draftClubId),
  });
  const selectedClubSportsQuery = useQuery({
    queryKey: ["sports", "club", selectedClubId],
    queryFn: () => sportsService.getSportsByClub(selectedClubId!),
    enabled: Boolean(selectedClubId),
  });

  const clubs = clubsQuery.data?.data ?? [];
  const clubsAccessForbidden =
    axios.isAxiosError(clubsQuery.error) && clubsQuery.error.response?.status === 403;
  const noClubsAvailable =
    clubsAccessForbidden || (!clubsQuery.isLoading && !clubsQuery.isError && clubs.length === 0);
  const isJoinClubRoute = location.pathname === "/clubs/join";
  const isOpen = !selectedClubId || !selectedSportId;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setStep(selectedClubId ? "sport" : "club");
    setDraftClubId(selectedClubId ?? "");
    setDraftSportId(selectedSportId ?? "");
  }, [isOpen, selectedClubId, selectedSportId]);

  useEffect(() => {
    if (!isOpen || clubs.length === 0 || draftClubId) {
      return;
    }
    setDraftClubId(clubs[0].id);
  }, [clubs, draftClubId, isOpen]);

  useEffect(() => {
    if (clubs.length === 0) {
      return;
    }

    if (selectedClubId && !clubs.some((club) => club.id === selectedClubId)) {
      if (env.clubId) {
        return;
      }
      setSelectedClubId(null);
      setSelectedSportId(null);
      return;
    }

    if (selectedClubId && selectedSportId) {
      const selectedClubEntry = clubs.find((club) => club.id === selectedClubId);
      const endpointSports = selectedClubSportsQuery.data?.data ?? [];
      const fallbackSports = selectedClubEntry?.sports ?? [];
      const sportPool =
        endpointSports.length > 0
          ? endpointSports.map((sport) => ({ id: sport.id }))
          : fallbackSports.map((sport) => ({ id: sport.id }));
      const sportExists = sportPool.some((sport) => sport.id === selectedSportId);
      if (!sportExists) {
        setSelectedSportId(null);
      }
    }
  }, [clubs, selectedClubId, selectedSportId, selectedClubSportsQuery.data?.data, setSelectedClubId, setSelectedSportId]);

  const selectedClub = useMemo(() => clubs.find((club) => club.id === draftClubId), [clubs, draftClubId]);
  const sportsOptions = useMemo(() => {
    const endpointSports = draftClubSportsQuery.data?.data ?? [];
    if (endpointSports.length > 0) {
      return endpointSports
        .filter((sport) => sport.isActive)
        .map((sport) => ({ value: sport.id, label: sport.name }));
    }

    return (selectedClub?.sports ?? [])
      .filter((sport) => sport.isActive)
      .map((sport) => ({ value: sport.id, label: sport.name }));
  }, [draftClubSportsQuery.data?.data, selectedClub]);

  useEffect(() => {
    if (!selectedClub || sportsOptions.length === 0) {
      setDraftSportId("");
      return;
    }

    if (!sportsOptions.some((sport) => sport.value === draftSportId)) {
      setDraftSportId(sportsOptions[0].value);
    }
  }, [draftSportId, selectedClub, sportsOptions]);

  if (env.clubId || !isOpen || isJoinClubRoute) {
    return null;
  }

  return (
    <Modal
      isOpen
      onClose={() => {}}
      title={step === "club" ? "Select your club" : "Select your sport"}
      description={
        step === "club"
          ? "Your workspace depends on club and sport context."
          : "Choose the sport you want to work with right now."
      }
    >
      {clubsQuery.isLoading ? (
        <p className="text-sm text-[#5e6a86]">Loading clubs...</p>
      ) : null}
      {!clubsQuery.isLoading && step === "sport" && draftClubSportsQuery.isLoading ? (
        <p className="text-sm text-[#5e6a86]">Loading sports...</p>
      ) : null}

      {!clubsQuery.isLoading && noClubsAvailable ? (
        <div className="space-y-3">
          <p className="text-sm text-[#5e6a86]">
            Welcome! You are almost ready. Join your first club with an invite code to continue.
          </p>
          <Button onClick={() => navigate("/clubs/join", { replace: true })}>
            Go to join club
          </Button>
        </div>
      ) : null}

      {!clubsQuery.isLoading && clubs.length > 0 ? (
        <div className="space-y-4">
          {step === "club" ? (
            <>
              <Select
                options={clubs.map((club) => ({ value: club.id, label: club.name }))}
                value={draftClubId}
                onChange={(clubId) => {
                  setDraftClubId(clubId);
                  setDraftSportId("");
                }}
                placeholder="Select club"
              />
              <Button className="w-full" disabled={!draftClubId} onClick={() => setStep("sport")}>
                Continue
              </Button>
            </>
          ) : (
            <>
              <Select
                options={sportsOptions}
                value={draftSportId}
                onChange={setDraftSportId}
                placeholder={sportsOptions.length ? "Select sport" : "No sports in selected club"}
              />
              <div className="flex gap-2">
                <Button variant="outline" className="w-full" onClick={() => setStep("club")}>
                  Back
                </Button>
                <Button
                  className="w-full"
                  disabled={!draftClubId || !draftSportId}
                  onClick={() => {
                    setSelectedClubId(draftClubId);
                    setSelectedSportId(draftSportId);
                  }}
                >
                  Save selection
                </Button>
              </div>
            </>
          )}
        </div>
      ) : null}
    </Modal>
  );
};
