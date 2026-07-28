import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  ArrowLeft,
  Eye,
  Flag,
  MessageCircle,
  MoreHorizontal,
  Paperclip,
  Pin,
  Send,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useSessionStore } from "@/app/store";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { PageLoader } from "@/components/ui/page-loader";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import { cn } from "@/lib/cn";
import { isSuperAdminFromRoles } from "@/features/authorization/superadmin";
import { profileService } from "@/services/profile.service";
import { postsService } from "@/services/posts.service";
import type { ClubPostComment } from "@/types/models";

// ─── helpers ────────────────────────────────────────────────────────────────

const formatDateTime = (value: string | null) => {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatFileSize = (bytes: number) => {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
};

const getCommentString = (comment: ClubPostComment, key: "content" | "authorDisplayName" | "createdAtUtc") => {
  const value = comment[key];
  return typeof value === "string" && value.trim().length > 0 ? value : null;
};

const getCommentAuthorUserId = (comment: ClubPostComment) => {
  for (const key of ["authorUserId", "createdByUserId", "userId", "ownerUserId"] as const) {
    const value = comment[key];
    if (typeof value === "string" && value.trim()) return value;
  }
  for (const objectKey of ["author", "createdBy", "user"] as const) {
    const parent = comment[objectKey];
    if (typeof parent === "object" && parent !== null) {
      const candidate = (parent as Record<string, unknown>).id;
      if (typeof candidate === "string" && candidate.trim()) return candidate;
    }
  }
  return null;
};

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");
  return name.slice(0, 2).toUpperCase() || "?";
};

// ─── page ────────────────────────────────────────────────────────────────────

export const PostViewPage = () => {
  usePageTitle("Post Details");
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const selectedClubId = useSessionStore((state) => state.selectedClubId);
  const { postId } = useParams<{ postId: string }>();

  const [commentInput, setCommentInput] = useState("");
  const [reportPostOpen, setReportPostOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [commentToDeleteId, setCommentToDeleteId] = useState<string | null>(null);
  const [commentToReportId, setCommentToReportId] = useState<string | null>(null);
  const [commentReportReason, setCommentReportReason] = useState("");

  const postQuery = useQuery({
    queryKey: ["posts", "club", selectedClubId, "details", postId],
    queryFn: () => postsService.getClubPostById({ clubId: selectedClubId!, postId: postId!, includeComments: true }),
    enabled: Boolean(selectedClubId && postId),
  });
  const profileQuery = useQuery({
    queryKey: ["profile", "me"],
    queryFn: profileService.getProfile,
  });

  const publishPostMutation = useMutation({
    mutationFn: () => postsService.publishClubPost({ clubId: selectedClubId!, postId: postId! }),
    onSuccess: (response) => {
      pushToast(response.message ?? "Post published successfully", "success");
      void queryClient.invalidateQueries({ queryKey: ["posts", "club", selectedClubId, "details", postId] });
      void queryClient.invalidateQueries({ queryKey: ["posts", "club", selectedClubId] });
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const createCommentMutation = useMutation({
    mutationFn: (content: string) =>
      postsService.createPostComment({ clubId: selectedClubId!, postId: postId!, payload: { content } }),
    onSuccess: (response) => {
      pushToast(response.message ?? "Comment added", "success");
      setCommentInput("");
      void queryClient.invalidateQueries({ queryKey: ["posts", "club", selectedClubId, "details", postId] });
      void queryClient.invalidateQueries({ queryKey: ["posts", "club", selectedClubId] });
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: string) =>
      postsService.deletePostComment({ clubId: selectedClubId!, postId: postId!, commentId }),
    onSuccess: (response) => {
      pushToast(response.message ?? "Comment deleted", "success");
      setCommentToDeleteId(null);
      void queryClient.invalidateQueries({ queryKey: ["posts", "club", selectedClubId, "details", postId] });
      void queryClient.invalidateQueries({ queryKey: ["posts", "club", selectedClubId] });
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const reportPostMutation = useMutation({
    mutationFn: (reason: string) =>
      postsService.reportClubPost({ clubId: selectedClubId!, postId: postId!, payload: { reason } }),
    onSuccess: (response) => {
      pushToast(response.message ?? "Post reported", "success");
      setReportReason("");
      setReportPostOpen(false);
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const reportCommentMutation = useMutation({
    mutationFn: ({ commentId, reason }: { commentId: string; reason: string }) =>
      postsService.reportPostComment({ clubId: selectedClubId!, postId: postId!, commentId, payload: { reason } }),
    onSuccess: (response) => {
      pushToast(response.message ?? "Comment reported", "success");
      setCommentToReportId(null);
      setCommentReportReason("");
    },
    onError: (error: Error) => pushToast(error.message, "error"),
  });

  const handleAddComment = () => {
    const content = commentInput.trim();
    if (!content) { pushToast("Comment content is required.", "error"); return; }
    createCommentMutation.mutate(content);
  };

  const handleReportPost = () => {
    const reason = reportReason.trim();
    if (!reason) { pushToast("Please describe the reason.", "error"); return; }
    reportPostMutation.mutate(reason);
  };

  const handleReportComment = () => {
    if (!commentToReportId) return;
    const reason = commentReportReason.trim();
    if (!reason) { pushToast("Please describe the reason.", "error"); return; }
    reportCommentMutation.mutate({ commentId: commentToReportId, reason });
  };

  // ─── guards ─────────────────────────────────────────────────────────────

  if (!selectedClubId)
    return <EmptyState title="Select a club" description="Choose a club from the sidebar switcher to view post details." />;
  if (!postId)
    return <EmptyState title="Invalid post" description="Post ID is missing from the URL." />;
  if (postQuery.isLoading) return <PageLoader label="Loading post…" />;
  if (postQuery.isError || !postQuery.data?.data)
    return <EmptyState title="Failed to load post" description="Please refresh and try again." />;

  const post = postQuery.data.data;
  const currentUserId = profileQuery.data?.data.id ?? null;
  const currentRoles = profileQuery.data?.data.roles ?? [];
  const isSuperAdmin = isSuperAdminFromRoles(currentRoles);
  const isPublished = post.status === "Published";

  return (
    <div className="space-y-5">
      {/* ── Hero card ─────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl bg-[var(--color-tertiary)] px-8 py-8 text-white">
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{ backgroundImage: "url(/patterns/pattern-1.svg)", backgroundSize: "cover" }}
        />
        <div className="relative">
          {/* Top row */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            {/* Badges */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold">{post.scope}</span>
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs font-semibold",
                  isPublished ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-400/20 text-amber-300",
                )}
              >
                {post.status}
              </span>
              {post.isSticky && (
                <span className="inline-flex items-center gap-1 rounded-full bg-yellow-400/20 px-2.5 py-1 text-xs font-semibold text-yellow-300">
                  <Pin size={11} /> Sticky
                </span>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <Button
                onClick={() => publishPostMutation.mutate()}
                isLoading={publishPostMutation.isPending}
                disabled={isPublished}
                className="bg-white text-[var(--color-tertiary)] hover:bg-white/90 disabled:opacity-50"
              >
                {isPublished ? "Published" : "Publish"}
              </Button>
              <Link to="/posts">
                <Button className="gap-1.5 bg-white/10 text-white hover:bg-white/20">
                  <ArrowLeft size={14} /> Back
                </Button>
              </Link>
              {/* ⋯ menu */}
              <Menu as="div" className="relative">
                <MenuButton className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20 focus:outline-none">
                  <MoreHorizontal size={16} />
                </MenuButton>
                <MenuItems
                  anchor="bottom end"
                  className="z-40 mt-2 w-44 overflow-hidden rounded-xl border border-[#e2e9f5] bg-white shadow-xl focus:outline-none"
                >
                  <div className="p-1">
                    <MenuItem>
                      {({ focus }) => (
                        <button
                          onClick={() => { setReportReason(""); setReportPostOpen(true); }}
                          className={cn(
                            "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-[var(--color-secondary)]",
                            focus && "bg-[#fff1f3]",
                          )}
                        >
                          <Flag size={14} />
                          Report post
                        </button>
                      )}
                    </MenuItem>
                  </div>
                </MenuItems>
              </Menu>
            </div>
          </div>

          {/* Title + content */}
          <h2 className="mt-5 text-2xl font-bold leading-snug">{post.title}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/65">{post.content}</p>

          {/* Author + date */}
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-white/45">
            <span className="font-medium text-white/70">{post.authorDisplayName}</span>
            <span>·</span>
            <span>{post.ownerDisplayName} ({post.ownerType})</span>
            <span>·</span>
            <span>{formatDateTime(post.createdAtUtc)}</span>
          </div>

          {/* Stats */}
          <div className="mt-5 flex flex-wrap gap-2">
            {[
              { icon: <Eye size={13} />, label: `${post.viewCount} views` },
              { icon: <ThumbsUp size={13} />, label: `${post.reactionCount} reactions` },
              { icon: <MessageCircle size={13} />, label: `${post.commentCount} comments` },
              { icon: <Paperclip size={13} />, label: `${post.attachments.length} attachments` },
            ].map((s) => (
              <span
                key={s.label}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs text-white/70"
              >
                {s.icon} {s.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Metadata ──────────────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-2xl border border-[#e2e9f5] bg-white shadow-sm">
        <div className="border-b border-[#edf1fb] bg-[#f7f9ff] px-6 py-3">
          <p className="text-xs font-bold uppercase tracking-widest text-[#9aaac4]">Post metadata</p>
        </div>
        <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
          {[
            { label: "Author", value: post.authorDisplayName },
            { label: "Owner", value: `${post.ownerDisplayName} (${post.ownerType})` },
            { label: "Created", value: formatDateTime(post.createdAtUtc) },
            { label: "Updated", value: formatDateTime(post.updatedAtUtc) },
            { label: "Published", value: formatDateTime(post.publishedAtUtc) },
            { label: "Comments", value: post.commentsEnabled ? "Enabled" : "Disabled" },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="mb-0.5 text-[10px] font-bold uppercase tracking-widest text-[#9aaac4]">{label}</p>
              <p className="text-sm font-medium text-[#2d3a58]">{value}</p>
            </div>
          ))}
        </div>

        {/* Roles + Groups */}
        {(post.visibilityRoles.length > 0 || post.targetGroupIds.length > 0) && (
          <div className="grid grid-cols-1 gap-4 border-t border-[#edf1fb] px-6 py-5 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-[#9aaac4]">Visibility roles</p>
              {post.visibilityRoles.length === 0 ? (
                <p className="text-sm text-[#9aaac4]">None</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {post.visibilityRoles.map((r) => (
                    <span key={r} className="rounded-full bg-[#eef2fb] px-2.5 py-0.5 text-xs font-medium text-[#4a5f8f]">{r}</span>
                  ))}
                </div>
              )}
            </div>
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-[#9aaac4]">Target groups</p>
              {post.targetGroupIds.length === 0 ? (
                <p className="text-sm text-[#9aaac4]">None</p>
              ) : (
                <div className="space-y-1">
                  {post.targetGroupIds.map((id) => (
                    <p key={id} className="font-mono text-xs text-[#6878a0]">{id}</p>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Attachments ───────────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-2xl border border-[#e2e9f5] bg-white shadow-sm">
        <div className="border-b border-[#edf1fb] bg-[#f7f9ff] px-6 py-3">
          <p className="text-xs font-bold uppercase tracking-widest text-[#9aaac4]">
            Attachments · {post.attachments.length}
          </p>
        </div>
        <div className="p-4">
          {post.attachments.length === 0 ? (
            <p className="py-4 text-center text-sm text-[#9aaac4]">No attachments on this post.</p>
          ) : (
            <div className="space-y-2">
              {post.attachments.map((att) => (
                <a
                  key={att.id}
                  href={att.storageUri}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e6ebf6] bg-[#fafcff] px-4 py-2.5 text-sm text-[#4e5f86] transition-colors hover:bg-[#f0f5ff]"
                >
                  <div className="flex items-center gap-2">
                    <Paperclip size={13} className="text-[#9aaac4]" />
                    <span className="font-medium">{att.fileName}</span>
                  </div>
                  <span className="text-xs text-[#9aaac4]">{att.contentType} · {formatFileSize(att.fileSizeBytes)}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Comments ──────────────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-2xl border border-[#e2e9f5] bg-white shadow-sm">
        <div className="border-b border-[#edf1fb] bg-[#f7f9ff] px-6 py-3">
          <p className="text-xs font-bold uppercase tracking-widest text-[#9aaac4]">
            Comments · {post.commentCount}
          </p>
        </div>

        {!post.commentsEnabled ? (
          <p className="px-6 py-6 text-sm text-[#9aaac4]">Comments are disabled for this post.</p>
        ) : (
          <div className="divide-y divide-[#f0f4fb]">
            {/* Add comment */}
            <div className="p-5">
              <Textarea
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Write a comment…"
                rows={3}
              />
              <div className="mt-2 flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddComment}
                  isLoading={createCommentMutation.isPending}
                  className="gap-1.5"
                >
                  <Send size={13} /> Post comment
                </Button>
              </div>
            </div>

            {/* Comment list */}
            {post.comments.length === 0 ? (
              <p className="px-6 py-6 text-center text-sm text-[#9aaac4]">No comments yet. Be the first!</p>
            ) : (
              post.comments.map((comment, index) => {
                const commentId = typeof comment.id === "string" ? comment.id : `comment-${index}`;
                const commentIdValue = typeof comment.id === "string" ? comment.id : null;
                const content = getCommentString(comment, "content") ?? "No content";
                const author = getCommentString(comment, "authorDisplayName") ?? "Unknown";
                const createdAt = getCommentString(comment, "createdAtUtc");
                const commentAuthorUserId = getCommentAuthorUserId(comment);
                const canDelete = isSuperAdmin || (Boolean(currentUserId) && commentAuthorUserId === currentUserId);

                return (
                  <article key={commentId} className="flex gap-3 px-5 py-4">
                    {/* Avatar */}
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-[10px] font-bold text-[var(--color-primary)]">
                      {getInitials(author)}
                    </div>

                    {/* Body */}
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-sm font-semibold text-[var(--color-tertiary)]">{author}</span>
                          {createdAt && (
                            <span className="ml-2 text-xs text-[#9aaac4]">{formatDateTime(createdAt)}</span>
                          )}
                        </div>

                        {commentIdValue && (
                          <Menu as="div" className="relative shrink-0">
                            <MenuButton className="flex h-7 w-7 items-center justify-center rounded-lg text-[#9aaac4] transition-colors hover:bg-[#f0f4fb] hover:text-[var(--color-tertiary)] focus:outline-none">
                              <MoreHorizontal size={14} />
                            </MenuButton>
                            <MenuItems
                              anchor="bottom end"
                              className="z-40 mt-1 w-40 overflow-hidden rounded-xl border border-[#e2e9f5] bg-white shadow-lg focus:outline-none"
                            >
                              <div className="p-1">
                                <MenuItem>
                                  {({ focus }) => (
                                    <button
                                      type="button"
                                      onClick={() => { setCommentToReportId(commentIdValue); setCommentReportReason(""); }}
                                      className={cn(
                                        "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-[var(--color-secondary)]",
                                        focus && "bg-[#fff1f3]",
                                      )}
                                    >
                                      <Flag size={13} /> Report
                                    </button>
                                  )}
                                </MenuItem>
                                {canDelete && (
                                  <MenuItem>
                                    {({ focus }) => (
                                      <button
                                        type="button"
                                        onClick={() => setCommentToDeleteId(commentIdValue)}
                                        className={cn(
                                          "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-[#4e5c79]",
                                          focus && "bg-[#f7f9ff]",
                                        )}
                                      >
                                        <Trash2 size={13} /> Delete
                                      </button>
                                    )}
                                  </MenuItem>
                                )}
                              </div>
                            </MenuItems>
                          </Menu>
                        )}
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-[#5f6f90]">{content}</p>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* ── Report post modal ────────────────────────────────────────── */}
      <Modal
        isOpen={reportPostOpen}
        onClose={() => { if (reportPostMutation.isPending) return; setReportPostOpen(false); setReportReason(""); }}
        title="Report post"
        description="If this post violates community guidelines, describe the issue below. Our team will review it."
      >
        <div className="space-y-4">
          <Textarea
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Explain why you are reporting this post…"
            rows={4}
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => { setReportPostOpen(false); setReportReason(""); }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleReportPost}
              isLoading={reportPostMutation.isPending}
              className="gap-1.5"
            >
              <Flag size={14} /> Submit report
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Report comment modal ─────────────────────────────────────── */}
      <Modal
        isOpen={Boolean(commentToReportId)}
        onClose={() => { if (reportCommentMutation.isPending) return; setCommentToReportId(null); setCommentReportReason(""); }}
        title="Report comment"
        description="Share why this comment should be reviewed by our team."
      >
        <div className="space-y-4">
          <Textarea
            value={commentReportReason}
            onChange={(e) => setCommentReportReason(e.target.value)}
            placeholder="Explain why you are reporting this comment…"
            rows={4}
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => { setCommentToReportId(null); setCommentReportReason(""); }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleReportComment}
              isLoading={reportCommentMutation.isPending}
              className="gap-1.5"
            >
              <Flag size={14} /> Submit report
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Delete comment confirm ───────────────────────────────────── */}
      <ConfirmDialog
        isOpen={Boolean(commentToDeleteId)}
        title="Delete comment"
        message="Are you sure you want to permanently delete this comment?"
        confirmText="Delete"
        cancelText="Cancel"
        onCancel={() => { if (deleteCommentMutation.isPending) return; setCommentToDeleteId(null); }}
        onConfirm={() => { if (commentToDeleteId) deleteCommentMutation.mutate(commentToDeleteId); }}
      />
    </div>
  );
};
