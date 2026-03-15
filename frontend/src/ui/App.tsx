import { Link, Route, Routes, useLocation } from "react-router-dom";
import { useMemo, useState } from "react";
import PeopleDirectoryPage from "./PeopleDirectoryPage";
import EprDetailPage from "./EprDetailPage";
import type { UserSim } from "../api/client";

const USERS: UserSim[] = [
  { id: 1, label: "Ava Admin (admin)", role: "admin" },
  { id: 10, label: "Noah Instructor (instructor)", role: "instructor" },
  { id: 100, label: "Liam Student (student)", role: "student" }
];

export default function App() {
  const [userId, setUserId] = useState<number>(USERS[0]!.id);
  const currentUser = useMemo(() => USERS.find((u) => u.id === userId) ?? USERS[0]!, [userId]);
  const loc = useLocation();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-slate-800 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Link to="/" className="text-lg font-semibold tracking-tight">
              Skynet EPR
            </Link>
            <span className="text-xs text-slate-400">{loc.pathname}</span>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-xs text-slate-400">Simulated user</label>
            <select
              className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-sm"
              value={userId}
              onChange={(e) => setUserId(Number(e.target.value))}
            >
              {USERS.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <Routes>
          <Route path="/" element={<PeopleDirectoryPage currentUser={currentUser} />} />
          <Route path="/epr/:id" element={<EprDetailPage currentUser={currentUser} />} />
        </Routes>
      </main>
    </div>
  );
}

