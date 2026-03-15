import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch, type UserSim } from "../api/client";
import type { EprRecord, EprSummary, PeopleDirectoryItem, PersonRole, StudentDirectoryItem } from "../api/types";

type Props = {
  currentUser: UserSim;
};

function badgeClass(kind: "student" | "instructor" | "draft" | "submitted" | "archived") {
  switch (kind) {
    case "student":
      return "bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/30";
    case "instructor":
      return "bg-violet-500/20 text-violet-200 ring-1 ring-violet-400/30";
    case "draft":
      return "bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/30";
    case "submitted":
      return "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/30";
    case "archived":
      return "bg-slate-500/20 text-slate-200 ring-1 ring-slate-400/30";
  }
}

function formatPeriod(start: string, end: string) {
  const s = new Date(start);
  const e = new Date(end);
  const sLabel = s.toLocaleString(undefined, { month: "short", year: "numeric" });
  const eLabel = e.toLocaleString(undefined, { month: "short", year: "numeric" });
  return `${sLabel} – ${eLabel}`;
}

export default function PeopleDirectoryPage({ currentUser }: Props) {
  const [role, setRole] = useState<PersonRole>("student");
  const [search, setSearch] = useState("");
  const [people, setPeople] = useState<PeopleDirectoryItem[]>([]);
  const [peopleLoading, setPeopleLoading] = useState(false);
  const [peopleError, setPeopleError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selected = useMemo(() => people.find((p) => p.id === selectedId) ?? null, [people, selectedId]);

  const [eprs, setEprs] = useState<EprRecord[]>([]);
  const [eprsLoading, setEprsLoading] = useState(false);
  const [eprsError, setEprsError] = useState<string | null>(null);

  const [summary, setSummary] = useState<EprSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [showNew, setShowNew] = useState(false);
  const [newForm, setNewForm] = useState({
    periodStart: "",
    periodEnd: "",
    overallRating: 3,
    technicalSkillsRating: 3,
    nonTechnicalSkillsRating: 3,
    remarks: "",
    status: "draft" as const
  });
  const [newSaving, setNewSaving] = useState(false);
  const [newError, setNewError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setPeopleLoading(true);
    setPeopleError(null);
    apiFetch<PeopleDirectoryItem[]>(
      `/api/people?role=${encodeURIComponent(role)}&search=${encodeURIComponent(search)}`,
      { method: "GET", userId: currentUser.id }
    )
      .then((data) => {
        if (cancelled) return;
        setPeople(data);
        setSelectedId((prev) => {
          if (prev && data.some((p) => p.id === prev)) return prev;
          return data[0]?.id ?? null;
        });
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setPeopleError(e instanceof Error ? e.message : "Failed to load people");
      })
      .finally(() => {
        if (!cancelled) setPeopleLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [role, search, currentUser.id]);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    setEprsLoading(true);
    setEprsError(null);
    apiFetch<EprRecord[]>(`/api/epr?personId=${selected.id}`, { method: "GET", userId: currentUser.id })
      .then((data) => {
        if (cancelled) return;
        setEprs(data);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setEprsError(e instanceof Error ? e.message : "Failed to load EPRs");
      })
      .finally(() => {
        if (!cancelled) setEprsLoading(false);
      });

    setSummaryLoading(true);
    setSummaryError(null);
    apiFetch<EprSummary>(`/api/epr/summary/${selected.id}`, { method: "GET", userId: currentUser.id })
      .then((data) => {
        if (cancelled) return;
        setSummary(data);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setSummaryError(e instanceof Error ? e.message : "Failed to load summary");
        setSummary(null);
      })
      .finally(() => {
        if (!cancelled) setSummaryLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selected?.id, currentUser.id]);

  const canCreateEpr =
    currentUser.role === "admin" || (currentUser.role === "instructor" && selected?.role === "student");
  const isReadOnlyStudent = currentUser.role === "student";

  async function submitNewEpr() {
    if (!selected) return;
    setNewSaving(true);
    setNewError(null);
    try {
      const created = await apiFetch<EprRecord>("/api/epr", {
        method: "POST",
        userId: currentUser.id,
        body: JSON.stringify({
          personId: selected.id,
          evaluatorId: currentUser.id,
          roleType: selected.role,
          periodStart: newForm.periodStart,
          periodEnd: newForm.periodEnd,
          overallRating: newForm.overallRating,
          technicalSkillsRating: newForm.technicalSkillsRating,
          nonTechnicalSkillsRating: newForm.nonTechnicalSkillsRating,
          remarks: newForm.remarks,
          status: newForm.status
        })
      });
      setEprs((prev) => [created, ...prev]);
      setShowNew(false);
      setNewForm({
        periodStart: "",
        periodEnd: "",
        overallRating: 3,
        technicalSkillsRating: 3,
        nonTechnicalSkillsRating: 3,
        remarks: "",
        status: "draft"
      });
    } catch (e: unknown) {
      setNewError(e instanceof Error ? e.message : "Failed to create EPR");
    } finally {
      setNewSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <section className="lg:col-span-5">
        <div className="rounded-xl border border-slate-800 bg-slate-900/40">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
            <div className="flex gap-2">
              <button
                className={`rounded-md px-3 py-1 text-sm ${
                  role === "student" ? "bg-slate-100 text-slate-950" : "bg-slate-900 text-slate-200"
                }`}
                onClick={() => setRole("student")}
              >
                Students
              </button>
              <button
                className={`rounded-md px-3 py-1 text-sm ${
                  role === "instructor" ? "bg-slate-100 text-slate-950" : "bg-slate-900 text-slate-200"
                }`}
                onClick={() => setRole("instructor")}
              >
                Instructors
              </button>
            </div>
            <input
              className="w-44 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-sm"
              placeholder="Search name/email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="max-h-[70vh] overflow-auto">
            {peopleLoading ? (
              <div className="px-4 py-4 text-sm text-slate-300">Loading people…</div>
            ) : peopleError ? (
              <div className="px-4 py-4 text-sm text-rose-200">{peopleError}</div>
            ) : people.length === 0 ? (
              <div className="px-4 py-4 text-sm text-slate-300">No matches.</div>
            ) : (
              <ul className="divide-y divide-slate-800">
                {people.map((p) => (
                  <li
                    key={p.id}
                    className={`cursor-pointer px-4 py-3 hover:bg-slate-900 ${
                      selectedId === p.id ? "bg-slate-900" : ""
                    }`}
                    onClick={() => setSelectedId(p.id)}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-slate-100">{p.name}</div>
                        <div className="truncate text-xs text-slate-400">{p.email}</div>
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-1 text-xs ${badgeClass(p.role)}`}>
                        {p.role}
                      </span>
                    </div>
                    {p.role === "student" ? (
                      <div className="mt-2 flex items-center justify-between text-xs text-slate-300">
                        <span className="truncate">{p.course_name ?? "—"}</span>
                        <span className="rounded-full bg-slate-950 px-2 py-0.5 text-slate-300 ring-1 ring-slate-800">
                          {p.status ?? "—"}
                        </span>
                      </div>
                    ) : (
                      <div className="mt-2 text-xs text-slate-300">
                        EPRs written: <span className="font-semibold text-slate-100">{p.total_eprs_written}</span>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section className="lg:col-span-7">
        {!selected ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-6 text-sm text-slate-300">
            Select a person to view details.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-lg font-semibold">{selected.name}</div>
                  <div className="text-sm text-slate-400">{selected.email}</div>
                </div>
                <span className={`rounded-full px-2 py-1 text-xs ${badgeClass(selected.role)}`}>
                  {selected.role}
                </span>
              </div>

              {selected.role === "student" ? (
                <div className="mt-3 text-sm text-slate-200">
                  Course:{" "}
                  <span className="font-medium">
                    {(selected as StudentDirectoryItem).course_name ?? "—"}
                  </span>
                </div>
              ) : null}
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-4">
              <div className="flex items-center justify-between gap-3">
                <div className="text-sm font-semibold">Performance Snapshot</div>
                {summaryLoading ? <div className="text-xs text-slate-400">Loading…</div> : null}
              </div>
              {summaryError ? <div className="mt-2 text-sm text-rose-200">{summaryError}</div> : null}
              {summary ? (
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-lg bg-slate-950/50 p-3 ring-1 ring-slate-800">
                    <div className="text-xs text-slate-400">Avg overall</div>
                    <div className="text-xl font-semibold">{summary.averageOverallRating.toFixed(2)}</div>
                  </div>
                  <div className="rounded-lg bg-slate-950/50 p-3 ring-1 ring-slate-800">
                    <div className="text-xs text-slate-400">Avg technical</div>
                    <div className="text-xl font-semibold">{summary.averageTechnicalRating.toFixed(2)}</div>
                  </div>
                  <div className="rounded-lg bg-slate-950/50 p-3 ring-1 ring-slate-800">
                    <div className="text-xs text-slate-400">Avg non-technical</div>
                    <div className="text-xl font-semibold">{summary.averageNonTechnicalRating.toFixed(2)}</div>
                  </div>
                  <div className="sm:col-span-3">
                    <div className="text-xs text-slate-400">Last three periods</div>
                    <ul className="mt-2 space-y-2">
                      {summary.lastThreePeriods.map((p, idx) => (
                        <li
                          key={`${p.periodStart}-${idx}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-slate-950/50 px-3 py-2 ring-1 ring-slate-800"
                        >
                          <span className="text-sm">{formatPeriod(p.periodStart, p.periodEnd)}</span>
                          <span className="text-sm text-slate-300">
                            Overall: <span className="font-semibold text-slate-100">{p.overallRating}</span>
                          </span>
                          <span className={`rounded-full px-2 py-1 text-xs ${badgeClass(p.status as any)}`}>
                            {p.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="mt-2 text-sm text-slate-300">No summary available.</div>
              )}
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm font-semibold">Performance Records</div>
                <div className="flex items-center gap-2">
                  {canCreateEpr ? (
                    <button
                      className="rounded-md bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-950"
                      onClick={() => setShowNew((v) => !v)}
                    >
                      New EPR
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">
                      {isReadOnlyStudent ? "Read-only (student)" : "No create permission"}
                    </span>
                  )}
                </div>
              </div>

              {showNew ? (
                <div className="mt-4 rounded-lg bg-slate-950/50 p-3 ring-1 ring-slate-800">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="text-sm">
                      <div className="text-xs text-slate-400">Period start</div>
                      <input
                        type="date"
                        className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1"
                        value={newForm.periodStart}
                        onChange={(e) => setNewForm((v) => ({ ...v, periodStart: e.target.value }))}
                      />
                    </label>
                    <label className="text-sm">
                      <div className="text-xs text-slate-400">Period end</div>
                      <input
                        type="date"
                        className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1"
                        value={newForm.periodEnd}
                        onChange={(e) => setNewForm((v) => ({ ...v, periodEnd: e.target.value }))}
                      />
                    </label>
                    <label className="text-sm">
                      <div className="text-xs text-slate-400">Overall rating (1-5)</div>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1"
                        value={newForm.overallRating}
                        onChange={(e) => setNewForm((v) => ({ ...v, overallRating: Number(e.target.value) }))}
                      />
                    </label>
                    <label className="text-sm">
                      <div className="text-xs text-slate-400">Technical rating (1-5)</div>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1"
                        value={newForm.technicalSkillsRating}
                        onChange={(e) =>
                          setNewForm((v) => ({ ...v, technicalSkillsRating: Number(e.target.value) }))
                        }
                      />
                    </label>
                    <label className="text-sm sm:col-span-2">
                      <div className="text-xs text-slate-400">Non-technical rating (1-5)</div>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1"
                        value={newForm.nonTechnicalSkillsRating}
                        onChange={(e) =>
                          setNewForm((v) => ({ ...v, nonTechnicalSkillsRating: Number(e.target.value) }))
                        }
                      />
                    </label>
                    <label className="text-sm sm:col-span-2">
                      <div className="text-xs text-slate-400">Remarks</div>
                      <textarea
                        className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1"
                        rows={4}
                        value={newForm.remarks}
                        onChange={(e) => setNewForm((v) => ({ ...v, remarks: e.target.value }))}
                      />
                    </label>
                  </div>

                  {newError ? <div className="mt-2 text-sm text-rose-200">{newError}</div> : null}
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      className="rounded-md bg-slate-900 px-3 py-1.5 text-sm text-slate-200 ring-1 ring-slate-700"
                      onClick={() => setShowNew(false)}
                      disabled={newSaving}
                    >
                      Cancel
                    </button>
                    <button
                      className="rounded-md bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-950 disabled:opacity-60"
                      onClick={submitNewEpr}
                      disabled={newSaving}
                    >
                      {newSaving ? "Saving…" : "Submit"}
                    </button>
                  </div>
                </div>
              ) : null}

              {eprsLoading ? (
                <div className="mt-3 text-sm text-slate-300">Loading records…</div>
              ) : eprsError ? (
                <div className="mt-3 text-sm text-rose-200">{eprsError}</div>
              ) : eprs.length === 0 ? (
                <div className="mt-3 text-sm text-slate-300">No EPR records.</div>
              ) : (
                <ul className="mt-3 space-y-2">
                  {eprs.map((r) => (
                    <li
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-950/50 px-3 py-2 ring-1 ring-slate-800"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm">{formatPeriod(r.period_start, r.period_end)}</div>
                        <div className="text-xs text-slate-400">
                          Overall: <span className="font-semibold text-slate-100">{r.overall_rating}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`rounded-full px-2 py-1 text-xs ${badgeClass(r.status)}`}>{r.status}</span>
                        <Link
                          className="rounded-md bg-slate-900 px-2 py-1 text-xs text-slate-200 ring-1 ring-slate-700"
                          to={`/epr/${r.id}`}
                        >
                          Open
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

