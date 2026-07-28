import type { PropsWithChildren } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { queryClient } from "@/app/query-client";
import { ToastProvider } from "@/components/ui/toast";

export const AppProviders = ({ children }: PropsWithChildren) => {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        {children}
        <Toaster position="top-right" />
      </ToastProvider>
    </QueryClientProvider>
  );
};
