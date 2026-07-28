import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useSessionStore } from "@/app/store";
import { authorizationService } from "@/features/authorization/authorization.service";
import { env } from "@/lib/env";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { authService } from "@/services/auth.service";
import type { LoginRequest, LoginResponse } from "@/services/api/swagger-contract";

const loginSchema = z.object({
  userName: z.string().min(1, "Username is required"),
  password: z.string().min(6, "Minimum 6 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const setToken = useSessionStore((state) => state.setToken);
  const redirectPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? "/";
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { userName: "", password: "" },
  });

  const loginMutation = useMutation<LoginResponse, Error, LoginRequest>({
    mutationFn: authService.login,
    onSuccess: async (response) => {
      const token = response.data.token;
      setToken(token);
      localStorage.setItem("sports_token", token);
      pushToast(response.message ?? "Login successful", "success");
      void queryClient.invalidateQueries({ queryKey: ["authorization"] });
      const clubId =
        useSessionStore.getState().selectedClubId ?? localStorage.getItem("sports_club_id") ?? env.clubId;
      if (clubId) {
        try {
          await queryClient.prefetchQuery({
            queryKey: ["authorization", "effective", clubId],
            queryFn: () => authorizationService.getEffectivePermissions(clubId),
          });
        } catch {
          /* sidebar will refetch; avoid blocking navigation on RBAC errors */
        }
      }
      navigate(redirectPath, { replace: true });
    },
    onError: (error) => {
      pushToast(error.message, "error");
    },
  });

  const onSubmit = (values: LoginFormValues) => {
    loginMutation.mutate({
      userName: values.userName,
      password: values.password,
    });
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-[var(--color-tertiary)]">Welcome back</h2>
      <p className="mt-1.5 text-sm text-[#63728f]">Sign in to your account to continue.</p>

      <form className="mt-7 space-y-5" onSubmit={form.handleSubmit(onSubmit)}>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#0a0a0a]">Username</label>
          <Input placeholder="UserName" {...form.register("userName")} />
          {form.formState.errors.userName && (
            <p className="mt-1 text-xs text-[var(--color-secondary)]">{form.formState.errors.userName.message}</p>
          )}
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#0a0a0a]">Password</label>
          <Input type="password" placeholder="••••••••" {...form.register("password")} />
          {form.formState.errors.password && (
            <p className="mt-1 text-xs text-[var(--color-secondary)]">{form.formState.errors.password.message}</p>
          )}
        </div>
        <Button type="submit" className="w-full" isLoading={loginMutation.isPending}>
          Sign in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[#63728f]">
        Don&apos;t have an account?{" "}
        <Link className="font-semibold text-[var(--color-primary)]" to="/register">
          Create one
        </Link>
      </p>
    </div>
  );
};
