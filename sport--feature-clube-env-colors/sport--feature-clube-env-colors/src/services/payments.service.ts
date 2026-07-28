import axios from "axios";
import { apiClient } from "@/services/api/client";
import { endpoints } from "@/services/api/endpoints";
import type {
  PaymentsBalanceReportResponse,
  PaymentsCheckoutResponse,
  PaymentsCreditNotesListResponse,
  PaymentsInvoiceDetailsResponse,
  PaymentsInvoiceMutationResponse,
  PaymentsInvoicesListResponse,
  PaymentsOverviewReportResponse,
  PaymentsProductMutationResponse,
  PaymentsProductsListResponse,
  PaymentsRefundsListResponse,
  PaymentsRevenueReportResponse,
  PaymentsStripeConnectResponse,
  PaymentsStripeStatusResponse,
  PaymentsSubscriptionsListResponse,
  PaymentsTransactionsListResponse,
  StripeAccountLinkRequest,
  StripeCheckoutInvoiceRequest,
  StripeCheckoutSessionRequest,
  StripeInvoiceRequest,
  StripeProductRequest,
} from "@/services/api/swagger-contract";

type ApiErrorPayload = {
  message?: string;
  errors?: Array<{ message?: string }> | null;
};

const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const items = error.response?.data?.errors;
    if (Array.isArray(items) && items.length > 0) {
      const combined = items
        .map((i) => i.message?.trim())
        .filter((m): m is string => Boolean(m))
        .join(" ");
      if (combined) return combined;
    }
    const msg = error.response?.data?.message;
    if (typeof msg === "string" && msg.trim()) return msg;
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
};

const r = (template: string, clubId: string, extra?: Record<string, string>) => {
  let path = template.replace(":clubId", clubId);
  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      path = path.replace(`:${key}`, value);
    }
  }
  return path;
};

export const paymentsService = {
  async getStripeStatus(clubId: string) {
    try {
      const { data } = await apiClient.get<PaymentsStripeStatusResponse>(r(endpoints.payments.stripeStatus, clubId));
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load Stripe status."));
    }
  },

  async connectStripe(clubId: string, payload: StripeAccountLinkRequest) {
    try {
      const { data } = await apiClient.post<PaymentsStripeConnectResponse>(
        r(endpoints.payments.stripeConnect, clubId),
        payload,
      );
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to connect Stripe."));
    }
  },

  async getProducts(clubId: string) {
    try {
      const { data } = await apiClient.get<PaymentsProductsListResponse>(r(endpoints.payments.products, clubId));
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load products."));
    }
  },

  async getLiveProducts(clubId: string) {
    try {
      const { data } = await apiClient.get<PaymentsProductsListResponse>(r(endpoints.payments.productsLive, clubId));
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load live products."));
    }
  },

  async createProduct(clubId: string, payload: StripeProductRequest) {
    try {
      const { data } = await apiClient.post<PaymentsProductMutationResponse>(
        r(endpoints.payments.products, clubId),
        payload,
      );
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to create product."));
    }
  },

  async syncProducts(clubId: string) {
    try {
      const { data } = await apiClient.post<PaymentsProductsListResponse>(r(endpoints.payments.productsSync, clubId));
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to sync products."));
    }
  },

  async getInvoices(clubId: string, filters?: Record<string, string | string[] | boolean | undefined>) {
    try {
      const { data } = await apiClient.get<PaymentsInvoicesListResponse>(r(endpoints.payments.invoices, clubId), {
        params: filters,
      });
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load invoices."));
    }
  },

  async getInvoiceById(clubId: string, invoiceId: string) {
    try {
      const { data } = await apiClient.get<PaymentsInvoiceDetailsResponse>(
        r(endpoints.payments.invoiceById, clubId, { invoiceId }),
      );
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load invoice."));
    }
  },

  async createInvoice(clubId: string, payload: StripeInvoiceRequest) {
    try {
      const { data } = await apiClient.post<PaymentsInvoiceMutationResponse>(
        r(endpoints.payments.invoices, clubId),
        payload,
      );
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to create invoice."));
    }
  },

  async getSubscriptions(clubId: string, userId?: string) {
    try {
      const { data } = await apiClient.get<PaymentsSubscriptionsListResponse>(
        r(endpoints.payments.subscriptions, clubId),
        { params: userId ? { userId } : undefined },
      );
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load subscriptions."));
    }
  },

  async getTransactions(clubId: string, userId?: string) {
    try {
      const { data } = await apiClient.get<PaymentsTransactionsListResponse>(
        r(endpoints.payments.transactions, clubId),
        { params: userId ? { userId } : undefined },
      );
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load transactions."));
    }
  },

  async getRefunds(clubId: string, fromUtc?: string, toUtc?: string) {
    try {
      const { data } = await apiClient.get<PaymentsRefundsListResponse>(r(endpoints.payments.refunds, clubId), {
        params: { fromUtc, toUtc },
      });
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load refunds."));
    }
  },

  async getCreditNotes(clubId: string, fromUtc?: string, toUtc?: string) {
    try {
      const { data } = await apiClient.get<PaymentsCreditNotesListResponse>(r(endpoints.payments.creditNotes, clubId), {
        params: { fromUtc, toUtc },
      });
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load credit notes."));
    }
  },

  async getRevenueReport(clubId: string, fromUtc?: string, toUtc?: string, currency?: string) {
    try {
      const { data } = await apiClient.get<PaymentsRevenueReportResponse>(
        r(endpoints.payments.reportsRevenue, clubId),
        { params: { fromUtc, toUtc, currency } },
      );
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load revenue report."));
    }
  },

  async getBalanceReport(clubId: string) {
    try {
      const { data } = await apiClient.get<PaymentsBalanceReportResponse>(r(endpoints.payments.reportsBalance, clubId));
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load balance."));
    }
  },

  async getOverviewReport(clubId: string, fromUtc?: string, toUtc?: string) {
    try {
      const { data } = await apiClient.get<PaymentsOverviewReportResponse>(
        r(endpoints.payments.reportsOverview, clubId),
        { params: { fromUtc, toUtc } },
      );
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load overview."));
    }
  },

  async createSubscriptionCheckout(clubId: string, payload: StripeCheckoutSessionRequest) {
    try {
      const { data } = await apiClient.post<PaymentsCheckoutResponse>(
        r(endpoints.payments.checkoutSubscription, clubId),
        payload,
      );
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to create subscription checkout."));
    }
  },

  async createOneTimeCheckout(clubId: string, payload: StripeCheckoutSessionRequest) {
    try {
      const { data } = await apiClient.post<PaymentsCheckoutResponse>(
        r(endpoints.payments.checkoutOneTime, clubId),
        payload,
      );
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to create one-time checkout."));
    }
  },

  async createInvoiceCheckout(clubId: string, payload: StripeCheckoutInvoiceRequest) {
    try {
      const { data } = await apiClient.post<PaymentsCheckoutResponse>(
        r(endpoints.payments.checkoutInvoice, clubId),
        payload,
      );
      return data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to create invoice checkout."));
    }
  },
};
