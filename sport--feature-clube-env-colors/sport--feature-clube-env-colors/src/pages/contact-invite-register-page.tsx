import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import type { RegisterContactRequest, RegisterContactResponse } from "@/services/api/swagger-contract";
import { authService } from "@/services/auth.service";

const contactInviteSchema = z.object({
  userName: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must be 30 characters or less")
    .regex(/^[A-Za-z0-9_]+$/, "Username can only contain letters, numbers, and underscores"),
  password: z.string().min(8, "Password must be at least 8 characters").max(64, "Password must be 64 characters or less"),
});

type ContactInviteFormValues = z.infer<typeof contactInviteSchema>;

export const ContactInviteRegisterPage = () => {
  usePageTitle("Join by Invite");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { pushToast } = useToast();
  const invitationToken = searchParams.get("token")?.trim() ?? "";

  const form = useForm<ContactInviteFormValues>({
    resolver: zodResolver(contactInviteSchema),
    defaultValues: { userName: "", password: "" },
  });

  const registerMutation = useMutation<RegisterContactResponse, Error, RegisterContactRequest>({
    mutationFn: authService.registerContact,
    onSuccess: (response) => {
      pushToast(response.message ?? "Account created successfully.", "success");
      navigate("/login", { replace: true });
    },
    onError: (error) => {
      pushToast(error.message, "error");
    },
  });

  if (!invitationToken) {
    return (
      <div>
        <h2 className="text-2xl font-bold text-[var(--color-tertiary)]">Invalid invitation</h2>
        <p className="mt-2 text-sm text-[#63728f]">This link does not include an invitation token.</p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-[var(--color-tertiary)]">Complete your invitation</h2>
      <p className="mt-1.5 text-sm text-[#63728f]">Create your username and password to join.</p>

      <form
        className="mt-7 space-y-5"
        onSubmit={form.handleSubmit((values) =>
          registerMutation.mutate({
            invitationToken,
            userName: values.userName.trim(),
            password: values.password,
          }),
        )}
      >
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#0a0a0a]">Username</label>
          <Input placeholder="example" {...form.register("userName")} />
          {form.formState.errors.userName ? (
            <p className="mt-1 text-xs text-[var(--color-secondary)]">{form.formState.errors.userName.message}</p>
          ) : null}
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#0a0a0a]">Password</label>
          <Input type="password" placeholder="Password" {...form.register("password")} />
          {form.formState.errors.password ? (
            <p className="mt-1 text-xs text-[var(--color-secondary)]">{form.formState.errors.password.message}</p>
          ) : null}
        </div>
        <Button type="submit" className="w-full" isLoading={registerMutation.isPending}>
          Complete registration
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[#63728f]">
        Already registered?{" "}
        <Link className="font-semibold text-[var(--color-primary)]" to="/login">
          Sign in
        </Link>
      </p>
    </div>
  );
};

