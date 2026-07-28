import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { AppProviders } from "@/app/providers";
import { env } from "@/lib/env";
import { appRouter } from "@/routes/router";
import "@/index.css";

if (typeof document !== "undefined") {
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty("--color-primary", env.colorPrimary);
  rootStyle.setProperty("--color-secondary", env.colorSecondary);
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppProviders>
      <RouterProvider router={appRouter} />
    </AppProviders>
  </StrictMode>,
);
