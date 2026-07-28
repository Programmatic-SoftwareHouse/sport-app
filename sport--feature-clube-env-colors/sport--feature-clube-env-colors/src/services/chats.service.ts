import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";
import type {
  ChatsListResponse,
  CreateGroupChatRequest,
  DirectChatResponse,
  GroupChatResponse,
  StartDirectChatRequest,
} from "@/services/api/swagger-contract";

export const chatsService = {
  async getChannels(clubId: string) {
    const path = endpoints.chats.listChannels.replace(":clubId", clubId);
    const { data } = await apiClient.get<ChatsListResponse>(path, {
      params: {
        IncludeArchived: true,
        IncludeChildren: true,
        Page: 1,
        PageSize: 50,
      },
    });
    return data;
  },

  async createDirectChat(clubId: string, payload: StartDirectChatRequest) {
    const path = endpoints.chats.direct.replace(":clubId", clubId);
    const { data } = await apiClient.post<DirectChatResponse>(path, payload);
    return data;
  },

  async createGroupChat(clubId: string, payload: CreateGroupChatRequest) {
    const path = endpoints.chats.group.replace(":clubId", clubId);
    const { data } = await apiClient.post<GroupChatResponse>(path, payload);
    return data;
  },
};
