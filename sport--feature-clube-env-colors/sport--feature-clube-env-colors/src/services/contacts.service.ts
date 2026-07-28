import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";
import type { ClubContactsListResponse, ClubMembersListResponse, ContactsListResponse } from "@/services/api/swagger-contract";
import type { ApiResponse } from "@/types/api";

type ClubContactApiRecord = {
  id?: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  cellPhoneNumber?: string | null;
  phoneNumber?: string | null;
};

type ClubContactsApiResponse = ApiResponse<ClubContactApiRecord[] | { items?: ClubContactApiRecord[] | null } | null>;

const normalizeContactName = (contact: ClubContactApiRecord) => {
  const fullName = [contact.firstName, contact.lastName].filter((part): part is string => Boolean(part?.trim())).join(" ");
  if (fullName) return fullName;
  if (contact.email?.trim()) return contact.email.trim();
  return "Unknown contact";
};

export const contactsService = {
  async getContacts(clubId: string, status?: string): Promise<ContactsListResponse> {
    const path = endpoints.contacts.byClub.replace(":clubId", clubId);
    const { data } = await apiClient.get<ClubContactsApiResponse>(path, {
      params: status ? { status } : undefined,
    });

    const rawItems = Array.isArray(data.data) ? data.data : Array.isArray(data.data?.items) ? data.data.items : [];
    const items = rawItems.map((contact, index) => ({
      id: contact.id ?? `contact-${index}`,
      name: normalizeContactName(contact),
      email: contact.email ?? "",
      phone: contact.cellPhoneNumber ?? contact.phoneNumber ?? "",
    }));

    return {
      ...data,
      data: {
        items,
        meta: {
          page: 1,
          pageSize: items.length,
          total: items.length,
        },
      },
    };
  },

  async getClubMembers(clubId: string): Promise<ClubMembersListResponse> {
    const path = endpoints.members.byClub.replace(":clubId", clubId);
    const { data } = await apiClient.get<ClubMembersListResponse>(path);
    return data;
  },
};
