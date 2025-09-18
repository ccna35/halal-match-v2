import React, { useEffect, useState } from "react";

const API = "http://localhost:4000";

export default function NotificationsPage({ token }: { token: string }) {
  const [items, setItems] = useState<any[]>([]);

  async function load() {
    const r = await fetch(API + "/notifications", {
      headers: { Authorization: "Bearer " + token },
    });
    const data = await r.json();
    setItems(data);
  }
  useEffect(() => {
    load();
  }, [token]);

  async function markAllRead() {
    await fetch(API + "/notifications/read-all", {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
    });
    load();
  }

  const label = (it: any) => {
    if (it.type === "liked")
      return `${it.payload.byName || "Someone"} liked you`;
    if (it.type === "matched")
      return `You matched with ${it.payload.withName || "someone"}`;
    if (it.type === "message")
      return `New message from ${it.payload.fromName || "someone"} — ${
        it.payload.snippet || ""
      }`;
    if (it.type === "profile_visit")
      return `${it.payload.byName || "Someone"} visited your profile`;
    return it.type;
  };

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-xl font-semibold">Notifications</div>
        <button className="btn btn-outline" onClick={markAllRead}>
          Mark all read
        </button>
      </div>
      <div className="space-y-2">
        {items.map((it) => (
          <div
            key={it.id}
            className="card p-3 flex items-center justify-between"
          >
            <div>
              <div className="font-medium">{label(it)}</div>
              <div className="text-xs text-slate-500">
                {new Date(
                  it.created_at.replace(" ", "T") + "Z"
                ).toLocaleString()}
              </div>
            </div>
            {!it.read_at ? (
              <span className="text-xs px-2 py-1 rounded bg-blue-50 text-blue-700">
                New
              </span>
            ) : null}
          </div>
        ))}
        {items.length === 0 && (
          <div className="text-slate-500 text-center py-8">
            No notifications yet
          </div>
        )}
      </div>
    </div>
  );
}
