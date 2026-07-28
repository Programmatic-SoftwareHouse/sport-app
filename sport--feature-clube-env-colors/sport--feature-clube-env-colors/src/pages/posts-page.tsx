import { useMemo, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Pencil, Pin, Plus, Search, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useSessionStore } from "@/app/store";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageLoader } from "@/components/ui/page-loader";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import { groupsService } from "@/services/groups.service";
import { postsService } from "@/services/posts.service";
import type { CreatePostRequest, UpdatePostRequest } from "@/services/api/swagger-contract";
import type { ClubPost, GroupTreeNode, SportGroupTree } from "@/types/models";

type CreatePostFormState = {
  title: string;
  content: string;
  scope: string;
  targetGroupIds: string[];
  visibilityRoles: string[];
  commentsEnabled: boolean;
  notifyRecipients: boolean;
  isSticky: boolean;
  postAsClub: boolean;
  publishMode: string;
  scheduledPublishAtUtc: string;
};

const visibilityRoleOptions = [
  "AdminsAndStaff",
  "Parents",
  "Players",
  "Coaches",
  "AllMembers",
];

const scopeOptions = [
  { label: "Group", value: "Group" },
  { label: "Sport", value: "Sport" },
  { label: "Club", value: "Club" },
];

const publishModeOptions = [
  { label: "Draft", value: "Draft" },
  { label: "Publish Now", value: "PublishNow" },
  { label: "Scheduled", value: "Scheduled" },
];

const defaultCreatePostState: CreatePostFormState = {
  title: "",
  content: "",
  scope: "Group",
  targetGroupIds: [],
  visibilityRoles: ["AdminsAndStaff"],
  commentsEnabled: true,
  notifyRecipients: true,
  isSticky: false,
  postAsClub: true,
  publishMode: "Draft",
  scheduledPublishAtUtc: "",
};

const toDateTimeLocalInputValue = (value: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (num: number) => num.toString().padStart(2, "0");
  const yyyy = date.getFullYear();
  const mm = pad(date.getMonth() + 1);
  const dd = pad(date.getDate());
  const hh = pad(date.getHours());
  const min = pad(date.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
};

const formatDateTime = (value: string | null) => {
  if (!value) return "Not published";
  return new Date(value).toLocaleString();
};

export const PostsPage = () => {
  usePageTitle("Posts");
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const selectedClubId = useSessionStore((state) => state.selectedClubId);
  const selectedSportId = useSessionStore((state) => state.selectedSportId);
  const [page, setPage] = useState(1);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [stickyOnly, setStickyOnly] = useState(false);
  const [groupSearchQuery, setGroupSearchQuery] = useState("");
  const [editGroupSearchQuery, setEditGroupSearchQuery] = useState("");
  const [createForm, setCreateForm] = useState<CreatePostFormState>(defaultCreatePostState);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<ClubPost | null>(null);
  const [editForm, setEditForm] = useState<CreatePostFormState>(defaultCreatePostState);
  const [postToDelete, setPostToDelete] = useState<ClubPost | null>(null);
  const pageSize = 20;

  const postsQuery = useQuery({
    queryKey: ["posts", "club", selectedClubId, page, pageSize],
    queryFn: () => postsService.getClubPosts({ clubId: selectedClubId!, page, pageSize }),
    enabled: Boolean(selectedClubId),
  });
  const groupsQuery = useQuery({
    queryKey: ["groups", "sport", selectedSportId],
    queryFn: () => groupsService.getGroupsBySportId(selectedSportId!),
    enabled: Boolean(selectedSportId),
  });
  const createPostMutation = useMutation({
    mutationFn: (payload: CreatePostRequest) => postsService.createClubPost({ clubId: selectedClubId!, payload }),
    onSuccess: (response) => {
      pushToast(response.message ?? "Post created successfully", "success");
      setCreateForm(defaultCreatePostState);
      setIsCreateModalOpen(false);
      setPage(1);
      void queryClient.invalidateQueries({ queryKey: ["posts", "club", selectedClubId] });
    },
    onError: (error: Error) => {
      pushToast(error.message, "error");
    },
  });
  const updatePostMutation = useMutation({
    mutationFn: ({ postId, payload }: { postId: string; payload: UpdatePostRequest }) =>
      postsService.updateClubPost({
        clubId: selectedClubId!,
        postId,
        payload,
      }),
    onSuccess: (response) => {
      pushToast(response.message ?? "Post updated successfully", "success");
      setIsEditModalOpen(false);
      setEditingPost(null);
      setEditForm(defaultCreatePostState);
      void queryClient.invalidateQueries({ queryKey: ["posts", "club", selectedClubId] });
    },
    onError: (error: Error) => {
      pushToast(error.message, "error");
    },
  });
  const deletePostMutation = useMutation({
    mutationFn: (postId: string) => postsService.deleteClubPost({ clubId: selectedClubId!, postId }),
    onSuccess: (response) => {
      pushToast(response.message ?? "Post deleted successfully", "success");
      setPostToDelete(null);
      void queryClient.invalidateQueries({ queryKey: ["posts", "club", selectedClubId] });
    },
    onError: (error: Error) => {
      pushToast(error.message, "error");
    },
  });

  const groupsOptions = useMemo(() => {
    const flattenNodes = (nodes: GroupTreeNode[], depth = 0): Array<{ id: string; label: string }> => {
      return nodes.flatMap((group) => {
        const labelPrefix = depth > 0 ? `${"— ".repeat(depth)}` : "";
        const current = {
          id: group.id,
          label: `${labelPrefix}${group.name.trim() || group.id}`,
        };
        return [current, ...flattenNodes(group.subGroups, depth + 1)];
      });
    };

    const groups = groupsQuery.data?.data ?? [];
    return groups.flatMap((groupRoot: SportGroupTree) => flattenNodes([groupRoot]));
  }, [groupsQuery.data]);

  if (!selectedClubId) {
    return <EmptyState title="Select club first" description="Choose a club from the sidebar switcher to view posts." />;
  }

  const posts = postsQuery.data?.data.items ?? [];
  const total = postsQuery.data?.data.total ?? 0;
  const maxPage = Math.max(1, Math.ceil(total / pageSize));
  const isScheduledMode = createForm.publishMode === "Scheduled";
  const filteredPosts = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesSearch =
        normalizedSearch.length === 0 ||
        post.title.toLowerCase().includes(normalizedSearch) ||
        post.content.toLowerCase().includes(normalizedSearch) ||
        post.authorDisplayName.toLowerCase().includes(normalizedSearch);
      const matchesStatus = statusFilter === "All" || post.status === statusFilter;
      const matchesSticky = !stickyOnly || post.isSticky;
      return matchesSearch && matchesStatus && matchesSticky;
    });
  }, [posts, searchQuery, statusFilter, stickyOnly]);
  const statusOptions = useMemo(() => {
    const unique = Array.from(new Set(posts.map((post) => post.status))).sort();
    return [{ label: "All statuses", value: "All" }, ...unique.map((status) => ({ label: status, value: status }))];
  }, [posts]);
  const filteredGroupOptions = useMemo(() => {
    const normalized = groupSearchQuery.trim().toLowerCase();
    if (!normalized) return groupsOptions;
    return groupsOptions.filter((group) => group.label.toLowerCase().includes(normalized));
  }, [groupSearchQuery, groupsOptions]);
  const filteredEditGroupOptions = useMemo(() => {
    const normalized = editGroupSearchQuery.trim().toLowerCase();
    if (!normalized) return groupsOptions;
    return groupsOptions.filter((group) => group.label.toLowerCase().includes(normalized));
  }, [editGroupSearchQuery, groupsOptions]);

  const toggleTargetGroup = (
    groupId: string,
    checked: boolean,
    setter: Dispatch<SetStateAction<CreatePostFormState>>,
  ) => {
    setter((current) => {
      if (checked) {
        return { ...current, targetGroupIds: [...new Set([...current.targetGroupIds, groupId])] };
      }
      return { ...current, targetGroupIds: current.targetGroupIds.filter((id) => id !== groupId) };
    });
  };

  const toggleVisibilityRole = (
    role: string,
    checked: boolean,
    setter: Dispatch<SetStateAction<CreatePostFormState>>,
  ) => {
    setter((current) => {
      if (checked) {
        return { ...current, visibilityRoles: [...new Set([...current.visibilityRoles, role])] };
      }
      return { ...current, visibilityRoles: current.visibilityRoles.filter((item) => item !== role) };
    });
  };

  const validatePostForm = (formState: CreatePostFormState) => {
    if (!formState.title.trim()) {
      pushToast("Post title is required.", "error");
      return false;
    }
    if (!formState.content.trim()) {
      pushToast("Post content is required.", "error");
      return false;
    }
    if (formState.scope === "Group" && formState.targetGroupIds.length === 0) {
      pushToast("Select at least one target group for group scope.", "error");
      return false;
    }
    if (formState.visibilityRoles.length === 0) {
      pushToast("Select at least one visibility role.", "error");
      return false;
    }
    return true;
  };

  const getScheduledPublishAtUtc = (formState: CreatePostFormState) => {
    const isScheduledMode = formState.publishMode === "Scheduled";
    let scheduledPublishAtUtc: string | null = null;
    if (isScheduledMode) {
      if (!formState.scheduledPublishAtUtc) {
        pushToast("Scheduled publish date is required.", "error");
        return undefined;
      }
      const scheduledDate = new Date(formState.scheduledPublishAtUtc);
      if (Number.isNaN(scheduledDate.getTime())) {
        pushToast("Invalid scheduled publish date.", "error");
        return undefined;
      }
      scheduledPublishAtUtc = scheduledDate.toISOString();
    }
    return scheduledPublishAtUtc;
  };

  const handleCreatePost = () => {
    if (!validatePostForm(createForm)) {
      return;
    }
    const scheduledPublishAtUtc = getScheduledPublishAtUtc(createForm);
    if (scheduledPublishAtUtc === undefined) {
      return;
    }
    createPostMutation.mutate({
      title: createForm.title.trim(),
      content: createForm.content.trim(),
      scope: createForm.scope,
      targetGroupIds: createForm.targetGroupIds,
      visibilityRoles: createForm.visibilityRoles,
      commentsEnabled: createForm.commentsEnabled,
      notifyRecipients: createForm.notifyRecipients,
      isSticky: createForm.isSticky,
      postAsClub: createForm.postAsClub,
      publishMode: createForm.publishMode,
      scheduledPublishAtUtc,
    });
  };

  const openEditModal = (post: ClubPost) => {
    setEditingPost(post);
    setEditForm({
      title: post.title,
      content: post.content,
      scope: post.scope,
      targetGroupIds: post.targetGroupIds,
      visibilityRoles: post.visibilityRoles.length > 0 ? post.visibilityRoles : ["AdminsAndStaff"],
      commentsEnabled: post.commentsEnabled,
      notifyRecipients: post.notifyRecipients,
      isSticky: post.isSticky,
      postAsClub: post.ownerType.toLowerCase() !== "user",
      publishMode: post.scheduledPublishAtUtc ? "Scheduled" : post.publishedAtUtc ? "PublishNow" : "Draft",
      scheduledPublishAtUtc: toDateTimeLocalInputValue(post.scheduledPublishAtUtc),
    });
    setEditGroupSearchQuery("");
    setIsEditModalOpen(true);
  };

  const handleUpdatePost = () => {
    if (!editingPost) return;
    if (!validatePostForm(editForm)) return;

    const scheduledPublishAtUtc = getScheduledPublishAtUtc(editForm);
    if (scheduledPublishAtUtc === undefined) return;

    updatePostMutation.mutate({
      postId: editingPost.id,
      payload: {
        title: editForm.title.trim(),
        content: editForm.content.trim(),
        scope: editForm.scope,
        targetGroupIds: editForm.targetGroupIds,
        visibilityRoles: editForm.visibilityRoles,
        attachments: editingPost.attachments.map((attachment) => ({
          fileName: attachment.fileName,
          contentType: attachment.contentType,
          sizeBytes: attachment.fileSizeBytes,
          storageUri: attachment.storageUri,
          fileAssetId: attachment.fileAssetId,
        })),
        commentsEnabled: editForm.commentsEnabled,
        notifyRecipients: editForm.notifyRecipients,
        isSticky: editForm.isSticky,
        postAsClub: editForm.postAsClub,
        publishMode: editForm.publishMode,
        scheduledPublishAtUtc,
      },
    });
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[#dce3f2] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[var(--color-tertiary)]">Posts manager</h2>
            <p className="text-sm text-[#64708b]">Manage posts for the current club with quick filters and publishing.</p>
          </div>
          <Button className="gap-2" onClick={() => setIsCreateModalOpen(true)}>
            <Plus size={16} />
            Create post
          </Button>
        </div>
      </section>

      <section className="rounded-2xl border border-[#dce3f2] bg-white px-5 py-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[var(--color-tertiary)]">Club posts</h2>
            <p className="text-sm text-[#64708b]">
              Showing page {page} of {maxPage} • {total} total posts
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8a97b5]" />
              <Input
                className="w-64 pl-8"
                placeholder="Search title, author, content..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </div>
            <div className="w-44">
              <Select options={statusOptions} value={statusFilter} onChange={setStatusFilter} />
            </div>
            <Checkbox checked={stickyOnly} onChange={(event) => setStickyOnly(event.target.checked)} label="Sticky only" />
          </div>
        </div>
      </section>

      {postsQuery.isLoading ? <PageLoader label="Loading posts..." /> : null}
      {postsQuery.isError ? <EmptyState title="Failed to load posts" description="Please verify posts API and try again." /> : null}
      {!postsQuery.isLoading && !postsQuery.isError && posts.length === 0 ? (
        <EmptyState title="No posts found" description="This club has no posts yet." />
      ) : null}
      {!postsQuery.isLoading && !postsQuery.isError && posts.length > 0 && filteredPosts.length === 0 ? (
        <EmptyState title="No results" description="Try changing search or status filters." />
      ) : null}
      {!postsQuery.isLoading && !postsQuery.isError && filteredPosts.length > 0 ? (
        <div className="space-y-3">
          {filteredPosts.map((post) => (
            <article key={post.id} className="rounded-2xl border border-[#dce3f2] bg-white p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#8a97b5]">
                <span className="rounded-full bg-[#eef2fb] px-2 py-1 font-medium text-[#4a5f8f]">{post.scope}</span>
                <span className="rounded-full bg-[#e8f7ef] px-2 py-1 font-medium text-[#1c8550]">{post.status}</span>
                {post.isSticky ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#fff3dc] px-2 py-1 font-medium text-[#9a6a12]">
                    <Pin size={12} />
                    Sticky
                  </span>
                ) : null}
              </div>
              <h3 className="mt-2 text-lg font-semibold text-[var(--color-tertiary)]">{post.title}</h3>
              <p className="mt-1 line-clamp-3 text-sm text-[#596a8b]">{post.content}</p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#8a97b5]">
                <span>By: {post.authorDisplayName}</span>
                <span className="inline-flex items-center gap-1">
                  <CalendarClock size={12} />
                  {formatDateTime(post.publishedAtUtc)}
                </span>
                <span>Comments: {post.commentCount}</span>
                <span>Reactions: {post.reactionCount}</span>
                <span>Attachments: {post.attachments.length}</span>
              </div>
              <div className="mt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/posts/${post.id}`}>
                    <Button variant="outline" size="sm">
                      View post
                    </Button>
                  </Link>
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => openEditModal(post)}>
                    <Pencil size={13} />
                    Edit
                  </Button>
                  <Button variant="danger" size="sm" className="gap-1.5" onClick={() => setPostToDelete(post)}>
                    <Trash2 size={13} />
                    Delete
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      <div className="flex items-center justify-end gap-2">
        <Button variant="outline" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
          Previous
        </Button>
        <Button variant="outline" onClick={() => setPage((current) => Math.min(maxPage, current + 1))} disabled={page >= maxPage}>
          Next
        </Button>
      </div>

      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create new post"
        description="Publish an announcement to the current club audience."
      >
        <div className="space-y-3">
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Title</label>
            <Input
              value={createForm.title}
              onChange={(event) => setCreateForm((current) => ({ ...current, title: event.target.value }))}
              placeholder="Post title"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Content</label>
            <Textarea
              value={createForm.content}
              onChange={(event) => setCreateForm((current) => ({ ...current, content: event.target.value }))}
              placeholder="Write post content..."
            />
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Scope</label>
              <Select
                options={scopeOptions}
                value={createForm.scope}
                onChange={(value) => setCreateForm((current) => ({ ...current, scope: value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Publish mode</label>
              <Select
                options={publishModeOptions}
                value={createForm.publishMode}
                onChange={(value) => setCreateForm((current) => ({ ...current, publishMode: value }))}
              />
            </div>
          </div>
          {isScheduledMode ? (
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Scheduled publish time (UTC)</label>
              <Input
                type="datetime-local"
                value={createForm.scheduledPublishAtUtc}
                onChange={(event) => setCreateForm((current) => ({ ...current, scheduledPublishAtUtc: event.target.value }))}
              />
            </div>
          ) : null}
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Target groups</label>
            <div className="rounded-xl border border-[#d3daea] bg-white p-3">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-56">
                  <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8a97b5]" />
                  <Input
                    className="pl-8"
                    placeholder="Search groups..."
                    value={groupSearchQuery}
                    onChange={(event) => setGroupSearchQuery(event.target.value)}
                    disabled={!selectedSportId || groupsQuery.isLoading || groupsOptions.length === 0}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!selectedSportId || filteredGroupOptions.length === 0}
                  onClick={() =>
                    setCreateForm((current) => ({
                      ...current,
                      targetGroupIds: Array.from(new Set([...current.targetGroupIds, ...filteredGroupOptions.map((group) => group.id)])),
                    }))
                  }
                >
                  Select all
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={createForm.targetGroupIds.length === 0}
                  onClick={() => setCreateForm((current) => ({ ...current, targetGroupIds: [] }))}
                >
                  Clear
                </Button>
              </div>
              <div className="max-h-44 space-y-1 overflow-y-auto pr-1">
                {filteredGroupOptions.map((group) => (
                  <div key={group.id} className="rounded-lg px-1 py-1 hover:bg-[#f5f8ff]">
                    <Checkbox
                      checked={createForm.targetGroupIds.includes(group.id)}
                      onChange={(event) => toggleTargetGroup(group.id, event.target.checked, setCreateForm)}
                      label={group.label}
                    />
                  </div>
                ))}
                {!groupsQuery.isLoading && filteredGroupOptions.length === 0 ? (
                  <p className="py-3 text-center text-xs text-[#8a97b5]">No groups match your search.</p>
                ) : null}
              </div>
            </div>
            <p className="mt-1 text-xs text-[#8a97b5]">
              {selectedSportId
                ? `${createForm.targetGroupIds.length} group${createForm.targetGroupIds.length === 1 ? "" : "s"} selected`
                : "Select sport from sidebar to load groups."}
            </p>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-[var(--color-tertiary)]">Visibility roles</p>
            <div className="flex flex-wrap gap-3">
              {visibilityRoleOptions.map((role) => (
                <Checkbox
                  key={role}
                  checked={createForm.visibilityRoles.includes(role)}
                  onChange={(event) => toggleVisibilityRole(role, event.target.checked, setCreateForm)}
                  label={role}
                />
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Checkbox
              checked={createForm.commentsEnabled}
              onChange={(event) => setCreateForm((current) => ({ ...current, commentsEnabled: event.target.checked }))}
              label="Comments enabled"
            />
            <Checkbox
              checked={createForm.notifyRecipients}
              onChange={(event) => setCreateForm((current) => ({ ...current, notifyRecipients: event.target.checked }))}
              label="Notify recipients"
            />
            <Checkbox
              checked={createForm.isSticky}
              onChange={(event) => setCreateForm((current) => ({ ...current, isSticky: event.target.checked }))}
              label="Sticky post"
            />
            <Checkbox
              checked={createForm.postAsClub}
              onChange={(event) => setCreateForm((current) => ({ ...current, postAsClub: event.target.checked }))}
              label="Post as club"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                handleCreatePost();
              }}
              isLoading={createPostMutation.isPending}
            >
              Publish post
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          if (updatePostMutation.isPending) return;
          setIsEditModalOpen(false);
          setEditingPost(null);
        }}
        title="Edit post"
        description={editingPost ? `Update post: ${editingPost.title}` : "Update post"}
      >
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Title</label>
            <Input value={editForm.title} onChange={(event) => setEditForm((current) => ({ ...current, title: event.target.value }))} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Content</label>
            <Textarea value={editForm.content} onChange={(event) => setEditForm((current) => ({ ...current, content: event.target.value }))} />
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Scope</label>
              <Select options={scopeOptions} value={editForm.scope} onChange={(value) => setEditForm((current) => ({ ...current, scope: value }))} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Publish mode</label>
              <Select
                options={publishModeOptions}
                value={editForm.publishMode}
                onChange={(value) => setEditForm((current) => ({ ...current, publishMode: value }))}
              />
            </div>
          </div>
          {editForm.publishMode === "Scheduled" ? (
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Scheduled publish time (UTC)</label>
              <Input
                type="datetime-local"
                value={editForm.scheduledPublishAtUtc}
                onChange={(event) => setEditForm((current) => ({ ...current, scheduledPublishAtUtc: event.target.value }))}
              />
            </div>
          ) : null}
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Target groups</label>
            <div className="rounded-xl border border-[#d3daea] bg-white p-3">
              <div className="mb-2">
                <Input
                  placeholder="Search groups..."
                  value={editGroupSearchQuery}
                  onChange={(event) => setEditGroupSearchQuery(event.target.value)}
                  disabled={!selectedSportId || groupsQuery.isLoading || groupsOptions.length === 0}
                />
              </div>
              <div className="max-h-44 space-y-1 overflow-y-auto pr-1">
                {filteredEditGroupOptions.map((group) => (
                  <div key={group.id} className="rounded-lg px-1 py-1 hover:bg-[#f5f8ff]">
                    <Checkbox
                      checked={editForm.targetGroupIds.includes(group.id)}
                      onChange={(event) => toggleTargetGroup(group.id, event.target.checked, setEditForm)}
                      label={group.label}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-[var(--color-tertiary)]">Visibility roles</p>
            <div className="flex flex-wrap gap-3">
              {visibilityRoleOptions.map((role) => (
                <Checkbox
                  key={role}
                  checked={editForm.visibilityRoles.includes(role)}
                  onChange={(event) => toggleVisibilityRole(role, event.target.checked, setEditForm)}
                  label={role}
                />
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Checkbox
              checked={editForm.commentsEnabled}
              onChange={(event) => setEditForm((current) => ({ ...current, commentsEnabled: event.target.checked }))}
              label="Comments enabled"
            />
            <Checkbox
              checked={editForm.notifyRecipients}
              onChange={(event) => setEditForm((current) => ({ ...current, notifyRecipients: event.target.checked }))}
              label="Notify recipients"
            />
            <Checkbox
              checked={editForm.isSticky}
              onChange={(event) => setEditForm((current) => ({ ...current, isSticky: event.target.checked }))}
              label="Sticky post"
            />
            <Checkbox
              checked={editForm.postAsClub}
              onChange={(event) => setEditForm((current) => ({ ...current, postAsClub: event.target.checked }))}
              label="Post as club"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setIsEditModalOpen(false)} disabled={updatePostMutation.isPending}>
              Cancel
            </Button>
            <Button type="button" onClick={handleUpdatePost} isLoading={updatePostMutation.isPending}>
              Save changes
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(postToDelete)}
        title="Delete post"
        message={postToDelete ? `Are you sure you want to delete "${postToDelete.title}"? This action cannot be undone.` : ""}
        confirmText="Delete"
        cancelText="Cancel"
        onCancel={() => {
          if (deletePostMutation.isPending) return;
          setPostToDelete(null);
        }}
        onConfirm={() => {
          if (!postToDelete) return;
          deletePostMutation.mutate(postToDelete.id);
        }}
      />
    </div>
  );
};
