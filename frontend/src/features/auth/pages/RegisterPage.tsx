import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BookOpen, Eye, EyeOff } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import { apiRequest, ApiError } from "../../../lib/api/client";
import { useAuth } from "../../../app/AuthProvider";
import { PhoneArtwork } from "../../marketing/components/PhoneArtwork";
import { ThemeToggle } from "../../../components/ThemeToggle";

const signupSchema = z.object({
  firstName: z.string().trim().min(1, "Enter your first name.").max(64, "Use 64 characters or fewer."),
  lastName: z.string().trim().min(1, "Enter your last name.").max(64, "Use 64 characters or fewer."),
  email: z.email("Enter a valid email address."),
  password: z.string().min(12, "Use at least 12 characters.")
    .regex(/[A-Z]/, "Include an uppercase letter.")
    .regex(/[a-z]/, "Include a lowercase letter.")
    .regex(/[0-9]/, "Include a number.")
    .regex(/[^A-Za-z0-9]/, "Include a symbol."),
});
type SignupValues = z.infer<typeof signupSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<SignupValues>({ resolver: zodResolver(signupSchema) });

  if (user?.authenticated) return <Navigate to="/scholarships" replace />;

  async function submit(values: SignupValues) {
    setBusy(true); setError("");
    try {
      await apiRequest<{ message: string }>("/auth/register", { method: "POST", body: JSON.stringify(values) });
      navigate("/verify-email", { replace: true, state: { email: values.email } });
    } catch (cause) {
      // If the account was persisted but SMTP failed, allow the user to retry on the confirmation screen.
      if (cause instanceof ApiError && cause.status === 503) {
        navigate("/verify-email", { replace: true, state: { email: values.email } });
      } else {
        setError(cause instanceof Error ? cause.message : "Unable to create account.");
      }
    } finally { setBusy(false); }
  }

  return (
    <main id="main-content" className="relative min-h-dvh bg-background text-foreground">
      <ThemeToggle className="absolute right-4 top-4 z-10 sm:right-6 sm:top-6" />
      <div className="mx-auto grid min-h-dvh max-w-6xl items-center px-4 py-10 sm:px-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-8 lg:gap-12 lg:py-12 xl:gap-16">
        <section className="mx-auto w-full max-w-md md:ml-auto md:mr-0">
          <Link to="/" aria-label="ScholarHub home" className="mb-8 flex min-h-10 items-center justify-center gap-3 font-heading text-lg font-semibold text-accent md:justify-start">
            <BookOpen size={24} strokeWidth={1.5} aria-hidden="true" />ScholarHub
          </Link>
          <h1 className="text-center font-heading text-2xl font-semibold tracking-tight sm:text-3xl md:text-left lg:text-4xl">Create your account</h1>
          <p className="mx-auto mt-3 max-w-sm text-center text-sm leading-6 text-muted md:mx-0 md:text-left">Create an account to keep your tracked scholarships and preparation checklists together.</p>
          <form noValidate onSubmit={(event) => void handleSubmit(submit)(event)} className="mt-7 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><Label htmlFor="signup-first" className="mb-2 block text-sm">First name</Label>
                <Input id="signup-first" autoComplete="given-name" className="h-11 sm:h-11" aria-invalid={Boolean(errors.firstName)} aria-describedby={errors.firstName ? "signup-first-error" : undefined} {...register("firstName")} />
                {errors.firstName && <p role="alert" id="signup-first-error" className="mt-2 text-xs text-danger">{errors.firstName.message}</p>}</div>
              <div><Label htmlFor="signup-last" className="mb-2 block text-sm">Last name</Label>
                <Input id="signup-last" autoComplete="family-name" className="h-11 sm:h-11" aria-invalid={Boolean(errors.lastName)} aria-describedby={errors.lastName ? "signup-last-error" : undefined} {...register("lastName")} />
                {errors.lastName && <p role="alert" id="signup-last-error" className="mt-2 text-xs text-danger">{errors.lastName.message}</p>}</div>
            </div>
            <div><Label htmlFor="signup-email" className="mb-2 block text-sm">Email address</Label>
              <Input id="signup-email" type="email" autoComplete="email" className="h-11 sm:h-11" placeholder="you@example.com" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "signup-email-error" : undefined} {...register("email")} />
              {errors.email && <p role="alert" id="signup-email-error" className="mt-2 text-xs text-danger">{errors.email.message}</p>}</div>
            <div><Label htmlFor="signup-password" className="mb-2 block text-sm">Password</Label>
              <div className="relative">
                <Input id="signup-password" type={showPassword ? "text" : "password"} autoComplete="new-password" className="h-11 pr-12 sm:h-11" aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? "signup-password-error" : "signup-password-hint"} {...register("password")} />
                <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute inset-y-1 right-1 flex w-9 items-center justify-center rounded-sm text-muted hover:bg-surface-muted focus-visible:outline-offset-[-2px]" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
                  {showPassword ? <EyeOff size={18} strokeWidth={1.5} aria-hidden="true" /> : <Eye size={18} strokeWidth={1.5} aria-hidden="true" />}
                </button>
              </div>
              {errors.password ? <p id="signup-password-error" role="alert" className="mt-2 text-xs text-danger">{errors.password.message}</p> : <p id="signup-password-hint" className="mt-2 text-xs text-muted">12+ characters, upper and lowercase, number and symbol.</p>}</div>
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <Button disabled={busy} type="submit" className="h-11 w-full text-sm">{busy ? "Creating account…" : "Sign up"}</Button>
          </form>
          <p className="mt-6 text-center text-xs text-muted sm:text-sm">Already have an account? <Link to="/login" className="font-medium text-accent hover:underline">Sign in</Link></p>
        </section>
        <aside className="hidden items-center justify-center md:flex" aria-label="Illustrative scholarship tracking interface">
          <div className="w-full"><PhoneArtwork variant="login" /></div>
        </aside>
      </div>
    </main>
  );
}
