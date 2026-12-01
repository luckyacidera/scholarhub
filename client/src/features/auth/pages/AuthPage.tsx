import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BookOpen, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "../../../components/ui/button";
import { Label } from "../../../components/ui/label";
import { Input } from "../../../components/ui/input";
import { apiRequest } from "../../../lib/api/client";
import { useAuth } from "../../../app/AuthProvider";
import { PhoneArtwork } from "../../marketing/components/PhoneArtwork";
import { ThemeToggle } from "../../../components/ThemeToggle";

const loginSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
  rememberMe: z.boolean(),
});
type LoginValues = z.infer<typeof loginSchema>;

export function AuthPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const requested = params.get("returnTo");
  const destination = requested?.startsWith("/") && !requested.startsWith("//") && !requested.includes("\\") ? requested : "/home";
  const { user, refresh } = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", rememberMe: false },
  });

  if (user?.authenticated) return <Navigate to={destination} replace />;

  async function submit(values: LoginValues) {
    setBusy(true); setError("");
    try {
      await apiRequest<{ message: string }>("/auth/login", {
        method: "POST", body: JSON.stringify(values),
      });
      await refresh();
      navigate(destination, { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to sign in.");
    } finally { setBusy(false); }
  }

  return (
    <main id="main-content" className="relative min-h-dvh bg-background text-foreground">
      <ThemeToggle className="absolute right-4 top-4 z-10 sm:right-6 sm:top-6" />
      <div className="mx-auto grid min-h-dvh max-w-6xl items-center px-4 py-10 sm:px-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-8 lg:gap-12 lg:py-12 xl:gap-16">
        <section className="mx-auto w-full max-w-md md:ml-auto md:mr-0">
          <Link to="/" className="mb-8 flex min-h-10 items-center justify-center gap-3 font-heading text-lg font-semibold text-accent md:justify-start" aria-label="ScholarHub home">
            <BookOpen size={24} strokeWidth={1.5} aria-hidden="true" />ScholarHub
          </Link>
          <h1 className="text-center font-heading text-2xl font-semibold tracking-tight sm:text-3xl md:text-left lg:text-4xl">Welcome back</h1>
          <p className="mx-auto mt-3 max-w-sm text-center text-sm leading-6 text-muted md:mx-0 md:text-left lg:text-base lg:leading-7">
            Sign in to continue tracking scholarships and managing your application checklists.
          </p>
          <form className="mt-7 space-y-5" noValidate onSubmit={(event) => void handleSubmit(submit)(event)}>
            <div>
              <Label htmlFor="login-email" className="mb-2 block text-sm font-medium">Email address</Label>
              <div className="relative">
                <Mail size={18} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
                <Input id="login-email" type="email" autoComplete="email" className="h-11 pl-10 sm:h-11" placeholder="you@example.com"
                  aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "login-email-error" : undefined} {...register("email")} />
              </div>
              {errors.email && <p id="login-email-error" className="mt-2 text-xs text-danger" role="alert">{errors.email.message}</p>}
            </div>
            <div>
              <Label htmlFor="login-password" className="mb-2 block text-sm font-medium">Password</Label>
              <div className="relative">
                <LockKeyhole size={18} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
                <Input id="login-password" type={showPassword ? "text" : "password"} autoComplete="current-password" className="h-11 pl-10 pr-12 sm:h-11" placeholder="Enter your password"
                  aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? "login-password-error" : undefined} {...register("password")} />
                <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute inset-y-1 right-1 flex w-9 items-center justify-center rounded-sm text-muted hover:bg-surface-muted focus-visible:outline-offset-[-2px]" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
                  {showPassword ? <EyeOff size={18} strokeWidth={1.5} aria-hidden="true" /> : <Eye size={18} strokeWidth={1.5} aria-hidden="true" />}
                </button>
              </div>
              {errors.password && <p id="login-password-error" className="mt-2 text-xs text-danger" role="alert">{errors.password.message}</p>}
            </div>
            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex min-h-10 items-center gap-3 text-xs sm:text-sm"><input type="checkbox" className="size-4 accent-accent" {...register("rememberMe")} />Remember me</label>
              <Link to="/forgot-password" className="inline-flex min-h-10 items-center text-xs font-medium text-accent hover:underline sm:text-sm">Forgot password?</Link>
            </div>
            {error && <p className="text-sm text-danger" role="alert">{error}</p>}
            <Button disabled={busy} type="submit" className="h-11 w-full text-sm">{busy ? "Signing in…" : "Sign in"}</Button>
          </form>
          <p className="mt-6 text-center text-xs text-muted sm:text-sm">New to ScholarHub? <Link className="font-medium text-accent hover:underline" to="/register">Create an account</Link></p>
        </section>
        <aside className="hidden items-center justify-center md:flex" aria-label="Illustrative tracked scholarship preview">
          <div className="w-full"><PhoneArtwork variant="login" /></div>
        </aside>
      </div>
    </main>
  );
}
