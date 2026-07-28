import axios from "axios";
import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";
import type {
  ClubPostDetailsResponse,
  ClubPostsResponse,
  CreatePostRequest,
  CreatePostResponse,
  CreatePostCommentRequest,
  CreatePostCommentResponse,
  DeletePostResponse,
  DeletePostCommentResponse,
  PublishPostResponse,
  ReportPostCommentRequest,
  ReportPostCommentResponse,
  ReportPostRequest,
  ReportPostResponse,
  UpdatePostRequest,
  UpdatePostResponse,
} from "@/services/api/swagger-contract";

type GetClubPostsParams = {
  clubId: string;
  page?: number;
  pageSize?: number;
};

type GetClubPostByIdParams = {
  clubId: string;
  postId: string;
  includeComments?: boolean;
};

type CreateClubPostParams = {
  clubId: string;
  payload: CreatePostRequest;
};

type UpdateClubPostParams = {
  clubId: string;
  postId: string;
  payload: UpdatePostRequest;
};

type DeleteClubPostParams = {
  clubId: string;
  postId: string;
};

type PublishClubPostParams = {
  clubId: string;
  postId: string;
};

type ReportClubPostParams = {
  clubId: string;
  postId: string;
  payload: ReportPostRequest;
};

type CreatePostCommentParams = {
  clubId: string;
  postId: string;
  payload: CreatePostCommentRequest;
};

type DeletePostCommentParams = {
  clubId: string;
  postId: string;
  commentId: string;
};

type ReportPostCommentParams = {
  clubId: string;
  postId: string;
  commentId: string;
  payload: ReportPostCommentRequest;
};

type ValidationErrorItem = {
  message?: string;
};

type ApiErrorPayload = {
  message?: string;
  errors?: ValidationErrorItem[] | null;
};

const getPostsApiErrorMessage = (error: unknown, fallbackMessage: string) => {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const errorItems = error.response?.data?.errors;
    if (Array.isArray(errorItems) && errorItems.length > 0) {
      const combined = errorItems
        .map((item) => item.message?.trim())
        .filter((message): message is string => Boolean(message))
        .join(" ");
      if (combined) {
        return combined;
      }
    }

    const message = error.response?.data?.message;
    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallbackMessage;
};

export const postsService = {
  async getClubPosts({ clubId, page = 1, pageSize = 20 }: GetClubPostsParams) {
    const path = endpoints.clubs.posts.replace(":id", clubId);
    const { data } = await apiClient.get<ClubPostsResponse>(path, {
      params: {
        Page: page,
        PageSize: pageSize,
      },
    });
    return data;
  },
  async getClubPostById({ clubId, postId, includeComments = true }: GetClubPostByIdParams) {
    const path = endpoints.clubs.postById.replace(":clubId", clubId).replace(":postId", postId);
    const { data } = await apiClient.get<ClubPostDetailsResponse>(path, {
      params: {
        includeComments,
      },
    });
    return data;
  },
  async createClubPost({ clubId, payload }: CreateClubPostParams) {
    try {
      const path = endpoints.clubs.posts.replace(":id", clubId);
      const { data } = await apiClient.post<CreatePostResponse>(path, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to create post.");
      }
      return data;
    } catch (error) {
      throw new Error(getPostsApiErrorMessage(error, "Failed to create post."));
    }
  },
  async updateClubPost({ clubId, postId, payload }: UpdateClubPostParams) {
    try {
      const path = endpoints.clubs.postById.replace(":clubId", clubId).replace(":postId", postId);
      const { data } = await apiClient.put<UpdatePostResponse>(path, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to update post.");
      }
      return data;
    } catch (error) {
      throw new Error(getPostsApiErrorMessage(error, "Failed to update post."));
    }
  },
  async deleteClubPost({ clubId, postId }: DeleteClubPostParams) {
    try {
      const path = endpoints.clubs.postById.replace(":clubId", clubId).replace(":postId", postId);
      const { data } = await apiClient.delete<DeletePostResponse>(path);
      if (!data.success) {
        throw new Error(data.message || "Failed to delete post.");
      }
      return data;
    } catch (error) {
      throw new Error(getPostsApiErrorMessage(error, "Failed to delete post."));
    }
  },
  async publishClubPost({ clubId, postId }: PublishClubPostParams) {
    try {
      const path = endpoints.clubs.postPublish.replace(":clubId", clubId).replace(":postId", postId);
      const { data } = await apiClient.post<PublishPostResponse>(path, {});
      if (!data.success) {
        throw new Error(data.message || "Failed to publish post.");
      }
      return data;
    } catch (error) {
      throw new Error(getPostsApiErrorMessage(error, "Failed to publish post."));
    }
  },
  async reportClubPost({ clubId, postId, payload }: ReportClubPostParams) {
    try {
      const path = endpoints.clubs.postReport.replace(":clubId", clubId).replace(":postId", postId);
      const { data } = await apiClient.post<ReportPostResponse>(path, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to report post.");
      }
      return data;
    } catch (error) {
      throw new Error(getPostsApiErrorMessage(error, "Failed to report post."));
    }
  },
  async createPostComment({ clubId, postId, payload }: CreatePostCommentParams) {
    try {
      const path = endpoints.clubs.postComments.replace(":clubId", clubId).replace(":postId", postId);
      const { data } = await apiClient.post<CreatePostCommentResponse>(path, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to add comment.");
      }
      return data;
    } catch (error) {
      throw new Error(getPostsApiErrorMessage(error, "Failed to add comment."));
    }
  },
  async deletePostComment({ clubId, postId, commentId }: DeletePostCommentParams) {
    try {
      const path = endpoints.clubs.postCommentById
        .replace(":clubId", clubId)
        .replace(":postId", postId)
        .replace(":commentId", commentId);
      const { data } = await apiClient.delete<DeletePostCommentResponse>(path);
      if (!data.success) {
        throw new Error(data.message || "Failed to delete comment.");
      }
      return data;
    } catch (error) {
      throw new Error(getPostsApiErrorMessage(error, "Failed to delete comment."));
    }
  },
  async reportPostComment({ clubId, postId, commentId, payload }: ReportPostCommentParams) {
    try {
      const path = endpoints.clubs.postCommentReport
        .replace(":clubId", clubId)
        .replace(":postId", postId)
        .replace(":commentId", commentId);
      const { data } = await apiClient.post<ReportPostCommentResponse>(path, payload);
      if (!data.success) {
        throw new Error(data.message || "Failed to report comment.");
      }
      return data;
    } catch (error) {
      throw new Error(getPostsApiErrorMessage(error, "Failed to report comment."));
    }
  },
};
