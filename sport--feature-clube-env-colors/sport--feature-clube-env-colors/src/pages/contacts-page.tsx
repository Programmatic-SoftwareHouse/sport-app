import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/app/store";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/page-loader";
import { DataTable } from "@/components/ui/table";
import { contactsService } from "@/services/contacts.service";
import { usePageTitle } from "@/hooks/use-page-title";

export const ContactsPage = () => {
  usePageTitle("Contacts");
  const selectedClubId = useSessionStore((state) => state.selectedClubId);

  const contactsQuery = useQuery({
    queryKey: ["contacts", selectedClubId],
    queryFn: () => contactsService.getContacts(selectedClubId!),
    enabled: Boolean(selectedClubId),
  });

  if (!selectedClubId) {
    return <EmptyState title="Select club first" description="Choose a club from the sidebar to load contacts." />;
  }
  if (contactsQuery.isLoading) return <PageLoader label="Loading contact book..." />;
  if (contactsQuery.isError) {
    return <EmptyState title="Could not load contacts" description="Check API permissions and contacts endpoint settings." />;
  }

  const rows =
    contactsQuery.data?.data.items.map((contact) => ({
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
    })) ?? [];

  if (!rows.length) {
    return <EmptyState title="No contacts yet" description="Add contact records in your backend to populate this table." />;
  }

  return (
    <DataTable
      columns={[
        { key: "name", label: "Name" },
        { key: "email", label: "Email" },
        { key: "phone", label: "Phone" },
      ]}
      rows={rows}
    />
  );
};
