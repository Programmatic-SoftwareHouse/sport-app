import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { MessageSquareDot, MessageSquarePlus, Shield } from "lucide-react";
import { useSessionStore } from "@/app/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageLoader } from "@/components/ui/page-loader";
import type { ComboOption } from "@/components/ui/searchable-select";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { useToast } from "@/components/ui/toast";
import { useChatsHub } from "@/hooks/use-chats-hub";
import { usePageTitle } from "@/hooks/use-page-title";
import { getApiErrorMessage } from "@/lib/api-error";
import { decodeJwtSub } from "@/lib/jwt";
import { cn } from "@/lib/cn";
import { chatsService } from "@/services/chats.service";
import { contactsService } from "@/services/contacts.service";
import type { ClubMemberListItem } from "@/types/models";

type NewChatMode = "direct" | "group";

const clubMemberLabel = (member: ClubMemberListItem) => {
  if (member.username?.trim()) return member.username.trim();
  return member.userId;
};

/** One row per `userId`; optionally hides the signed-in user (so you never pick yourself). */
const toMemberOptions = (items: ClubMemberListItem[], excludeUserId: string | null): ComboOption[] => {
  const seen = new Set<string>();
  const out: ComboOption[] = [];
  const self = excludeUserId?.trim().toLowerCase() ?? null;

  for (const member of items) {
    const uid = member.userId?.trim();
    if (!uid || seen.has(uid)) continue;
    if (self && uid.toLowerCase() === self) continue;
    seen.add(uid);
    const base = clubMemberLabel(member);
    out.push({
      value: uid,
      label: base,
    });
  }
  return out;
};

export const ChatsPage = () => {
  usePageTitle("Chats");
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const selectedClubId = useSessionStore((state) => state.selectedClubId);
  const tokenFromStore = useSessionStore((state) => state.token);
  const chatsHub = useChatsHub(Boolean(selectedClubId));
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const [newChatMode, setNewChatMode] = useState<NewChatMode>("direct");
  const [selectedContactUserId, setSelectedContactUserId] = useState("");
  const [groupName, setGroupName] = useState("");
  const [participantIds, setParticipantIds] = useState<string[]>([]);

  const currentUserId = useMemo(() => {
    const token = tokenFromStore ?? (typeof window !== "undefined" ? localStorage.getItem("sports_token") : null);
    return decodeJwtSub(token);
  }, [tokenFromStore]);

  const chatsQuery = useQuery({
    queryKey: ["chats", "channels", selectedClubId],
    queryFn: () => chatsService.getChannels(selectedClubId!),
    enabled: Boolean(selectedClubId),
  });

  const clubMembersQuery = useQuery({
    queryKey: ["members", "club", selectedClubId],
    queryFn: () => contactsService.getClubMembers(selectedClubId!),
    enabled: Boolean(selectedClubId && isNewChatOpen),
  });

  const memberOptions = useMemo(
    () => toMemberOptions(clubMembersQuery.data?.data ?? [], currentUserId),
    [clubMembersQuery.data?.data, currentUserId],
  );

  const createDirectChatMutation = useMutation({
    mutationFn: (contactUserId: string) => chatsService.createDirectChat(selectedClubId!, { contactUserId }),
    onSuccess: (response) => {
      pushToast(response.message ?? "Direct chat started", "success");
      closeNewChatModal();
      void queryClient.invalidateQueries({ queryKey: ["chats", "channels", selectedClubId] });
    },
    onError: (error: unknown) => {
      pushToast(getApiErrorMessage(error, "Could not start direct chat."), "error");
    },
  });

  const createGroupChatMutation = useMutation({
    mutationFn: (payload: { name: string; participantUserIds: string[] }) =>
      chatsService.createGroupChat(selectedClubId!, payload),
    onSuccess: (response) => {
      pushToast(response.message ?? "Group chat created", "success");
      closeNewChatModal();
      void queryClient.invalidateQueries({ queryKey: ["chats", "channels", selectedClubId] });
    },
    onError: (error: unknown) => {
      pushToast(getApiErrorMessage(error, "Could not create group chat."), "error");
    },
  });

  function closeNewChatModal() {
    setIsNewChatOpen(false);
    setNewChatMode("direct");
    setSelectedContactUserId("");
    setGroupName("");
    setParticipantIds([]);
  }

  const toggleParticipant = (id: string) => {
    setParticipantIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const submitGroupChat = () => {
    const name = groupName.trim();
    const self = currentUserId?.trim().toLowerCase() ?? null;
    const ids = [
      ...new Set(
        participantIds
          .map((x) => x.trim())
          .filter(Boolean)
          .filter((id) => !self || id.toLowerCase() !== self),
      ),
    ];
    if (!name) {
      pushToast("Enter a group name.", "error");
      return;
    }
    if (ids.length === 0) {
      pushToast("Select at least one member.", "error");
      return;
    }
    createGroupChatMutation.mutate({ name, participantUserIds: ids });
  };

  if (!selectedClubId) {
    return (
      <EmptyState
        title="No active club selected"
        description="Select a club workspace before loading chats."
      />
    );
  }

  if (chatsQuery.isLoading) return <PageLoader label="Loading channels..." />;
  if (chatsQuery.isError) {
    return <EmptyState title="Channels unavailable" description="Cannot load channels from the chats API right now." />;
  }

  const channels = chatsQuery.data?.data.items ?? [];

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-[var(--color-tertiary)] px-8 py-7 text-white">
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{ backgroundImage: "url(/patterns/pattern-1.svg)", backgroundSize: "cover" }}
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Chats</h1>
            <p className="mt-1 text-sm text-[#8aabcf]">
              Club workspace <span className="font-mono">#{selectedClubId.slice(0, 8)}</span>
            </p>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#9eb5d4]">
              <span className="font-semibold uppercase tracking-wide text-[#7a9cc4]">Realtime</span>
              {chatsHub.status === "idle" ? (
                <span>Not connected</span>
              ) : chatsHub.status === "connecting" ? (
                <span>Connecting…</span>
              ) : chatsHub.status === "reconnecting" ? (
                <span>Reconnecting…</span>
              ) : chatsHub.status === "connected" ? (
                <Badge variant="success" className="bg-emerald-500/20 text-emerald-100">
                  Connected
                </Badge>
              ) : chatsHub.status === "disconnected" ? (
                <span>Disconnected</span>
              ) : (
                <span className="text-[#ffb4b4]" title={chatsHub.lastError ?? undefined}>
                  Error{chatsHub.lastError ? `: ${chatsHub.lastError}` : ""}
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              className="gap-2 bg-[var(--color-secondary)] text-white hover:bg-[#be1727]"
              onClick={() => setIsNewChatOpen(true)}
            >
              <MessageSquarePlus size={14} />
              New chat
            </Button>
            <Link to="/clubs">
              <Button variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20">
                <Shield size={14} />
                Clubs
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {channels.length === 0 ? (
        <EmptyState
          title="No chats yet"
          description="Start a direct or group chat with club members, or wait for channels to appear from your club."
          actionLabel="New chat"
          onAction={() => setIsNewChatOpen(true)}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {channels.map((channel) => (
            <Card key={channel.id}>
              <div className="flex items-center justify-between">
                <h3 className="inline-flex items-center gap-2 text-base font-semibold text-[var(--color-tertiary)]">
                  <MessageSquareDot size={18} />
                  {channel.name}
                </h3>
                <Badge variant={channel.unreadCount > 0 ? "danger" : "default"}>{channel.unreadCount} unread</Badge>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={isNewChatOpen}
        onClose={closeNewChatModal}
        title="New chat"
        description="Start a direct message or a group chat with other club members."
      >
        <div className="mb-4 flex gap-1 rounded-xl bg-[#eef2fb] p-1">
          <button
            type="button"
            className={cn(
              "flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition",
              newChatMode === "direct" ? "bg-white text-[var(--color-tertiary)] shadow-sm" : "text-[#5e6a86]",
            )}
            onClick={() => setNewChatMode("direct")}
          >
            Direct
          </button>
          <button
            type="button"
            className={cn(
              "flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition",
              newChatMode === "group" ? "bg-white text-[var(--color-tertiary)] shadow-sm" : "text-[#5e6a86]",
            )}
            onClick={() => setNewChatMode("group")}
          >
            Group
          </button>
        </div>

        {clubMembersQuery.isLoading ? (
          <PageLoader label="Loading members..." />
        ) : clubMembersQuery.isError ? (
          <p className="text-sm text-[#5e6a86]">Could not load club members. Check permissions and try again.</p>
        ) : memberOptions.length === 0 ? (
          <p className="text-sm text-[#5e6a86]">No other members were found for this club.</p>
        ) : newChatMode === "direct" ? (
          <div className="space-y-4">
            <SearchableSelect
              options={memberOptions}
              value={selectedContactUserId}
              onChange={setSelectedContactUserId}
              placeholder="Search members..."
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={closeNewChatModal}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={!selectedContactUserId || createDirectChatMutation.isPending}
                isLoading={createDirectChatMutation.isPending}
                onClick={() => {
                  if (selectedContactUserId) createDirectChatMutation.mutate(selectedContactUserId);
                }}
              >
                Start chat
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#0a0a0a]">Group name</label>
              <Input
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="e.g. Coaches planning"
              />
            </div>
            <div>
              <p className="mb-2 text-sm font-medium text-[#0a0a0a]">Members</p>
              <div className="max-h-52 space-y-2 overflow-y-auto rounded-xl border border-[#d3daea] bg-[#fafbff] p-3">
                {memberOptions.map((opt) => (
                  <div key={opt.value} className="flex items-start">
                    <Checkbox
                      checked={participantIds.includes(opt.value)}
                      onChange={() => toggleParticipant(opt.value)}
                      label={opt.label}
                    />
                  </div>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={closeNewChatModal}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={createGroupChatMutation.isPending}
                isLoading={createGroupChatMutation.isPending}
                onClick={submitGroupChat}
              >
                Create group
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
