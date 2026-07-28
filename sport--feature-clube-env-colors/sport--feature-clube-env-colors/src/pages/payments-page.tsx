import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  BadgeDollarSign,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileText,
  Package,
  Plus,
  RefreshCw,
  ReceiptText,
  RepeatIcon,
  Settings2,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { useSessionStore } from "@/app/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageLoader } from "@/components/ui/page-loader";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { StatCard } from "@/components/ui/stat-card";
import { Tabs } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import { stripeCountryOptions } from "@/lib/geo-data";
import type {
  StripeInvoiceLineItemRequest,
  StripeInvoiceRecord,
  StripeProductRecord,
  StripeSubscriptionRecord,
  StripeTransactionRecord,
} from "@/services/api/swagger-contract";
import { paymentsService } from "@/services/payments.service";

// ─── Helpers ────────────────────────────────────────────────────────────────

const formatCurrency = (amount?: number | null, currency?: string | null) => {
  if (amount == null) return "—";
  const curr = (currency ?? "usd").toUpperCase();
  return new Intl.NumberFormat("en-US", { style: "currency", currency: curr }).format(amount / 100);
};

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString();
};

const invoiceStatusVariant = (status?: string | null): "success" | "warning" | "danger" | "default" => {
  switch (status?.toLowerCase()) {
    case "paid":
      return "success";
    case "open":
      return "warning";
    case "void":
    case "uncollectible":
      return "danger";
    default:
      return "default";
  }
};

const subscriptionStatusVariant = (status?: string | null): "success" | "warning" | "danger" | "default" => {
  switch (status?.toLowerCase()) {
    case "active":
      return "success";
    case "past_due":
    case "unpaid":
      return "danger";
    case "trialing":
      return "warning";
    default:
      return "default";
  }
};

// ─── Zod schemas ────────────────────────────────────────────────────────────

const productSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(300).optional(),
  category: z.string().max(80).optional(),
  active: z.boolean(),
  unitAmount: z.coerce.number().min(0, "Amount must be ≥ 0"),
  currency: z.string().min(3, "Currency required").max(3),
  interval: z.string().optional(),
});

const invoiceSchema = z.object({
  userId: z.string().uuid("Valid user ID required"),
  description: z.string().min(1, "Description is required").max(200),
  unitAmount: z.coerce.number().min(1, "Amount must be > 0"),
  quantity: z.coerce.number().min(1, "Quantity must be ≥ 1").int(),
  currency: z.string().min(3).max(3),
  dueDateUtc: z.string().optional(),
});

const stripeConnectSchema = z.object({
  country: z.string().min(2, "Country is required"),
  email: z.string().email("Valid email is required"),
});

type ProductFormValues = z.infer<typeof productSchema>;
type InvoiceFormValues = z.infer<typeof invoiceSchema>;
type StripeConnectFormValues = z.infer<typeof stripeConnectSchema>;

// ─── Sub-components ──────────────────────────────────────────────────────────

const SectionHeader = ({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) => (
  <div className="mb-4 flex items-start justify-between gap-4">
    <div>
      <h2 className="text-base font-semibold text-[var(--color-tertiary)]">{title}</h2>
      {description ? <p className="mt-0.5 text-sm text-[#7b8baa]">{description}</p> : null}
    </div>
    {action}
  </div>
);

const TableWrapper = ({ children }: { children: React.ReactNode }) => (
  <div className="overflow-x-auto rounded-2xl border border-[#dde3f0]">
    <table className="min-w-full border-collapse bg-white">{children}</table>
  </div>
);

const Th = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <th
    className={`bg-[#f5f8ff] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#6b7897] ${className ?? ""}`}
  >
    {children}
  </th>
);

const Td = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <td className={`border-t border-[#edf1f8] px-4 py-3 text-sm text-[#0a0a0a] ${className ?? ""}`}>{children}</td>
);

// ─── Overview tab ────────────────────────────────────────────────────────────

const OverviewTab = ({ clubId }: { clubId: string }) => {
  const { data: overview, isLoading } = useQuery({
    queryKey: ["payments-overview", clubId],
    queryFn: () => paymentsService.getOverviewReport(clubId),
    enabled: Boolean(clubId),
  });

  const { data: balance, isLoading: balanceLoading } = useQuery({
    queryKey: ["payments-balance", clubId],
    queryFn: () => paymentsService.getBalanceReport(clubId),
    enabled: Boolean(clubId),
  });

  const report = overview?.data;
  const bal = balance?.data;

  if (isLoading || balanceLoading) return <PageLoader />;

  const availableBalance = bal?.available?.[0];
  const pendingBalance = bal?.pending?.[0];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <StatCard
          title="Total Revenue"
          value={formatCurrency(report?.totalRevenue, report?.currency)}
        />
        <StatCard title="Total Invoices" value={String(report?.totalInvoices ?? "—")} />
        <StatCard title="Paid Invoices" value={String(report?.paidInvoices ?? "—")} />
        <StatCard title="Active Subscriptions" value={String(report?.activeSubscriptions ?? "—")} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center gap-2">
            <Wallet size={16} className="text-[var(--color-primary)]" />
            <p className="text-sm font-semibold text-[var(--color-tertiary)]">Available Balance</p>
          </div>
          <p className="text-2xl font-bold text-[var(--color-tertiary)]">
            {formatCurrency(availableBalance?.amount, availableBalance?.currency)}
          </p>
          <p className="mt-1 text-xs text-[#7b8baa]">Ready to pay out</p>
        </Card>
        <Card>
          <div className="mb-3 flex items-center gap-2">
            <CreditCard size={16} className="text-[var(--color-primary)]" />
            <p className="text-sm font-semibold text-[var(--color-tertiary)]">Pending Balance</p>
          </div>
          <p className="text-2xl font-bold text-[var(--color-tertiary)]">
            {formatCurrency(pendingBalance?.amount, pendingBalance?.currency)}
          </p>
          <p className="mt-1 text-xs text-[#7b8baa]">Processing</p>
        </Card>
      </div>

      {report == null && bal == null ? (
        <EmptyState
          icon={<BadgeDollarSign size={32} className="text-[#a8b8d8]" />}
          title="No payment data yet"
          description="Connect your Stripe account to start accepting payments."
        />
      ) : null}
    </div>
  );
};

// ─── Products tab ────────────────────────────────────────────────────────────

const ProductsTab = ({ clubId }: { clubId: string }) => {
  const [createOpen, setCreateOpen] = useState(false);
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["payments-products", clubId],
    queryFn: () => paymentsService.getProducts(clubId),
    enabled: Boolean(clubId),
  });

  const createMutation = useMutation({
    mutationFn: (values: ProductFormValues) =>
      paymentsService.createProduct(clubId, {
        name: values.name,
        description: values.description || null,
        category: values.category || null,
        active: values.active,
        prices: [
          {
            unitAmount: values.unitAmount,
            currency: values.currency,
            interval: values.interval || null,
            intervalCount: null,
            active: values.active,
          },
        ],
      }),
    onSuccess: () => {
      pushToast({ title: "Product created", variant: "success" });
      queryClient.invalidateQueries({ queryKey: ["payments-products", clubId] });
      setCreateOpen(false);
      reset();
    },
    onError: (err: Error) => {
      pushToast({ title: err.message, variant: "error" });
    },
  });

  const syncMutation = useMutation({
    mutationFn: () => paymentsService.syncProducts(clubId),
    onSuccess: () => {
      pushToast({ title: "Products synced", variant: "success" });
      queryClient.invalidateQueries({ queryKey: ["payments-products", clubId] });
    },
    onError: (err: Error) => {
      pushToast({ title: err.message, variant: "error" });
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: { active: true, currency: "usd", quantity: 1 } as ProductFormValues & { quantity: number },
  });

  const products: StripeProductRecord[] = Array.isArray(data?.data) ? data.data : [];

  return (
    <>
      <SectionHeader
        title="Products"
        description="Manage Stripe products and pricing"
        action={
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => syncMutation.mutate()}
              disabled={syncMutation.isPending}
            >
              <RefreshCw size={14} className={syncMutation.isPending ? "animate-spin" : ""} />
              Sync
            </Button>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus size={14} />
              New Product
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <PageLoader />
      ) : products.length === 0 ? (
        <EmptyState
          icon={<Package size={32} className="text-[#a8b8d8]" />}
          title="No products yet"
          description="Create a product to start selling subscriptions or one-time items."
        />
      ) : (
        <TableWrapper>
          <thead>
            <tr>
              <Th>Name</Th>
              <Th>Category</Th>
              <Th>Prices</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {products.map((p, i) => (
              <tr key={p.id ?? i}>
                <Td>
                  <p className="font-medium">{p.name ?? "—"}</p>
                  {p.description ? <p className="mt-0.5 text-xs text-[#7b8baa]">{p.description}</p> : null}
                </Td>
                <Td>{p.category ?? "—"}</Td>
                <Td>
                  {p.prices?.map((pr, pi) => (
                    <span key={pi} className="mr-1 inline-block text-xs">
                      {formatCurrency(pr.unitAmount, pr.currency)}
                      {pr.interval ? `/${pr.interval}` : ""}
                    </span>
                  )) ?? "—"}
                </Td>
                <Td>
                  <Badge variant={p.active ? "success" : "default"}>{p.active ? "Active" : "Inactive"}</Badge>
                </Td>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      )}

      <Modal
        isOpen={createOpen}
        onClose={() => {
          setCreateOpen(false);
          reset();
        }}
        title="New Product"
      >
        <form
          onSubmit={handleSubmit((values) => createMutation.mutate(values))}
          className="space-y-4"
        >
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Name *</label>
            <Input {...register("name")} placeholder="e.g. Annual Membership" />
            {errors.name ? <p className="mt-1 text-xs text-red-500">{errors.name.message}</p> : null}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Description</label>
            <Textarea {...register("description")} rows={3} placeholder="Optional description" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Category</label>
            <Input {...register("category")} placeholder="e.g. Membership" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Price (cents) *</label>
              <Input type="number" {...register("unitAmount")} placeholder="1000" />
              {errors.unitAmount ? <p className="mt-1 text-xs text-red-500">{errors.unitAmount.message}</p> : null}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Currency *</label>
              <Input {...register("currency")} placeholder="usd" maxLength={3} />
              {errors.currency ? <p className="mt-1 text-xs text-red-500">{errors.currency.message}</p> : null}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Billing Interval</label>
            <Input {...register("interval")} placeholder="month / year (leave blank for one-time)" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setCreateOpen(false);
                reset();
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating…" : "Create Product"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
};

// ─── Invoices tab ────────────────────────────────────────────────────────────

const InvoicesTab = ({ clubId }: { clubId: string }) => {
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<StripeInvoiceRecord | null>(null);
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["payments-invoices", clubId],
    queryFn: () => paymentsService.getInvoices(clubId),
    enabled: Boolean(clubId),
  });

  const createMutation = useMutation({
    mutationFn: (values: InvoiceFormValues) => {
      const lineItem: StripeInvoiceLineItemRequest = {
        description: values.description,
        unitAmount: values.unitAmount,
        quantity: values.quantity,
        currency: values.currency,
      };
      return paymentsService.createInvoice(clubId, {
        userId: values.userId,
        lineItems: [lineItem],
        dueDateUtc: values.dueDateUtc || null,
      });
    },
    onSuccess: () => {
      pushToast({ title: "Invoice created", variant: "success" });
      queryClient.invalidateQueries({ queryKey: ["payments-invoices", clubId] });
      setCreateOpen(false);
      reset();
    },
    onError: (err: Error) => {
      pushToast({ title: err.message, variant: "error" });
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: { currency: "usd", quantity: 1 },
  });

  const invoices: StripeInvoiceRecord[] = Array.isArray(data?.data) ? data.data : [];

  return (
    <>
      <SectionHeader
        title="Invoices"
        description="View and create invoices for club members"
        action={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus size={14} />
            New Invoice
          </Button>
        }
      />

      {isLoading ? (
        <PageLoader />
      ) : invoices.length === 0 ? (
        <EmptyState
          icon={<FileText size={32} className="text-[#a8b8d8]" />}
          title="No invoices yet"
          description="Create an invoice to charge a club member."
        />
      ) : (
        <TableWrapper>
          <thead>
            <tr>
              <Th>User</Th>
              <Th>Amount Due</Th>
              <Th>Amount Paid</Th>
              <Th>Status</Th>
              <Th>Due</Th>
              <Th>Created</Th>
              <Th></Th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv, i) => (
              <tr key={inv.id ?? i} className="cursor-pointer hover:bg-[#f9fbff]" onClick={() => setSelectedInvoice(inv)}>
                <Td>
                  <span className="font-mono text-xs text-[#7b8baa]">{inv.userId?.slice(0, 8) ?? "—"}…</span>
                </Td>
                <Td>{formatCurrency(inv.amountDue, inv.currency)}</Td>
                <Td>{formatCurrency(inv.amountPaid, inv.currency)}</Td>
                <Td>
                  <Badge variant={invoiceStatusVariant(inv.status)}>{inv.status ?? "—"}</Badge>
                </Td>
                <Td>{formatDate(inv.dueDate)}</Td>
                <Td>{formatDate(inv.createdAt)}</Td>
                <Td>
                  {inv.hostedInvoiceUrl ? (
                    <a
                      href={inv.hostedInvoiceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-[var(--color-primary)] hover:underline"
                    >
                      <ExternalLink size={14} />
                    </a>
                  ) : null}
                </Td>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      )}

      {/* Create invoice modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => {
          setCreateOpen(false);
          reset();
        }}
        title="New Invoice"
      >
        <form onSubmit={handleSubmit((v) => createMutation.mutate(v))} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">User ID *</label>
            <Input {...register("userId")} placeholder="User UUID" />
            {errors.userId ? <p className="mt-1 text-xs text-red-500">{errors.userId.message}</p> : null}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Description *</label>
            <Input {...register("description")} placeholder="e.g. Monthly fee" />
            {errors.description ? <p className="mt-1 text-xs text-red-500">{errors.description.message}</p> : null}
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Amount (cents) *</label>
              <Input type="number" {...register("unitAmount")} placeholder="1000" />
              {errors.unitAmount ? <p className="mt-1 text-xs text-red-500">{errors.unitAmount.message}</p> : null}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Qty *</label>
              <Input type="number" {...register("quantity")} placeholder="1" />
              {errors.quantity ? <p className="mt-1 text-xs text-red-500">{errors.quantity.message}</p> : null}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Currency *</label>
              <Input {...register("currency")} placeholder="usd" maxLength={3} />
              {errors.currency ? <p className="mt-1 text-xs text-red-500">{errors.currency.message}</p> : null}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Due Date</label>
            <Input type="datetime-local" {...register("dueDateUtc")} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setCreateOpen(false);
                reset();
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating…" : "Create Invoice"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Invoice detail modal */}
      <Modal
        isOpen={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        title="Invoice Details"
      >
        {selectedInvoice ? (
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              <div>
                <p className="text-xs text-[#7b8baa]">ID</p>
                <p className="font-mono text-xs">{selectedInvoice.id ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-[#7b8baa]">Status</p>
                <Badge variant={invoiceStatusVariant(selectedInvoice.status)}>{selectedInvoice.status ?? "—"}</Badge>
              </div>
              <div>
                <p className="text-xs text-[#7b8baa]">Amount Due</p>
                <p className="font-semibold">{formatCurrency(selectedInvoice.amountDue, selectedInvoice.currency)}</p>
              </div>
              <div>
                <p className="text-xs text-[#7b8baa]">Amount Paid</p>
                <p className="font-semibold">{formatCurrency(selectedInvoice.amountPaid, selectedInvoice.currency)}</p>
              </div>
              <div>
                <p className="text-xs text-[#7b8baa]">Due Date</p>
                <p>{formatDate(selectedInvoice.dueDate)}</p>
              </div>
              <div>
                <p className="text-xs text-[#7b8baa]">Paid At</p>
                <p>{formatDate(selectedInvoice.paidAt)}</p>
              </div>
              <div>
                <p className="text-xs text-[#7b8baa]">Created</p>
                <p>{formatDate(selectedInvoice.createdAt)}</p>
              </div>
              <div>
                <p className="text-xs text-[#7b8baa]">Product</p>
                <p>{selectedInvoice.productName ?? "—"}</p>
              </div>
            </div>
            {selectedInvoice.hostedInvoiceUrl ? (
              <div className="pt-2">
                <a
                  href={selectedInvoice.hostedInvoiceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-primary)] hover:underline"
                >
                  <ExternalLink size={14} />
                  Open in Stripe
                </a>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </>
  );
};

// ─── Subscriptions tab ───────────────────────────────────────────────────────

const SubscriptionsTab = ({ clubId }: { clubId: string }) => {
  const { data, isLoading } = useQuery({
    queryKey: ["payments-subscriptions", clubId],
    queryFn: () => paymentsService.getSubscriptions(clubId),
    enabled: Boolean(clubId),
  });

  const subs: StripeSubscriptionRecord[] = Array.isArray(data?.data) ? data.data : [];

  return (
    <>
      <SectionHeader title="Subscriptions" description="Active and past member subscriptions" />
      {isLoading ? (
        <PageLoader />
      ) : subs.length === 0 ? (
        <EmptyState
          icon={<RepeatIcon size={32} className="text-[#a8b8d8]" />}
          title="No subscriptions yet"
          description="Subscriptions will appear here once members sign up."
        />
      ) : (
        <TableWrapper>
          <thead>
            <tr>
              <Th>User</Th>
              <Th>Product</Th>
              <Th>Status</Th>
              <Th>Current Period</Th>
              <Th>Cancel at End</Th>
              <Th>Created</Th>
            </tr>
          </thead>
          <tbody>
            {subs.map((s, i) => (
              <tr key={s.id ?? i}>
                <Td>
                  <span className="font-mono text-xs text-[#7b8baa]">{s.userId?.slice(0, 8) ?? "—"}…</span>
                </Td>
                <Td>{s.productName ?? "—"}</Td>
                <Td>
                  <Badge variant={subscriptionStatusVariant(s.status)}>{s.status ?? "—"}</Badge>
                </Td>
                <Td>
                  {s.currentPeriodStart && s.currentPeriodEnd
                    ? `${formatDate(s.currentPeriodStart)} – ${formatDate(s.currentPeriodEnd)}`
                    : "—"}
                </Td>
                <Td>{s.cancelAtPeriodEnd ? <Badge variant="warning">Yes</Badge> : "No"}</Td>
                <Td>{formatDate(s.createdAt)}</Td>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      )}
    </>
  );
};

// ─── Transactions tab ────────────────────────────────────────────────────────

const TransactionsTab = ({ clubId }: { clubId: string }) => {
  const { data, isLoading } = useQuery({
    queryKey: ["payments-transactions", clubId],
    queryFn: () => paymentsService.getTransactions(clubId),
    enabled: Boolean(clubId),
  });

  const txns: StripeTransactionRecord[] = Array.isArray(data?.data) ? data.data : [];

  return (
    <>
      <SectionHeader title="Transactions" description="All payment transactions" />
      {isLoading ? (
        <PageLoader />
      ) : txns.length === 0 ? (
        <EmptyState
          icon={<ReceiptText size={32} className="text-[#a8b8d8]" />}
          title="No transactions yet"
          description="Transactions will appear once payments are processed."
        />
      ) : (
        <TableWrapper>
          <thead>
            <tr>
              <Th>ID</Th>
              <Th>User</Th>
              <Th>Type</Th>
              <Th>Amount</Th>
              <Th>Status</Th>
              <Th>Description</Th>
              <Th>Date</Th>
            </tr>
          </thead>
          <tbody>
            {txns.map((t, i) => (
              <tr key={t.id ?? i}>
                <Td>
                  <span className="font-mono text-xs text-[#7b8baa]">{t.id?.slice(0, 12) ?? "—"}…</span>
                </Td>
                <Td>
                  <span className="font-mono text-xs text-[#7b8baa]">{t.userId?.slice(0, 8) ?? "—"}…</span>
                </Td>
                <Td>{t.type ?? "—"}</Td>
                <Td>{formatCurrency(t.amount, t.currency)}</Td>
                <Td>
                  <Badge variant={t.status === "succeeded" ? "success" : t.status === "failed" ? "danger" : "default"}>
                    {t.status ?? "—"}
                  </Badge>
                </Td>
                <Td className="max-w-[200px] truncate">{t.description ?? "—"}</Td>
                <Td>{formatDate(t.createdAt)}</Td>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      )}
    </>
  );
};

// ─── Settings tab ────────────────────────────────────────────────────────────

const SettingsTab = ({ clubId }: { clubId: string }) => {
  const [connectOpen, setConnectOpen] = useState(false);
  const { pushToast } = useToast();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["payments-stripe-status", clubId],
    queryFn: () => paymentsService.getStripeStatus(clubId),
    enabled: Boolean(clubId),
  });

  const connectMutation = useMutation({
    mutationFn: (values: StripeConnectFormValues) =>
      paymentsService.connectStripe(clubId, {
        country: values.country,
        email: values.email,
        returnUrl: window.location.href,
        refreshUrl: window.location.href,
      }),
    onSuccess: (res) => {
      const url = res?.data?.url;
      if (url) {
        window.location.href = url;
      } else {
        pushToast({ title: "Connected — refreshing status…", variant: "success" });
        refetch();
        setConnectOpen(false);
        resetConnect();
      }
    },
    onError: (err: Error) => {
      pushToast({ title: err.message, variant: "error" });
    },
  });

  const {
    register: registerConnect,
    handleSubmit: handleConnectSubmit,
    control: connectControl,
    reset: resetConnect,
    formState: { errors: connectErrors },
  } = useForm<StripeConnectFormValues>({
    resolver: zodResolver(stripeConnectSchema),
    defaultValues: { country: "", email: "" },
  });

  const status = data?.data;

  const handleClose = () => {
    setConnectOpen(false);
    resetConnect();
  };

  return (
    <>
      <SectionHeader
        title="Stripe Settings"
        description="Manage your Stripe Connect account"
        action={
          <Button size="sm" onClick={() => setConnectOpen(true)}>
            <Settings2 size={14} />
            {status?.isConnected ? "Re-connect" : "Connect Stripe"}
          </Button>
        }
      />

      {isLoading ? (
        <PageLoader />
      ) : (
        <div className="space-y-4">
          <Card>
            <div className="mb-4 flex items-center gap-3">
              {status?.isConnected ? (
                <CheckCircle2 size={20} className="text-green-600" />
              ) : (
                <AlertCircle size={20} className="text-amber-500" />
              )}
              <p className="font-semibold text-[var(--color-tertiary)]">
                {status?.isConnected ? "Stripe Account Connected" : "No Stripe Account Connected"}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm sm:grid-cols-3">
              <StatusRow label="Account ID" value={status?.accountId ?? "—"} mono />
              <StatusRow label="Charges Enabled" value={status?.chargesEnabled} boolean />
              <StatusRow label="Payouts Enabled" value={status?.payoutsEnabled} boolean />
              <StatusRow label="Details Submitted" value={status?.detailsSubmitted} boolean />
            </div>
            {!status?.isConnected ? (
              <p className="mt-4 text-sm text-[#7b8baa]">
                Connect a Stripe account to start accepting payments, creating products, and sending invoices.
              </p>
            ) : null}
          </Card>
        </div>
      )}

      <Modal isOpen={connectOpen} onClose={handleClose} title="Connect Stripe Account">
        <p className="mb-5 text-sm text-[#7b8baa]">
          Select your country and provide an email address. You will then be redirected to Stripe to complete
          onboarding.
        </p>
        <form onSubmit={handleConnectSubmit((v) => connectMutation.mutate(v))} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Country *</label>
            <Controller
              control={connectControl}
              name="country"
              render={({ field }) => (
                <SearchableSelect
                  options={stripeCountryOptions}
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Search country…"
                />
              )}
            />
            {connectErrors.country ? (
              <p className="mt-1 text-xs text-red-500">{connectErrors.country.message}</p>
            ) : null}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--color-tertiary)]">Email *</label>
            <Input
              type="email"
              {...registerConnect("email")}
              placeholder="stripe-account@example.com"
              autoComplete="off"
            />
            {connectErrors.email ? (
              <p className="mt-1 text-xs text-red-500">{connectErrors.email.message}</p>
            ) : null}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={connectMutation.isPending}>
              {connectMutation.isPending ? "Redirecting…" : "Continue to Stripe"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
};

const StatusRow = ({
  label,
  value,
  mono,
  boolean: isBool,
}: {
  label: string;
  value?: string | boolean | null;
  mono?: boolean;
  boolean?: boolean;
}) => (
  <div>
    <p className="text-xs text-[#7b8baa]">{label}</p>
    {isBool ? (
      <Badge variant={value === true ? "success" : "default"}>{value === true ? "Yes" : "No"}</Badge>
    ) : (
      <p className={mono ? "font-mono text-xs" : "text-sm font-medium text-[var(--color-tertiary)]"}>
        {value ?? "—"}
      </p>
    )}
  </div>
);

// ─── Page ────────────────────────────────────────────────────────────────────

export const PaymentsPage = () => {
  usePageTitle("Payments");
  const selectedClubId = useSessionStore((state) => state.selectedClubId);

  if (!selectedClubId) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <EmptyState
          icon={<CreditCard size={36} className="text-[#a8b8d8]" />}
          title="No club selected"
          description="Select a club from the sidebar to manage payments."
        />
      </div>
    );
  }

  const tabs = [
    {
      id: "overview",
      label: "Overview",
      content: <OverviewTab clubId={selectedClubId} />,
    },
    {
      id: "products",
      label: "Products",
      content: <ProductsTab clubId={selectedClubId} />,
    },
    {
      id: "invoices",
      label: "Invoices",
      content: <InvoicesTab clubId={selectedClubId} />,
    },
    {
      id: "subscriptions",
      label: "Subscriptions",
      content: <SubscriptionsTab clubId={selectedClubId} />,
    },
    {
      id: "transactions",
      label: "Transactions",
      content: <TransactionsTab clubId={selectedClubId} />,
    },
    {
      id: "settings",
      label: "Settings",
      content: <SettingsTab clubId={selectedClubId} />,
    },
  ];

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary)] text-white">
          <CreditCard size={20} />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[var(--color-tertiary)]">Payments</h1>
          <p className="text-sm text-[#7b8baa]">Manage Stripe products, invoices and subscriptions</p>
        </div>
      </div>
      <Tabs items={tabs} />
    </div>
  );
};
