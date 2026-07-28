import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageLoader } from "@/components/ui/page-loader";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { usePageTitle } from "@/hooks/use-page-title";
import { countryOptions, genderOptions, nationalityOptions } from "@/lib/geo-data";
import { profileService } from "@/services/profile.service";
import type { UpdateProfileRequest } from "@/services/api/swagger-contract";
import type { ProfileDetails } from "@/types/models";

const phoneRegex = /^\+?[1-9]\d{7,14}$/;
const optionalPhoneField = z
  .string()
  .trim()
  .refine((value) => value === "" || phoneRegex.test(value), "Use valid phone number format. Example: +962790000000");

const profileEditSchema = z.object({
  userName: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must be 30 characters or less")
    .regex(/^[A-Za-z0-9_]+$/, "Username can only contain letters, numbers, and underscores"),
  email: z.string().email("Valid email is required").max(254, "Email must be 254 characters or less"),
  phoneNumber: optionalPhoneField,
  firstName: z.string().max(100, "First name is too long"),
  lastName: z.string().max(100, "Last name is too long"),
  birthDate: z.string().refine((value) => value === "" || !Number.isNaN(Date.parse(value)), "Invalid date"),
  gender: z.string().max(40, "Gender is too long"),
  nationality: z.string().max(100, "Nationality is too long"),
  cellPhoneNumber: optionalPhoneField,
  cellPhoneNumber2: optionalPhoneField,
  streetAddress: z.string().max(200, "Street address is too long"),
  zipCode: z.string().max(20, "Zip code is too long"),
  city: z.string().max(100, "City is too long"),
  stateOrRegion: z.string().max(100, "State or region is too long"),
  country: z.string().max(100, "Country is too long"),
  companyName: z.string().max(120, "Company name is too long"),
  taxValue: z.string().max(50, "Tax value is too long"),
  taxId: z.string().max(50, "Tax ID is too long"),
  medicalInformation: z.string().max(1000, "Medical information is too long"),
  emergencyContactNumber: optionalPhoneField,
});

type ProfileEditFormValues = z.infer<typeof profileEditSchema>;

const toFormValues = (profile: ProfileDetails): ProfileEditFormValues => ({
  userName: profile.userName ?? "",
  email: profile.email ?? "",
  phoneNumber: profile.phoneNumber ?? "",
  firstName: profile.firstName ?? "",
  lastName: profile.lastName ?? "",
  birthDate: profile.birthDate ? profile.birthDate.slice(0, 10) : "",
  gender: profile.gender ?? "",
  nationality: profile.nationality ?? "",
  cellPhoneNumber: profile.cellPhoneNumber ?? "",
  cellPhoneNumber2: profile.cellPhoneNumber2 ?? "",
  streetAddress: profile.streetAddress ?? "",
  zipCode: profile.zipCode ?? "",
  city: profile.city ?? "",
  stateOrRegion: profile.stateOrRegion ?? "",
  country: profile.country ?? "",
  companyName: profile.companyName ?? "",
  taxValue: profile.taxValue ?? "",
  taxId: profile.taxId ?? "",
  medicalInformation: profile.medicalInformation ?? "",
  emergencyContactNumber: profile.emergencyContactNumber ?? "",
});

const toNullable = (value: string) => {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const toPayload = (values: ProfileEditFormValues): UpdateProfileRequest => ({
  userName: values.userName.trim(),
  email: values.email.trim(),
  phoneNumber: toNullable(values.phoneNumber),
  firstName: toNullable(values.firstName),
  lastName: toNullable(values.lastName),
  birthDate: values.birthDate ? new Date(values.birthDate).toISOString() : null,
  gender: toNullable(values.gender),
  nationality: toNullable(values.nationality),
  cellPhoneNumber: toNullable(values.cellPhoneNumber),
  cellPhoneNumber2: toNullable(values.cellPhoneNumber2),
  streetAddress: toNullable(values.streetAddress),
  zipCode: toNullable(values.zipCode),
  city: toNullable(values.city),
  stateOrRegion: toNullable(values.stateOrRegion),
  country: toNullable(values.country),
  companyName: toNullable(values.companyName),
  taxValue: toNullable(values.taxValue),
  taxId: toNullable(values.taxId),
  medicalInformation: toNullable(values.medicalInformation),
  emergencyContactNumber: toNullable(values.emergencyContactNumber),
});

export const ProfileEditPage = () => {
  usePageTitle("Edit Profile");

  const navigate = useNavigate();
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const profileQuery = useQuery({
    queryKey: ["profile", "me"],
    queryFn: profileService.getProfile,
  });

  const form = useForm<ProfileEditFormValues>({
    resolver: zodResolver(profileEditSchema),
    defaultValues: {
      userName: "",
      email: "",
      phoneNumber: "",
      firstName: "",
      lastName: "",
      birthDate: "",
      gender: "",
      nationality: "",
      cellPhoneNumber: "",
      cellPhoneNumber2: "",
      streetAddress: "",
      zipCode: "",
      city: "",
      stateOrRegion: "",
      country: "",
      companyName: "",
      taxValue: "",
      taxId: "",
      medicalInformation: "",
      emergencyContactNumber: "",
    },
  });

  useEffect(() => {
    if (profileQuery.data?.data) {
      form.reset(toFormValues(profileQuery.data.data));
    }
  }, [form, profileQuery.data]);

  const updateMutation = useMutation({
    mutationFn: (values: ProfileEditFormValues) => profileService.updateProfile(toPayload(values)),
    onSuccess: (response) => {
      pushToast(response.message ?? "Profile updated successfully", "success");
      void queryClient.invalidateQueries({ queryKey: ["profile", "me"] });
      navigate("/profile");
    },
    onError: (error: Error) => {
      pushToast(error.message, "error");
    },
  });

  if (profileQuery.isLoading) {
    return <PageLoader label="Loading profile..." />;
  }

  return (
    <div className="space-y-5">
      {/* Page header */}
      <div className="relative overflow-hidden rounded-2xl bg-[var(--color-tertiary)] px-8 py-7 text-white">
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: "url(/patterns/pattern-1.svg)", backgroundSize: "cover" }}
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Edit profile</h2>
            <p className="mt-1 text-sm text-[#8aabcf]">Update your account and contact information.</p>
          </div>
          <div className="flex items-center gap-3">
            <img src="/logo_white.svg" alt="" aria-hidden className="h-10 w-auto opacity-40" />
            <Link to="/profile">
              <Button className="bg-white text-[var(--color-tertiary)] hover:bg-white/90">Back to profile</Button>
            </Link>
          </div>
        </div>
      </div>

      <form onSubmit={form.handleSubmit((values) => updateMutation.mutate(values))} className="space-y-5">
        {/* Account */}
        <Card>
          <h3 className="mb-5 border-b border-[#edf0f8] pb-3 text-sm font-semibold uppercase tracking-wide text-[var(--color-tertiary)]">
            Account
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Username</label>
              <Input {...form.register("userName")} />
              {form.formState.errors.userName ? (
                <p className="mt-1 text-xs text-[var(--color-secondary)]">{form.formState.errors.userName.message}</p>
              ) : null}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Email</label>
              <Input {...form.register("email")} />
              {form.formState.errors.email ? (
                <p className="mt-1 text-xs text-[var(--color-secondary)]">{form.formState.errors.email.message}</p>
              ) : null}
            </div>
          </div>
        </Card>

        {/* Personal */}
        <Card>
          <h3 className="mb-5 border-b border-[#edf0f8] pb-3 text-sm font-semibold uppercase tracking-wide text-[var(--color-tertiary)]">
            Personal information
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">First name</label>
              <Input {...form.register("firstName")} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Last name</label>
              <Input {...form.register("lastName")} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Birth date</label>
              <Input type="date" {...form.register("birthDate")} />
              {form.formState.errors.birthDate ? (
                <p className="mt-1 text-xs text-[var(--color-secondary)]">{form.formState.errors.birthDate.message}</p>
              ) : null}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Gender</label>
              <Controller
                control={form.control}
                name="gender"
                render={({ field }) => (
                  <Select
                    options={genderOptions}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Select gender..."
                  />
                )}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Nationality</label>
              <Controller
                control={form.control}
                name="nationality"
                render={({ field }) => (
                  <SearchableSelect
                    options={nationalityOptions}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Search nationality..."
                  />
                )}
              />
            </div>
          </div>
        </Card>

        {/* Contact */}
        <Card>
          <h3 className="mb-5 border-b border-[#edf0f8] pb-3 text-sm font-semibold uppercase tracking-wide text-[var(--color-tertiary)]">
            Contact information
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Phone number</label>
              <Input placeholder="+962790000000" {...form.register("phoneNumber")} />
              {form.formState.errors.phoneNumber ? (
                <p className="mt-1 text-xs text-[var(--color-secondary)]">{form.formState.errors.phoneNumber.message}</p>
              ) : null}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Cell phone number</label>
              <Input placeholder="+962790000000" {...form.register("cellPhoneNumber")} />
              {form.formState.errors.cellPhoneNumber ? (
                <p className="mt-1 text-xs text-[var(--color-secondary)]">{form.formState.errors.cellPhoneNumber.message}</p>
              ) : null}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Secondary cell phone</label>
              <Input placeholder="+962790000000" {...form.register("cellPhoneNumber2")} />
              {form.formState.errors.cellPhoneNumber2 ? (
                <p className="mt-1 text-xs text-[var(--color-secondary)]">{form.formState.errors.cellPhoneNumber2.message}</p>
              ) : null}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Emergency contact number</label>
              <Input placeholder="+962790000000" {...form.register("emergencyContactNumber")} />
              {form.formState.errors.emergencyContactNumber ? (
                <p className="mt-1 text-xs text-[var(--color-secondary)]">
                  {form.formState.errors.emergencyContactNumber.message}
                </p>
              ) : null}
            </div>
          </div>
        </Card>

        {/* Address */}
        <Card>
          <h3 className="mb-5 border-b border-[#edf0f8] pb-3 text-sm font-semibold uppercase tracking-wide text-[var(--color-tertiary)]">
            Address
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-sm font-medium">Street address</label>
              <Input {...form.register("streetAddress")} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">City</label>
              <Input {...form.register("city")} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">State or region</label>
              <Input {...form.register("stateOrRegion")} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Zip code</label>
              <Input {...form.register("zipCode")} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Country</label>
              <Controller
                control={form.control}
                name="country"
                render={({ field }) => (
                  <SearchableSelect
                    options={countryOptions}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Search country..."
                  />
                )}
              />
            </div>
          </div>
        </Card>

        {/* Company & Tax */}
        <Card>
          <h3 className="mb-5 border-b border-[#edf0f8] pb-3 text-sm font-semibold uppercase tracking-wide text-[var(--color-tertiary)]">
            Company &amp; Tax
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Company name</label>
              <Input {...form.register("companyName")} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Tax ID</label>
              <Input {...form.register("taxId")} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Tax value</label>
              <Input {...form.register("taxValue")} />
            </div>
          </div>
        </Card>

        {/* Medical */}
        <Card>
          <h3 className="mb-5 border-b border-[#edf0f8] pb-3 text-sm font-semibold uppercase tracking-wide text-[var(--color-tertiary)]">
            Medical information
          </h3>
          <Textarea rows={4} {...form.register("medicalInformation")} />
          {form.formState.errors.medicalInformation ? (
            <p className="mt-1 text-xs text-[var(--color-secondary)]">{form.formState.errors.medicalInformation.message}</p>
          ) : null}
        </Card>

        {/* Actions */}
        <div className="flex items-center gap-3 pb-2">
          <Button type="submit" isLoading={updateMutation.isPending}>
            Save changes
          </Button>
          <Link to="/profile">
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </Link>
        </div>
      </form>
    </div>
  );
};
