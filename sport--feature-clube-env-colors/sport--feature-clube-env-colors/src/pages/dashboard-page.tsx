import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  CalendarDays,
  ChevronRight,
  Clock,
  MapPin,
  MessageCircle,
  Paperclip,
  Pin,
  Swords,
  ThumbsUp,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useSessionStore } from "@/app/store";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/page-loader";
import { StatCard } from "@/components/ui/stat-card";
import { DataTable } from "@/components/ui/table";
import { contactsService } from "@/services/contacts.service";
import { matchesService } from "@/services/matches.service";
import { calendarService } from "@/services/calendar.service";
import { postsService } from "@/services/posts.service";
import { profileService } from "@/services/profile.service";
import { AppBrandLogo } from "@/components/layout/app-brand-logo";
import { usePageTitle } from "@/hooks/use-page-title";
import type { MatchRecord } from "@/services/api/swagger-contract";
import type { CalendarEventRecord } from "@/services/api/swagger-contract";

const formatPostDate = (value: string | null) => {
  if (!value) return "Not published";
  return new Date(value).toLocaleDateString();
};

const formatMatchDate = (value: string | null | undefined) => {
  if (!value) return null;
  const d = new Date(value);
  const matchDay = new Date(d.toDateString()).getTime();
  const todayDay = new Date(new Date().toDateString()).getTime();
  return {
    day: d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
    time: d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
    daysUntil: Math.round((matchDay - todayDay) / 86400000),
  };
};

const formatEventDate = (value: string | null | undefined) => {
  if (!value) return null;
  const d = new Date(value);
  return {
    day: d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
    time: d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
  };
};

const EVENT_TYPE_STYLES: Record<string, { bg: string; text: string; dot: string }> = {
  Game:     { bg: "bg-blue-50",   text: "text-blue-700",   dot: "bg-blue-500" },
  Practice: { bg: "bg-emerald-50",text: "text-emerald-700",dot: "bg-emerald-500" },
  Meeting:  { bg: "bg-purple-50", text: "text-purple-700", dot: "bg-purple-500" },
  Camp:     { bg: "bg-orange-50", text: "text-orange-700", dot: "bg-orange-500" },
  Cup:      { bg: "bg-yellow-50", text: "text-yellow-700", dot: "bg-yellow-500" },
  Other:    { bg: "bg-gray-100",  text: "text-gray-600",   dot: "bg-gray-400" },
};

const getEventTypeStyle = (type: string | null | undefined) =>
  EVENT_TYPE_STYLES[type ?? ""] ?? EVENT_TYPE_STYLES.Other;

// ─── Match fixture card ────────────────────────────────────────────────────────

const MatchFixtureCard = ({ match, onClick }: { match: MatchRecord; onClick: () => void }) => {
  const homeTeamName = (match.homeTeam as { name?: string } | null)?.name ?? "Home Team";
  const awayTeamName = match.isExternalOpponent
    ? (match.externalOpponentName ?? "Opponent")
    : (match.awayTeam as { name?: string } | null)?.name ?? "Away Team";
  const dateInfo = formatMatchDate(match.scheduledAtUtc);

  const urgencyBadge =
    dateInfo && dateInfo.daysUntil === 0
      ? { label: "Today", className: "bg-red-500 text-white" }
      : dateInfo && dateInfo.daysUntil === 1
      ? { label: "Tomorrow", className: "bg-orange-500 text-white" }
      : dateInfo && dateInfo.daysUntil <= 7
      ? { label: `In ${dateInfo.daysUntil}d`, className: "bg-blue-500 text-white" }
      : null;

  return (
    <button
      onClick={onClick}
      className="group relative flex min-w-[280px] flex-col gap-3 overflow-hidden rounded-2xl border border-[#e8edf8] bg-white p-5 text-left transition-all hover:border-[#c0cceb] hover:shadow-lg hover:shadow-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      {/* top accent */}
      <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[#3b82f6] via-[#6366f1] to-[#8b5cf6]" />

      {/* urgency badge */}
      {urgencyBadge && (
        <span className={`absolute right-4 top-3 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide ${urgencyBadge.className}`}>
          {urgencyBadge.label}
        </span>
      )}

      {/* teams row */}
      <div className="flex items-center gap-3">
        {/* home team */}
        <div className="flex flex-1 flex-col items-center gap-1.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f0f4ff]">
            <Trophy size={18} className="text-[#3b82f6]" />
          </div>
          <span className="max-w-[90px] truncate text-center text-[12px] font-semibold text-[#1e2f52]">
            {homeTeamName}
          </span>
        </div>

        {/* vs separator */}
        <div className="flex flex-col items-center gap-0.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f8f9ff] text-[10px] font-black text-[#94a3b8]">
            VS
          </span>
        </div>

        {/* away team */}
        <div className="flex flex-1 flex-col items-center gap-1.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff4f0]">
            <Swords size={18} className="text-[#f97316]" />
          </div>
          <span className="max-w-[90px] truncate text-center text-[12px] font-semibold text-[#1e2f52]">
            {awayTeamName}
          </span>
        </div>
      </div>

      {/* date & location */}
      <div className="space-y-1 border-t border-[#f0f4ff] pt-3">
        {dateInfo && (
          <div className="flex items-center gap-1.5 text-[11px] text-[#64748b]">
            <Clock size={11} className="shrink-0 text-[#94a3b8]" />
            <span>{dateInfo.day} · {dateInfo.time}</span>
          </div>
        )}
        {match.location && (
          <div className="flex items-center gap-1.5 text-[11px] text-[#64748b]">
            <MapPin size={11} className="shrink-0 text-[#94a3b8]" />
            <span className="truncate">{match.location}</span>
          </div>
        )}
      </div>

      {/* hover arrow */}
      <ChevronRight
        size={14}
        className="absolute bottom-4 right-4 text-[#cbd5e1] transition-transform group-hover:translate-x-0.5 group-hover:text-[#3b82f6]"
      />
    </button>
  );
};

// ─── Event row ────────────────────────────────────────────────────────────────

const EventRow = ({ event, onClick }: { event: CalendarEventRecord; onClick: () => void }) => {
  const dateInfo = formatEventDate(event.startsAtUtc);
  const typeStyle = getEventTypeStyle(event.eventType);

  return (
    <button
      onClick={onClick}
      className="group flex w-full items-center gap-4 rounded-xl border border-transparent px-3 py-3 text-left transition-all hover:border-[#e8edf8] hover:bg-[#fafcff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      {/* date column */}
      <div className="flex w-12 shrink-0 flex-col items-center rounded-xl bg-[#f8faff] py-2">
        {dateInfo ? (
          <>
            <span className="text-[10px] font-medium uppercase text-[#94a3b8]">
              {dateInfo.day.split(" ")[0]}
            </span>
            <span className="text-lg font-bold leading-none text-[#1e2f52]">
              {dateInfo.day.split(" ")[2]}
            </span>
            <span className="text-[10px] text-[#94a3b8]">
              {dateInfo.day.split(" ")[1]}
            </span>
          </>
        ) : (
          <span className="text-[10px] text-[#94a3b8]">—</span>
        )}
      </div>

      {/* content */}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${typeStyle.bg} ${typeStyle.text}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${typeStyle.dot}`} />
            {event.eventType ?? "Event"}
          </span>
        </div>
        <p className="mt-0.5 truncate text-sm font-medium text-[#1e2f52]">
          {event.title ?? "Untitled event"}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#64748b]">
          {dateInfo && <span>{dateInfo.time}</span>}
          {event.location && (
            <span className="flex items-center gap-1">
              <MapPin size={10} className="text-[#94a3b8]" />
              {event.location}
            </span>
          )}
        </div>
      </div>

      <ChevronRight
        size={14}
        className="shrink-0 text-[#cbd5e1] transition-transform group-hover:translate-x-0.5 group-hover:text-[#3b82f6]"
      />
    </button>
  );
};

export const DashboardPage = () => {
  usePageTitle("Dashboard");
  const navigate = useNavigate();
  const selectedClubId = useSessionStore((state) => state.selectedClubId);

  const contactsQuery = useQuery({
    queryKey: ["dashboard", "contacts", selectedClubId],
    queryFn: () => contactsService.getContacts(selectedClubId!),
    enabled: Boolean(selectedClubId),
  });
  const postsQuery = useQuery({
    queryKey: ["dashboard", "posts-wall", selectedClubId],
    queryFn: () => postsService.getClubPosts({ clubId: selectedClubId!, page: 1, pageSize: 5 }),
    enabled: Boolean(selectedClubId),
  });
  const matchesQuery = useQuery({
    queryKey: ["matches", "list", selectedClubId],
    queryFn: () => matchesService.getMatches(),
    enabled: Boolean(selectedClubId),
  });
  const eventsQuery = useQuery({
    queryKey: ["calendar", "events", selectedClubId],
    queryFn: () => calendarService.getEvents(selectedClubId!),
    enabled: Boolean(selectedClubId),
  });

  const profileQuery = useQuery({
    queryKey: ["profile", "me"],
    queryFn: profileService.getProfile,
  });

  const userName = profileQuery.data?.data.userName ?? "there";

  const rows =
    contactsQuery.data?.data.items.slice(0, 5).map((contact) => ({
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
    })) ?? [];
  const wallPosts = postsQuery.data?.data.items ?? [];
  const stickyPostsCount = wallPosts.filter((post) => post.isSticky).length;
  const highlightedPost = wallPosts.find((post) => post.isSticky) ?? wallPosts[0];
  const secondaryPosts =
    highlightedPost === undefined ? [] : wallPosts.filter((post) => post.id !== highlightedPost.id).slice(0, 4);

  const nowMs = Date.now();
  const startOfTodayMs = new Date(new Date().toDateString()).getTime();
  const thirtyDaysMs = startOfTodayMs + 30 * 24 * 60 * 60 * 1000;

  const upcomingMatches = (matchesQuery.data?.data ?? [])
    .filter((m) => {
      if (!m.scheduledAtUtc) return false;
      const t = new Date(m.scheduledAtUtc).getTime();
      return t >= startOfTodayMs;
    })
    .sort((a, b) => new Date(a.scheduledAtUtc!).getTime() - new Date(b.scheduledAtUtc!).getTime())
    .slice(0, 6);

  const upcomingEvents = (eventsQuery.data?.data ?? [])
    .filter((e) => {
      if (!e.startsAtUtc) return false;
      const t = new Date(e.startsAtUtc).getTime();
      return t >= startOfTodayMs && t <= thirtyDaysMs;
    })
    .sort((a, b) => new Date(a.startsAtUtc!).getTime() - new Date(b.startsAtUtc!).getTime())
    .slice(0, 6);

  const showMatchesSection =
    selectedClubId && !matchesQuery.isLoading && !matchesQuery.isError && upcomingMatches.length > 0;
  const showEventsSection =
    selectedClubId && !eventsQuery.isLoading && !eventsQuery.isError && upcomingEvents.length > 0;

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <section className="relative overflow-hidden rounded-2xl text-white" style={{ minHeight: 200 }}>
        {/* Gradient background */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#060f1e] via-[#0b1f3a] to-[#0d2f5c]" />

        {/* Decorative glowing orbs */}
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#1d4ed8]/25 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/2 h-48 w-64 -translate-x-1/2 rounded-full bg-[#3b82f6]/15 blur-3xl pointer-events-none" />
        <div className="absolute -left-10 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full bg-[#6366f1]/20 blur-2xl pointer-events-none" />

        {/* Subtle grid overlay */}
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage: "linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        <div className="relative px-8 py-8">
          <div className="flex flex-wrap items-center justify-between gap-6">
            {/* Left: greeting + actions */}
            <div>
              {/* Live status badge */}
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium text-white/60 backdrop-blur-sm">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                {today}
              </div>

              <h1 className="text-3xl font-bold tracking-tight">
                Welcome back,{" "}
                <span className="bg-gradient-to-r from-[#f87171] to-[#ef4444] bg-clip-text text-transparent">
                  {userName}
                </span>{" "}
                👋
              </h1>
              <p className="mt-2 max-w-md text-sm text-white/45">
                Here's what's happening across your sports platform today. Everything looks great.
              </p>

              {/* Quick actions */}
              <div className="mt-5 flex flex-wrap gap-2">
                <Link to="/posts">
                  <button className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/8 px-4 py-2 text-xs font-medium text-white/80 backdrop-blur-sm transition hover:bg-white/15 hover:text-white">
                    <Zap size={13} />
                    View Posts
                  </button>
                </Link>
              </div>
            </div>

            {/* Right: logo + inline mini-stats */}
            <div className="flex flex-col items-end gap-4">
              <AppBrandLogo className="opacity-80" />
              <div className="flex flex-wrap justify-end gap-2">
                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#3b82f6]/20">
                    <Users size={15} className="text-[#60a5fa]" />
                  </div>
                  <div>
                    <p className="text-[11px] text-white/40">Teams</p>
                    <p className="text-lg font-bold leading-tight text-white">26</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#8b5cf6]/20">
                    <CalendarDays size={15} className="text-[#a78bfa]" />
                  </div>
                  <div>
                    <p className="text-[11px] text-white/40">Fixtures</p>
                    <p className="text-lg font-bold leading-tight text-white">48</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#10b981]/20">
                    <Bell size={15} className="text-[#34d399]" />
                  </div>
                  <div>
                    <p className="text-[11px] text-white/40">Messages</p>
                    <p className="text-lg font-bold leading-tight text-white">87</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stat cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Active Teams" value="26" delta="+12%" />
        <StatCard title="Upcoming Fixtures" value="48" delta="+4%" />
        <StatCard title="Unread Messages" value="87" delta="+22%" />
        <StatCard title="Member Satisfaction" value="94%" delta="+6%" />
      </section>

      {/* ── Upcoming Matches ────────────────────────────────────────────────── */}
      {showMatchesSection && (
        <section className="rounded-2xl border border-[#dce3f2] bg-white p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--color-tertiary)]">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#3b82f6] to-[#6366f1]">
                  <Trophy size={14} className="text-white" />
                </span>
                Upcoming Matches
              </h2>
              <p className="mt-0.5 text-sm text-[#63718d]">
                {upcomingMatches.length} fixture{upcomingMatches.length !== 1 ? "s" : ""} scheduled ahead
              </p>
            </div>
            <Link to="/matches">
              <Button variant="outline" className="gap-1.5 text-sm">
                View all <ChevronRight size={14} />
              </Button>
            </Link>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-[#e2e8f0]">
            {upcomingMatches.map((match) => (
              <MatchFixtureCard
                key={match.id}
                match={match}
                onClick={() => navigate("/matches")}
              />
            ))}
          </div>
        </section>
      )}

      {/* ── Upcoming Events ─────────────────────────────────────────────────── */}
      {showEventsSection && (
        <section className="rounded-2xl border border-[#dce3f2] bg-white p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--color-tertiary)]">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#8b5cf6] to-[#a78bfa]">
                  <CalendarDays size={14} className="text-white" />
                </span>
                Upcoming Events
              </h2>
              <p className="mt-0.5 text-sm text-[#63718d]">
                {upcomingEvents.length} event{upcomingEvents.length !== 1 ? "s" : ""} in the next 30 days
              </p>
            </div>
            <Link to="/calendar">
              <Button variant="outline" className="gap-1.5 text-sm">
                View calendar <ChevronRight size={14} />
              </Button>
            </Link>
          </div>

          <div className="divide-y divide-[#f1f5f9]">
            {upcomingEvents.map((event) => (
              <EventRow
                key={event.id}
                event={event}
                onClick={() => navigate("/calendar")}
              />
            ))}
          </div>
        </section>
      )}

      {/* Recent contacts */}
      <section className="rounded-2xl border border-[#dce3f2] bg-white p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[var(--color-tertiary)]">Posts wall</h2>
            <p className="text-sm text-[#63718d]">Latest posts from your currently selected club.</p>
          </div>
          <Link to="/posts">
            <Button variant="outline">View all posts</Button>
          </Link>
        </div>

        {!selectedClubId ? (
          <EmptyState title="Select club first" description="Choose a club from the sidebar to load posts wall." />
        ) : null}
        {selectedClubId && postsQuery.isLoading ? <PageLoader label="Loading posts wall..." /> : null}
        {selectedClubId && postsQuery.isError ? (
          <EmptyState title="No posts yet" description="This club has no published posts yet." />
        ) : null}
        {selectedClubId && !postsQuery.isLoading && !postsQuery.isError && (postsQuery.data?.data.items.length ?? 0) === 0 ? (
          <EmptyState title="No posts yet" description="This club has no published posts yet." />
        ) : null}
        {selectedClubId && !postsQuery.isLoading && !postsQuery.isError && (postsQuery.data?.data.items.length ?? 0) > 0 ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[#e8edf8] bg-[#fafcff] p-3">
                <p className="text-xs text-[#8b98b6]">Loaded posts</p>
                <p className="mt-1 text-lg font-semibold text-[var(--color-tertiary)]">{wallPosts.length}</p>
              </div>
              <div className="rounded-xl border border-[#e8edf8] bg-[#fafcff] p-3">
                <p className="text-xs text-[#8b98b6]">Sticky posts</p>
                <p className="mt-1 text-lg font-semibold text-[var(--color-tertiary)]">{stickyPostsCount}</p>
              </div>
              <div className="rounded-xl border border-[#e8edf8] bg-[#fafcff] p-3">
                <p className="text-xs text-[#8b98b6]">Comments enabled</p>
                <p className="mt-1 text-lg font-semibold text-[var(--color-tertiary)]">
                  {wallPosts.filter((post) => post.commentsEnabled).length}
                </p>
              </div>
            </div>

            {highlightedPost ? (
              <article className="rounded-xl border border-[#d9e3f7] bg-[#f7faff] p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-[#8b98b6]">
                  <span className="rounded-full bg-[#ecf2ff] px-2 py-1 text-[#3a5486]">{highlightedPost.scope}</span>
                  {highlightedPost.isSticky ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#fff3dc] px-2 py-1 text-[#9a6a12]">
                      <Pin size={12} /> Sticky
                    </span>
                  ) : null}
                  <span>{formatPostDate(highlightedPost.publishedAtUtc)}</span>
                </div>
                <h3 className="font-semibold text-[var(--color-tertiary)]">{highlightedPost.title}</h3>
                <p className="mt-1 line-clamp-3 text-sm text-[#63718d]">{highlightedPost.content}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#7f8daf]">
                  <span>By {highlightedPost.authorDisplayName}</span>
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle size={12} /> {highlightedPost.commentCount}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ThumbsUp size={12} /> {highlightedPost.reactionCount}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Paperclip size={12} /> {highlightedPost.attachments.length}
                  </span>
                </div>
              </article>
            ) : null}

            {secondaryPosts.length > 0 ? (
              <div className="space-y-2">
                {secondaryPosts.map((post) => (
                  <article key={post.id} className="rounded-xl border border-[#e8edf8] bg-white p-3">
                    <h4 className="font-medium text-[var(--color-tertiary)]">{post.title}</h4>
                    <p className="mt-1 line-clamp-2 text-sm text-[#63718d]">{post.content}</p>
                    <p className="mt-2 text-xs text-[#8b98b6]">
                      {post.authorDisplayName} • {formatPostDate(post.publishedAtUtc)}
                    </p>
                  </article>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* Recent contacts */}
      <section className="rounded-2xl border border-[#dce3f2] bg-white p-6">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-[var(--color-tertiary)]">Recent contacts</h2>
          <p className="text-sm text-[#63718d]">Contacts synced from your sports data API.</p>
        </div>

        {!selectedClubId ? (
          <EmptyState title="Select club first" description="Choose a club from the sidebar to load contacts." />
        ) : null}
        {selectedClubId && contactsQuery.isLoading ? <PageLoader label="Loading contacts..." /> : null}
        {selectedClubId && contactsQuery.isError ? (
          <EmptyState title="No contacts yet" description="No contact records have been added for this club yet." />
        ) : null}
        {selectedClubId && !contactsQuery.isLoading && !contactsQuery.isError && rows.length === 0 ? (
          <EmptyState
            title="No contacts available"
            description="Create contacts in your backend or verify the contacts endpoint in Swagger."
          />
        ) : null}
        {selectedClubId && !contactsQuery.isLoading && !contactsQuery.isError && rows.length > 0 ? (
          <DataTable
            columns={[
              { key: "name", label: "Name" },
              { key: "email", label: "Email" },
              { key: "phone", label: "Phone" },
            ]}
            rows={rows}
          />
        ) : null}
      </section>
    </div>
  );
};
