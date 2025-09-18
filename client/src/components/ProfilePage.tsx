import React, { useEffect, useMemo, useState } from "react";
import maleImg from "../assets/male.svg";
import femaleImg from "../assets/female.svg";
import { getSocket } from "../socket";

const API = "http://localhost:4000";

function ageFromBirthDate(bd?: string) {
  if (!bd) return undefined;
  const d = new Date(bd);
  if (Number.isNaN(d.getTime())) return undefined;
  const today = new Date();
  let a = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) a--;
  return a;
}

export default function ProfilePage({
  token,
  viewerId,
  userId,
  onBack,
}: {
  token: string;
  viewerId: number;
  userId: number;
  onBack: () => void;
}) {
  const [p, setP] = useState<any | null>(null);
  const socket = useMemo(() => getSocket(viewerId), [viewerId]);

  useEffect(() => {
    fetch(API + "/profiles/" + userId, {
      headers: { Authorization: "Bearer " + token },
    })
      .then((r) => r.json())
      .then(setP);
  }, [token, userId]);

  async function like() {
    await fetch(API + "/match/like/" + userId, {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
    });
  }

  if (!p) return <div className="p-4">Loading…</div>;
  const age = ageFromBirthDate(p.birth_date);

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-4">
      <button className="btn btn-outline" onClick={onBack}>
        ← Back
      </button>
      <div className="card p-4 flex gap-4">
        <img
          src={p.gender === "male" ? maleImg : femaleImg}
          className="w-32 h-32 rounded-2xl"
        />
        <div className="flex-1">
          <div className="text-2xl font-semibold">
            {p.name}
            {age ? `, ${age}` : ""}
          </div>
          <div className="text-sm text-slate-600 capitalize">
            {p.location || "Unknown"}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
            <div>
              Skin: <b>{p.skin_color || "—"}</b>
            </div>
            <div>
              Status: <b>{p.marital_status || "—"}</b>
            </div>
            <div>
              Height: <b>{p.height_cm ? `${p.height_cm} cm` : "—"}</b>
            </div>
            <div>
              Weight: <b>{p.weight_kg ? `${p.weight_kg} kg` : "—"}</b>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <button className="btn btn-primary" onClick={like}>
            Like
          </button>
        </div>
      </div>
      {p.about && (
        <div className="card p-4">
          <div className="font-semibold mb-1">About</div>
          <div className="text-sm">{p.about}</div>
        </div>
      )}
    </div>
  );
}
