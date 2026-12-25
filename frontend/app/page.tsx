import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  BookOpenCheck,
  CalendarCheck,
  CheckCheck,
  Clock,
  FileText,
  Megaphone,
  Quote,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { cookies } from "next/headers";

const features = [
  {
    icon: CalendarCheck,
    title: "Attendance parents can see",
    text: "Mark the class in one tap. Parents get an alert the same minute, not after a phone call.",
    span: "sm:col-span-2",
  },
  {
    icon: BellRing,
    title: "Instant alerts",
    text: "Present, absent, homework, holiday — everyone who needs to know, knows.",
  },
  {
    icon: BookOpenCheck,
    title: "Homework with reminders",
    text: "Post homework with a worksheet photo. Students get a nudge the day before it's due.",
  },
  {
    icon: Megaphone,
    title: "Holiday & class notices",
    text: "Tomorrow is a holiday? Everyone knows tonight, by email and in the app.",
    span: "sm:col-span-2",
  },
  {
    icon: ShieldCheck,
    title: "Private by design",
    text: "You add the student, they get a private link. Pause them and they're logged out at once.",
  },
  {
    icon: FileText,
    title: "One place for everything",
    text: "Attendance, homework, notices and students — no more juggling WhatsApp chats and registers.",
  },
];

const steps = [
  {
    icon: Users,
    title: "Create your tuition",
    text: "Sign up in a minute. Add your batches and timings.",
  },
  {
    icon: CheckCheck,
    title: "Invite students & parents",
    text: "They get a private email link — no passwords to explain.",
  },
  {
    icon: BellRing,
    title: "Teach. We handle the updates.",
    text: "Mark attendance once. Parents and students stay in the loop automatically.",
  },
];

const testimonials = [
  {
    quote:
      "Parents used to call me after every class to ask if their child came. Now they just open the app.",
    name: "Meena Sharma",
    role: "Runs a Class 9–12 tuition, Indore",
  },
  {
    quote:
      "Homework reminders cut my 'sir, what was the homework?' messages by half.",
    name: "Rohit Verma",
    role: "Science tutor, 40+ students",
  },
];

function AttendanceMockup() {
  const rows = [
    {
      name: "Aarav Singh",
      status: "Present",
      tone: "bg-highlight text-foreground",
    },
    {
      name: "Diya Patel",
      status: "Present",
      tone: "bg-highlight text-foreground",
    },
    {
      name: "Kabir Jain",
      status: "Late",
      tone: "bg-secondary text-secondary-foreground",
    },
    {
      name: "Ananya Gupta",
      status: "Absent",
      tone: "bg-muted text-muted-foreground",
    },
  ];
  return (
    <div className="relative">
      {/* glow behind the card */}
      <div
        className="absolute -inset-6 rounded-3xl bg-primary/10 blur-2xl"
        aria-hidden
      />
      <div className="relative overflow-hidden rounded-xl border bg-card shadow-2xl">
        {/* window chrome */}
        <div className="flex items-center gap-1.5 border-b bg-muted/50 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-destructive/60" />
          <span className="h-2.5 w-2.5 rounded-full bg-highlight" />
          <span className="h-2.5 w-2.5 rounded-full bg-primary/50" />
          <span className="ml-3 text-xs text-muted-foreground">
            Class 10 Maths · 5:00 PM
          </span>
        </div>
        <div className="divide-y">
          {rows.map((row) => (
            <div
              key={row.name}
              className="flex items-center justify-between px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                  {row.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </span>
                <span className="text-sm font-medium">{row.name}</span>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${row.tone}`}
              >
                {row.status}
              </span>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 border-t bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
          <BellRing className="h-3.5 w-3.5 text-primary" />
          Parents notified · just now
        </div>
      </div>
      {/* floating homework chip */}
      <div className="absolute -bottom-5 -right-3 flex items-center gap-2 rounded-lg border bg-card px-3 py-2 shadow-lg sm:-right-6">
        <BookOpenCheck className="h-4 w-4 text-primary" />
        <div className="text-xs">
          <p className="font-medium">Homework posted</p>
          <p className="text-muted-foreground">Chapter 4 exercises</p>
        </div>
      </div>
    </div>
  );
}

export default async function Home() {
  const cookieStore = await cookies();
  const isLoggedIn = cookieStore.has("accessToken");
  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Logo />
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#features" className="hover:text-foreground">
              Features
            </a>
            <a href="#how" className="hover:text-foreground">
              How it works
            </a>
            <a href="#stories" className="hover:text-foreground">
              Stories
            </a>
          </nav>
          {isLoggedIn ? (
            <Button asChild>
              <Link href="/dashboard">Dashboard</Link>
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button asChild variant="ghost">
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild>
                <Link href="/signup">Start for free</Link>
              </Button>
            </div>
          )}
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
          aria-hidden
        />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-16 lg:grid-cols-2 lg:pb-28 lg:pt-24">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Built for local tuitions
            </span>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              Parents should never have to call and ask{" "}
              <span className="relative whitespace-nowrap text-primary">
                &ldquo;did they come?&rdquo;
                <svg
                  className="absolute -bottom-1 left-0 w-full text-highlight"
                  viewBox="0 0 200 8"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden
                >
                  <path
                    d="M2 6C60 2 140 2 198 5"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground">
              TutorTrack gives tuition teachers attendance, homework and holiday
              notices in one place — and tells parents and students the moment
              something changes.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/signup">
                  Set up your tuition <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/login">I am a parent or student</Link>
              </Button>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-2">
                <CheckCheck className="h-4 w-4 text-primary" /> Free to start
              </span>
              <span className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" /> Setup in minutes
              </span>
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" /> No app install
              </span>
            </div>
          </div>
          <AttendanceMockup />
        </div>
      </section>

      {/* Stats strip */}
      <section className="border-y bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-5 py-10 text-center lg:grid-cols-4">
          {[
            { value: "1-tap", label: "attendance marking" },
            { value: "<1 min", label: "parent alert time" },
            { value: "100%", label: "of parents informed" },
            { value: "0", label: "missed WhatsApp messages" },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="font-serif text-3xl font-semibold text-primary">
                {stat.value}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features bento */}
      <section id="features" className="mx-auto max-w-6xl px-5 py-20">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-semibold sm:text-4xl">
            Everything your tuition runs on. In one app.
          </h2>
          <p className="mt-3 text-muted-foreground">
            Stop juggling registers, WhatsApp groups and sticky notes.
            TutorTrack keeps teachers, students and parents in sync —
            automatically.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className={`group rounded-xl border bg-card p-6 transition-shadow hover:shadow-md ${feature.span ?? ""}`}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <feature.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {feature.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-y bg-secondary/40">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="text-center text-3xl font-semibold sm:text-4xl">
            Up and running before your next class
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-muted-foreground">
            Three steps, no technical knowledge needed. If you can use WhatsApp,
            you can use TutorTrack.
          </p>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {steps.map((step, i) => (
              <div key={step.title} className="relative text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground">
                  {i + 1}
                </span>
                <step.icon className="mx-auto mt-4 h-6 w-6 text-primary" />
                <h3 className="mt-3 text-lg font-semibold">{step.title}</h3>
                <p className="mx-auto mt-1.5 max-w-xs text-sm text-muted-foreground">
                  {step.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="stories" className="mx-auto max-w-6xl px-5 py-20">
        <div className="grid gap-6 md:grid-cols-2">
          {testimonials.map((t) => (
            <figure
              key={t.name}
              className="flex flex-col rounded-xl border bg-card p-8"
            >
              <Quote className="h-6 w-6 text-highlight" />
              <blockquote className="mt-4 flex-1 text-lg leading-relaxed">
                {t.quote}
              </blockquote>
              <figcaption className="mt-6 border-t pt-4">
                <p className="font-medium">{t.name}</p>
                <p className="text-sm text-muted-foreground">{t.role}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* CTA banner */}
      <section className="mx-auto max-w-6xl px-5 pb-24">
        <div className="relative overflow-hidden rounded-2xl bg-primary px-6 py-14 text-center text-primary-foreground sm:px-12">
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-highlight/30 blur-2xl"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-white/10 blur-2xl"
            aria-hidden
          />
          <h2 className="relative text-3xl font-semibold sm:text-4xl">
            Give your parents their evenings back.
          </h2>
          <p className="relative mx-auto mt-3 max-w-md text-primary-foreground/80">
            Join the tuitions already running attendance, homework and notices
            on TutorTrack.
          </p>
          <Button
            asChild
            size="lg"
            variant="secondary"
            className="relative mt-8"
          >
            <Link href="/signup">Create your free account</Link>
          </Button>
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-sm text-muted-foreground sm:flex-row">
          <Logo />
          <p>TutorTrack. Built for local tuitions.</p>
        </div>
      </footer>
    </div>
  );
}
