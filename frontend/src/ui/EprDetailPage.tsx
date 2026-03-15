import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiFetch, type UserSim } from "../api/client";
import type { EprRecord } from "../api/types";

type EprDetail = EprRecord & {
  person: { id: number; name: string; email: string; role: string } | null;
  evaluator: { id: number; name: string; email: string; role: string } | null;
};

type Props = { currentUser: UserSim };

function formatDate(value: string) {
  const d = new Date(value);
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "2-digit" });
}

export default function EprDetailPage({ currentUser }: Props) {
  const { id } = useParams();
  const eprId = Number(id);

  const [data, setData] = useState<EprDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({
    overallRating: 3,
    technicalSkillsRating: 3,
    nonTechnicalSkillsRating: 3,
    status: "draft" as "draft" | "submitted" | "archived",
    remarks: ""
  });

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const canEdit = useMemo(() => {
    if (!data) return false;
    if (currentUser.role === "admin") return true;
    if (currentUser.role === "student") return false;
    return data.evaluator_id === currentUser.id;
  }, [currentUser.role, currentUser.id, data]);

  useEffect(() => {
    if (!Number.isFinite(eprId) || eprId <= 0) {
      setError("Invalid EPR id");
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    apiFetch<EprDetail>(`/api/epr/${eprId}`, { method: "GET", userId: currentUser.id })
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setForm({
          overallRating: d.overall_rating,
          technicalSkillsRating: d.technical_skills_rating,
          nonTechnicalSkillsRating: d.non_technical_skills_rating,
          status: d.status,
          remarks: d.remarks ?? ""
        });
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Failed to load EPR");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [eprId, currentUser.id]);

  async function savePatch() {
    if (!data) return;
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await apiFetch<EprRecord>(`/api/epr/${data.id}`, {
        method: "PATCH",
        userId: currentUser.id,
        body: JSON.stringify({
          overallRating: form.overallRating,
          technicalSkillsRating: form.technicalSkillsRating,
          nonTechnicalSkillsRating: form.nonTechnicalSkillsRating,
          status: form.status,
          remarks: form.remarks
        })
      });
      setData((prev) => (prev ? { ...prev, ...updated } : prev));
      setEditMode(false);
    } catch (e: unknown) {
      setSaveError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function generateSuggestedRemarks() {
    setSaveError(null);
    try {
      const resp = await apiFetch<{ suggestedRemarks: string }>("/api/epr/assist", {
        method: "POST",
        userId: currentUser.id,
        body: JSON.stringify({
          overallRating: form.overallRating,
          technicalSkillsRating: form.technicalSkillsRating,
          nonTechnicalSkillsRating: form.nonTechnicalSkillsRating
        })
      });
      setForm((v) => ({ ...v, remarks: resp.suggestedRemarks }));
    } catch (e: unknown) {
      setSaveError(e instanceof Error ? e.message : "Failed to generate remarks");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Link to="/" className="text-sm text-slate-300 hover:text-slate-100">
          ← Back to directory
        </Link>
        {data ? (
          <div className="text-xs text-slate-400">
            Evaluator: <span className="text-slate-200">{data.evaluator?.name ?? data.evaluator_id}</span>
          </div>
        ) : null}
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-6 text-sm text-slate-300">
          Loading EPR…
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-900/50 bg-rose-950/30 px-4 py-6 text-sm text-rose-200">
          {error}
        </div>
      ) : !data ? null : (
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-lg font-semibold">{data.person?.name ?? `Person #${data.person_id}`}</div>
              <div className="text-sm text-slate-400">
                {formatDate(data.period_start)} → {formatDate(data.period_end)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {canEdit ? (
                <button
                  className="rounded-md bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-950"
                  onClick={() => setEditMode((v) => !v)}
                >
                  {editMode ? "Cancel edit" : "Edit"}
                </button>
              ) : (
                <span className="text-xs text-slate-400">Read-only</span>
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="text-sm">
              <div className="text-xs text-slate-400">Overall (1-5)</div>
              <input
                type="number"
                min={1}
                max={5}
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 disabled:opacity-70"
                value={form.overallRating}
                disabled={!editMode}
                onChange={(e) => setForm((v) => ({ ...v, overallRating: Number(e.target.value) }))}
              />
            </label>
            <label className="text-sm">
              <div className="text-xs text-slate-400">Technical (1-5)</div>
              <input
                type="number"
                min={1}
                max={5}
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 disabled:opacity-70"
                value={form.technicalSkillsRating}
                disabled={!editMode}
                onChange={(e) => setForm((v) => ({ ...v, technicalSkillsRating: Number(e.target.value) }))}
              />
            </label>
            <label className="text-sm">
              <div className="text-xs text-slate-400">Non-technical (1-5)</div>
              <input
                type="number"
                min={1}
                max={5}
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 disabled:opacity-70"
                value={form.nonTechnicalSkillsRating}
                disabled={!editMode}
                onChange={(e) => setForm((v) => ({ ...v, nonTechnicalSkillsRating: Number(e.target.value) }))}
              />
            </label>
          </div>

          <div className="mt-3">
            <label className="text-sm">
              <div className="text-xs text-slate-400">Status</div>
              <select
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 disabled:opacity-70"
                value={form.status}
                disabled={!editMode}
                onChange={(e) => setForm((v) => ({ ...v, status: e.target.value as any }))}
              >
                <option value="draft">draft</option>
                <option value="submitted">submitted</option>
                <option value="archived">archived</option>
              </select>
            </label>
          </div>

          <div className="mt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-400">Remarks</div>
              {editMode ? (
                <button
                  className="rounded-md bg-slate-900 px-3 py-1.5 text-sm text-slate-200 ring-1 ring-slate-700"
                  onClick={generateSuggestedRemarks}
                >
                  Generate Suggested Remarks
                </button>
              ) : null}
            </div>
            <textarea
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 disabled:opacity-70"
              rows={7}
              value={form.remarks}
              disabled={!editMode}
              onChange={(e) => setForm((v) => ({ ...v, remarks: e.target.value }))}
            />
          </div>

          {saveError ? <div className="mt-2 text-sm text-rose-200">{saveError}</div> : null}

          {editMode ? (
            <div className="mt-4 flex justify-end gap-2">
              <button
                className="rounded-md bg-slate-900 px-3 py-1.5 text-sm text-slate-200 ring-1 ring-slate-700"
                onClick={() => setEditMode(false)}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                className="rounded-md bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-950 disabled:opacity-60"
                onClick={savePatch}
                disabled={saving}
              >
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

