import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import type { RegisterRequest, RegisterResponse } from "@/services/api/swagger-contract";
import { authService } from "@/services/auth.service";

const registerSchema = z.object({
  userName: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must be 30 characters or less")
    .regex(/^[A-Za-z0-9_]+$/, "Username can only contain letters, numbers, and underscores"),
  email: z
    .string()
    .email("Valid email is required")
    .max(254, "Email must be 254 characters or less"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(64, "Password must be 64 characters or less")
    .regex(/[A-Z]/, "Password must include at least one uppercase letter")
    .regex(/[a-z]/, "Password must include at least one lowercase letter")
    .regex(/[0-9]/, "Password must include at least one number")
    .regex(/[^A-Za-z0-9]/, "Password must include at least one special character"),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export const RegisterPage = () => {
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { userName: "", email: "", password: "" },
  });

  const registerMutation = useMutation<RegisterResponse, Error, RegisterRequest>({
    mutationFn: authService.register,
    onSuccess: (response) => {
      pushToast(response.message ?? "User registered successfully", "success");
      navigate("/login");
    },
    onError: (error) => {
      pushToast(error.message, "error");
    },
  });

  return (
    <div>
      <h2 className="text-2xl font-bold text-[var(--color-tertiary)]">Create account</h2>
      <p className="mt-1.5 text-sm text-[#63728f]">Set up your club workspace in minutes.</p>

      <form className="mt-7 space-y-5" onSubmit={form.handleSubmit((values) => registerMutation.mutate(values))}>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#0a0a0a]">Username</label>
          <Input placeholder="MOAHMMADABUHUMMOS" {...form.register("userName")} />
          {form.formState.errors.userName && (
            <p className="mt-1 text-xs text-[var(--color-secondary)]">{form.formState.errors.userName.message}</p>
          )}
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#0a0a0a]">Email</label>
          <Input placeholder="admin@club.com" {...form.register("email")} />
          {form.formState.errors.email && (
            <p className="mt-1 text-xs text-[var(--color-secondary)]">{form.formState.errors.email.message}</p>
          )}
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#0a0a0a]">Password</label>
          <Input type="password" placeholder="••••••••" {...form.register("password")} />
          {form.formState.errors.password && (
            <p className="mt-1 text-xs text-[var(--color-secondary)]">{form.formState.errors.password.message}</p>
          )}
        </div>
        <Button type="submit" className="w-full" isLoading={registerMutation.isPending}>
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[#63728f]">
        Already have an account?{" "}
        <Link className="font-semibold text-[var(--color-primary)]" to="/login">
          Sign in
        </Link>
      </p>
    </div>
  );
};
