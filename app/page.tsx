"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckIcon, ChevronRightIcon, MonitorIcon, MoonIcon, PlusIcon, SunIcon } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ApiError,
  createOrganization,
  getMe,
  joinOrganization,
  loginAccount,
  registerAccount,
} from "@/lib/api";
import {
  clearUserSession,
  getUserSession,
  orgFromCreate,
  saveOrgSession,
  saveUserSession,
  userFromAuth,
  type StoredUser,
} from "@/lib/session";
import type { Organization, OrganizationSummary } from "@/lib/types";
import { cn } from "cn";
import { useTheme } from "next-themes";

type GuestMode = "signup" | "signin";
type TeamMode = "create" | "join";

export default function HomePage() {
  const router = useRouter();
  const [user, setUser] = useState<StoredUser | null>(null);
  const [ready, setReady] = useState(false);
  const [guestMode, setGuestMode] = useState<GuestMode>("signin");
  const [teamMode, setTeamMode] = useState<TeamMode>("create");
  const [composing, setComposing] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [teamName, setTeamName] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [accessKey, setAccessKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<Organization | null>(null);
  const [teams, setTeams] = useState<OrganizationSummary[]>([]);

  useEffect(() => {
    const stored = getUserSession();
    setUser(stored);
    setReady(true);
    if (!stored) {
      return;
    }
    void getMe(stored.token)
      .then((me) => {
        setTeams(me.organizations ?? []);
        saveUserSession({
          ...stored,
          name: me.name,
          email: me.email,
        });
      })
      .catch((caught) => {
        if (caught instanceof ApiError && caught.status === 401) {
          clearUserSession();
          setUser(null);
        }
      });
  }, []);

  async function onRegister(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const payload = await registerAccount(name.trim(), email.trim(), password);
      const nextUser = userFromAuth(payload);
      saveUserSession(nextUser);
      setUser(nextUser);
      const me = await getMe(nextUser.token);
      setTeams(me.organizations ?? []);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create an account.");
    } finally {
      setSubmitting(false);
    }
  }

  async function onLogin(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const payload = await loginAccount(email.trim(), password);
      const nextUser = userFromAuth(payload);
      saveUserSession(nextUser);
      setUser(nextUser);
      const me = await getMe(nextUser.token);
      setTeams(me.organizations ?? []);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    if (!user) {
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const organization = await createOrganization(user.token, teamName.trim());
      saveOrgSession(orgFromCreate(organization, user.token));
      saveUserSession({ ...user, lastOrganizationId: organization.id });
      setCreated(organization);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create a team.");
    } finally {
      setSubmitting(false);
    }
  }

  async function onJoin(event: React.FormEvent) {
    event.preventDefault();
    if (!user) {
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const organization = await joinOrganization(
        user.token,
        organizationId.trim(),
        accessKey.trim(),
      );
      saveOrgSession({
        ...orgFromCreate(organization, user.token),
        accessKey: accessKey.trim(),
      });
      saveUserSession({ ...user, lastOrganizationId: organization.id });
      router.push(`/o/${organization.id}`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not join that team.");
    } finally {
      setSubmitting(false);
    }
  }

  function signOut() {
    clearUserSession();
    setUser(null);
    setTeams([]);
    setCreated(null);
    setError(null);
  }

  if (!ready) {
    return (
      <div
        className="flex h-dvh items-center justify-center bg-canvas px-4 text-foreground"
        suppressHydrationWarning
      >
        <p className="text-sm text-muted-foreground">Checking session...</p>
      </div>
    );
  }

  if (created && user) {
    return (
      <div className="atmosphere-workspace relative flex h-dvh items-center justify-center overflow-hidden px-4">
        <div className="glass-panel animate-sheet relative z-10 w-full max-w-lg rounded-2xl p-5 sm:p-8">
          <p className="text-xs text-muted-foreground">Team ready</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
            Copy the access key, then invite your team
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Save the access key before you leave this page. ProdTruth stores only a hash.
          </p>
          <div className="mt-6 space-y-4">
            <Credential label="Team ID" value={created.id} />
            <Credential label="Access key" value={created.accessKey ?? ""} />
          </div>
          <Button className="mt-6" onClick={() => router.push(`/o/${created.id}`)}>
            Open team
          </Button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginGate
        mode={guestMode}
        name={name}
        email={email}
        password={password}
        error={error}
        submitting={submitting}
        onNameChange={setName}
        onEmailChange={setEmail}
        onPasswordChange={setPassword}
        onModeChange={(next) => {
          setGuestMode(next);
          setError(null);
        }}
        onRegister={(event) => void onRegister(event)}
        onLogin={(event) => void onLogin(event)}
      />
    );
  }

  const returning = teams.length > 0;

  return (
    <div className="atmosphere-workspace relative flex h-dvh flex-col overflow-hidden text-foreground">
      <ThemeToggle />
      <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-4 py-10">
        <div className="glass-panel animate-sheet w-full max-w-md rounded-2xl p-5 sm:p-8">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{user.email}</p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight">
                {returning ? "Open a team" : "Welcome back"}
              </h1>
            </div>
            <Button variant="ghost" size="xs" onClick={signOut}>
              Sign out
            </Button>
          </div>

          {returning ? (
            <div className="mt-5 overflow-hidden rounded-xl ring-1 ring-hairline">
              {teams.map((org) => (
                <Link
                  key={org.id}
                  href={`/o/${org.id}`}
                  className="flex items-center gap-3 border-b border-hairline px-3 py-3 last:border-b-0 hover:bg-secondary/80"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-xs font-semibold">
                    {org.name.trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{org.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {org.role === "owner" ? "Owner" : "Member"}
                  </span>
                  <ChevronRightIcon className="size-3.5 text-muted-foreground" />
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Create a team, or join with an access key.
            </p>
          )}

          {returning && !composing ? (
            <div className="mt-3 flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setTeamMode("create");
                  setComposing(true);
                  setError(null);
                }}
              >
                <PlusIcon className="size-3.5" />
                New team
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setTeamMode("join");
                  setComposing(true);
                  setError(null);
                }}
              >
                Join
              </Button>
            </div>
          ) : (
            <div className="mt-5">
              <div className="mb-3 flex items-center gap-3 text-sm">
                <button
                  type="button"
                  className={cn(
                    "pb-1",
                    teamMode === "create"
                      ? "border-b border-foreground font-medium text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                  onClick={() => setTeamMode("create")}
                >
                  New team
                </button>
                <button
                  type="button"
                  className={cn(
                    "pb-1",
                    teamMode === "join"
                      ? "border-b border-foreground font-medium text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                  onClick={() => setTeamMode("join")}
                >
                  Join
                </button>
                {returning ? (
                  <button
                    type="button"
                    className="ml-auto text-xs text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      setComposing(false);
                      setError(null);
                    }}
                  >
                    Cancel
                  </button>
                ) : null}
              </div>
              {teamMode === "create" ? (
                <form onSubmit={(event) => void onCreate(event)} className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">Team name</label>
                    <Input
                      value={teamName}
                      onChange={(event) => setTeamName(event.target.value)}
                      placeholder="Acme"
                      required
                      maxLength={64}
                    />
                  </div>
                  {error ? <FormError message={error} /> : null}
                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting ? "Creating..." : "Create team"}
                  </Button>
                </form>
              ) : (
                <form onSubmit={(event) => void onJoin(event)} className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">Team ID</label>
                    <Input
                      value={organizationId}
                      onChange={(event) => setOrganizationId(event.target.value)}
                      required
                      className="font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">Access key</label>
                    <Input
                      value={accessKey}
                      onChange={(event) => setAccessKey(event.target.value)}
                      type="password"
                      autoComplete="off"
                      required
                      className="font-mono"
                    />
                  </div>
                  {error ? <FormError message={error} /> : null}
                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting ? "Joining..." : "Join team"}
                  </Button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function LoginGate({
  mode,
  name,
  email,
  password,
  error,
  submitting,
  onNameChange,
  onEmailChange,
  onPasswordChange,
  onModeChange,
  onRegister,
  onLogin,
}: {
  mode: GuestMode;
  name: string;
  email: string;
  password: string;
  error: string | null;
  submitting: boolean;
  onNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onModeChange: (mode: GuestMode) => void;
  onRegister: (event: React.FormEvent) => void;
  onLogin: (event: React.FormEvent) => void;
}) {
  return (
    <div className="relative flex h-dvh overflow-hidden bg-canvas text-foreground">
      <ThemeToggle />
      <aside className="relative hidden w-[42%] flex-col justify-between overflow-hidden border-r border-hairline bg-background px-10 py-12 lg:flex">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, var(--atmosphere-from) 0%, var(--atmosphere-mid) 40%, var(--atmosphere-to) 70%)",
          }}
          aria-hidden="true"
        />
        <div className="atmosphere-grain pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative">
          <p className="text-sm font-medium text-muted-foreground">ProdTruth</p>
          <h1 className="mt-6 max-w-sm text-4xl font-semibold tracking-tight text-foreground">
            The simple companion for prod.
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Watch health and logs, probe a URL you own, and get a ping when you are away.
          </p>
        </div>
        <p className="relative font-mono text-[11px] text-muted-foreground/80">
          One email across every team you join. Projects stay assigned per person.
        </p>
      </aside>

      <main className="atmosphere-workspace relative flex flex-1 items-center justify-center overflow-y-auto px-4 py-10">
        <div className="glass-panel animate-sheet relative z-10 w-full max-w-md min-w-0 rounded-2xl p-5 sm:p-8">
          <p className="text-xs text-muted-foreground lg:hidden">ProdTruth</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
            {mode === "signin" ? "Sign in" : "Create account"}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {mode === "signin"
              ? "Sign in to open your teams and projects."
              : "Use one email across every team you join."}
          </p>
          <form
            className="mt-5 space-y-4"
            onSubmit={mode === "signin" ? onLogin : onRegister}
          >
            {mode === "signup" ? (
              <div className="space-y-1.5">
                <label htmlFor="name" className="text-xs font-medium text-muted-foreground">
                  Name
                </label>
                <Input
                  id="name"
                  value={name}
                  onChange={(event) => onNameChange(event.target.value)}
                  autoComplete="name"
                  required
                  maxLength={64}
                />
              </div>
            ) : null}
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-medium text-muted-foreground">
                Email
              </label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(event) => onEmailChange(event.target.value)}
                autoComplete="email"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="password" className="text-xs font-medium text-muted-foreground">
                Password
              </label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(event) => onPasswordChange(event.target.value)}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                required
                minLength={8}
              />
            </div>
            {error ? <FormError message={error} /> : null}
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting
                ? mode === "signin"
                  ? "Signing in..."
                  : "Creating..."
                : mode === "signin"
                  ? "Sign in"
                  : "Create account"}
            </Button>
          </form>
          <p className="mt-4 text-sm text-muted-foreground">
            {mode === "signin" ? "Need an account?" : "Already have an account?"}{" "}
            <button
              type="button"
              className="font-medium text-foreground underline-offset-4 hover:underline"
              onClick={() => onModeChange(mode === "signin" ? "signup" : "signin")}
            >
              {mode === "signin" ? "Create one" : "Sign in"}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}

function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className="absolute top-4 right-4 z-30">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-full bg-card/50 text-muted-foreground backdrop-blur-md hover:text-foreground"
            aria-label="Color theme"
            title="Color theme"
          >
            {!mounted ? (
              <MonitorIcon aria-hidden="true" />
            ) : resolvedTheme === "dark" ? (
              <MoonIcon aria-hidden="true" />
            ) : (
              <SunIcon aria-hidden="true" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-40">
          <DropdownMenuLabel>Theme</DropdownMenuLabel>
          {(
            [
              { id: "system", label: "System", icon: MonitorIcon },
              { id: "light", label: "Light", icon: SunIcon },
              { id: "dark", label: "Dark", icon: MoonIcon },
            ] as const
          ).map((opt) => (
            <DropdownMenuItem
              key={opt.id}
              onClick={() => setTheme(opt.id)}
              className={cn(theme === opt.id && "bg-secondary")}
            >
              <opt.icon aria-hidden="true" />
              <span className="flex-1">{opt.label}</span>
              {theme === opt.id ? <CheckIcon className="size-3.5" /> : null}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function FormError({ message }: { message: string }) {
  return (
    <p
      className="rounded-md border border-destructive/30 bg-status-critical px-3 py-2 text-sm text-status-critical-fg"
      role="alert"
    >
      {message}
    </p>
  );
}

function Credential({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-well px-3 py-3 ring-1 ring-hairline">
      <div className="mb-1 flex items-center justify-between gap-3">
        <p className="text-[11px] tracking-wide text-muted-foreground uppercase">{label}</p>
        <CopyButton value={value} />
      </div>
      <p className="break-all font-mono text-sm">{value}</p>
    </div>
  );
}
