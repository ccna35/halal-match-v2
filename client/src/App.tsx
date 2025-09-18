import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useParams,
} from "react-router-dom";
import { getSocket } from "./socket";
import maleImg from "./assets/male.svg";
import femaleImg from "./assets/female.svg";
import FiltersBar, { BrowseFilters } from "./components/FiltersBar";
import ProfilePage from "./components/ProfilePage";
import NotificationsPage from "./components/NotificationsPage";

const API = "http://localhost:4000";

type Me = {
  id: number;
  name: string;
  email: string;
  gender: "male" | "female";
  bio?: string;
};

function useAuth() {
  const [token, setToken] = useState<string | null>(null);
  const [userId, setUserId] = useState<number | null>(null);
  useEffect(() => {
    const t = localStorage.getItem("token");
    const uid = localStorage.getItem("userId");
    if (t && uid) {
      setToken(t);
      setUserId(Number(uid));
    }
  }, []);
  return { token, setToken, userId, setUserId };
}

function useMe(token: string | null) {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    if (!token) return;
    fetch(API + "/users/me", { headers: { Authorization: "Bearer " + token } })
      .then((r) => r.json())
      .then(setMe)
      .catch(() => setMe(null));
  }, [token]);
  return me;
}

function Login({ onAuthed }: { onAuthed: () => void }) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [gender, setGender] = useState("male");
  const toggle = () => setIsRegister((x) => !x);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const url = isRegister ? "/auth/register" : "/auth/login";
    const body: any = { email, password };
    if (isRegister) {
      body.name = name;
      body.gender = gender;
    }
    const res = await fetch(API + url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (res.ok) {
      const token = data.token;
      localStorage.setItem("token", token);
      const meRes = await fetch(
        API + "/users/by-email?email=" + encodeURIComponent(email)
      );
      const me = await meRes.json();
      localStorage.setItem("userId", String(me.id));
      onAuthed();
    } else {
      alert(data.error || "Failed");
    }
  }

  return (
    <div className="max-w-md mx-auto mt-16 space-y-6">
      <h1 className="text-3xl font-bold text-center">Halal Match</h1>
      <form onSubmit={submit} className="space-y-3 card p-6">
        <input
          className="input"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          className="input"
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {isRegister && (
          <>
            <input
              className="input"
              placeholder="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <select
              className="input"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </>
        )}
        <button type="submit" className="btn btn-primary w-full">
          {isRegister ? "Create account" : "Login"}
        </button>
      </form>
      <button
        onClick={toggle}
        className="block mx-auto text-blue-700 hover:underline"
      >
        {isRegister ? "Have an account? Login" : "New here? Register"}
      </button>
    </div>
  );
}

function Header() {
  return (
    <header className="flex items-center justify-between px-4 py-3 bg-white shadow-sm">
      <Link to="/" className="text-xl font-semibold">
        Halal Match
      </Link>
      <nav className="flex items-center gap-2">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `btn btn-outline ${isActive ? "ring-2 ring-blue-500" : ""}`
          }
        >
          Browse
        </NavLink>
        <NavLink
          to="/matches"
          className={({ isActive }) =>
            `btn btn-outline ${isActive ? "ring-2 ring-blue-500" : ""}`
          }
        >
          Matches
        </NavLink>
        <NavLink
          to="/notifications"
          className={({ isActive }) =>
            `btn btn-outline ${isActive ? "ring-2 ring-blue-500" : ""}`
          }
        >
          Notifications
        </NavLink>
      </nav>
      <LogoutButton />
    </header>
  );
}

function LogoutButton() {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => {
        localStorage.clear();
        navigate(0);
      }}
      className="btn btn-outline"
    >
      Logout
    </button>
  );
}

/* ---------- Shared helpers ---------- */

function calcAge(bd?: string) {
  if (!bd) return undefined;
  const d = new Date(bd);
  if (Number.isNaN(d.getTime())) return undefined;
  const now = new Date();
  let a = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) a--;
  return a;
}

/* ---------- Browse Page ---------- */

function BrowseCard({ u, online }: { u: any; online: boolean }) {
  const age = calcAge(u.birth_date);
  return (
    <div className="card p-4 flex flex-col gap-3">
      <img
        src={u.gender === "male" ? maleImg : femaleImg}
        alt={u.gender}
        className="w-full rounded-xl aspect-square object-cover"
      />
      <div className="flex items-center justify-between">
        <div>
          <div className="text-lg font-semibold">
            {u.name}
            {age ? `, ${age}` : ""}
          </div>
          <div className="text-xs text-slate-600 capitalize">
            {u.location || "Unknown"} • {u.marital_status || "—"}
            {u.height_cm ? ` • ${u.height_cm}cm` : ""}
            {u.weight_kg ? ` • ${u.weight_kg}kg` : ""}
          </div>
        </div>
        <div className={online ? "badge-online" : "badge-offline"}>
          <span
            className={
              online
                ? "w-2 h-2 rounded-full inline-block bg-green-500"
                : "w-2 h-2 rounded-full inline-block bg-slate-400"
            }
          ></span>
          {online ? "Online" : "Offline"}
        </div>
      </div>
      <div className="flex gap-2">
        <Link to={`/profile/${u.id}`} className="btn btn-outline w-full">
          View
        </Link>
        <Link
          to={`/like/${u.id}`}
          className="btn btn-primary w-full"
          onClick={(e) => e.preventDefault()}
        >
          {/* like is handled by button below to avoid accidental nav */}
          Like
        </Link>
      </div>
      {u.about && (
        <p className="text-sm text-slate-700 line-clamp-3">{u.about}</p>
      )}
    </div>
  );
}

function Browse({ token }: { token: string }) {
  const [filters, setFilters] = useState<BrowseFilters>({});
  const [users, setUsers] = useState<any[]>([]);
  const [online, setOnline] = useState<number[]>([]);

  async function load() {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(filters)) {
      if (v !== undefined && v !== null && v !== "") qs.append(k, String(v));
    }
    const r = await fetch(API + "/match/browse?" + qs.toString(), {
      headers: { Authorization: "Bearer " + token },
    });
    const data = await r.json();
    setUsers(data || []);

    const ids = data.map((d: any) => d.id).join(",");
    if (ids) {
      const rr = await fetch(API + "/users/online?ids=" + ids);
      const oo = await rr.json();
      setOnline(oo.online || []);
    } else setOnline([]);
  }

  useEffect(() => {
    load(); /* eslint-disable-next-line */
  }, [token]);

  async function like(id: number) {
    const r = await fetch(API + "/match/like/" + id, {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
    });
    const data = await r.json();
    if (data.status === "matched") alert("It's a match!");
  }

  return (
    <div className="max-w-6xl mx-auto p-4 space-y-4">
      <FiltersBar value={filters} onChange={setFilters} onApply={load} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {users.map((u) => (
          <div
            key={u.id}
            onClick={(e) => {
              /* noop to keep card clickable */
            }}
          >
            <BrowseCard u={u} online={online.includes(u.id)} />
            <div className="mt-2">
              <button
                onClick={() => like(u.id)}
                className="btn btn-primary w-full"
              >
                Like
              </button>
            </div>
          </div>
        ))}
      </div>
      {users.length === 0 && (
        <div className="text-center text-slate-500">
          No results for current filters.
        </div>
      )}
    </div>
  );
}

/* ---------- Matches Page ---------- */

function Matches({ token }: { token: string }) {
  const [matches, setMatches] = useState<any[]>([]);
  useEffect(() => {
    fetch(API + "/match/matches", {
      headers: { Authorization: "Bearer " + token },
    })
      .then((r) => r.json())
      .then(setMatches);
  }, [token]);
  return (
    <div className="max-w-3xl mx-auto p-4 space-y-3">
      {matches.map((m) => (
        <div
          key={m.match_id}
          className="card p-4 flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <img
              src={m.gender === "male" ? maleImg : femaleImg}
              alt={m.gender}
              className="w-12 h-12 rounded-xl"
            />
            <div>
              <div className="font-medium">{m.name}</div>
              <div className="text-xs text-slate-500">Matched</div>
            </div>
          </div>
          <div className="flex gap-2">
            <Link to={`/profile/${m.user_id}`} className="btn btn-outline">
              View profile
            </Link>
            <Link to={`/chat/${m.match_id}`} className="btn btn-primary">
              Open chat
            </Link>
          </div>
        </div>
      ))}
      {matches.length === 0 && (
        <div className="text-center text-slate-500 mt-8">
          No matches yet. Keep browsing 😊
        </div>
      )}
    </div>
  );
}

/* ---------- Chat Page (by Route) ---------- */

function ChatRoute({ token, userId }: { token: string; userId: number }) {
  const { matchId } = useParams();
  const mid = Number(matchId);
  const [peer, setPeer] = useState<any | null>(null);

  // Resolve match details (name/gender) from /match/matches
  useEffect(() => {
    async function load() {
      const r = await fetch(API + "/match/matches", {
        headers: { Authorization: "Bearer " + token },
      });
      const all = await r.json();
      const m = (all || []).find((x: any) => x.match_id === mid);
      setPeer(m || null);
    }
    load();
  }, [token, mid]);

  if (!peer) return <div className="p-4">Loading chat…</div>;
  return <Chat token={token} userId={userId} match={peer} />;
}

function Chat({
  token,
  userId,
  match,
}: {
  token: string;
  userId: number;
  match: any;
}) {
  const [msgs, setMsgs] = useState<any[]>([]);
  const [text, setText] = useState("");
  const socket = useMemo(() => getSocket(userId), [userId]);
  const listRef = useRef<HTMLDivElement | null>(null);
  const [isOtherTyping, setIsOtherTyping] = useState(false);
  const [typingTimer, setTypingTimer] = useState<any>(null);
  const [peerLastRead, setPeerLastRead] = useState<number>(0);

  useEffect(() => {
    fetch(API + "/messages/" + match.match_id, {
      headers: { Authorization: "Bearer " + token },
    })
      .then((r) => r.json())
      .then(setMsgs);
    fetch(API + "/messages/" + match.match_id + "/read-state", {
      headers: { Authorization: "Bearer " + token },
    })
      .then((r) => r.json())
      .then((s) => setPeerLastRead(s.peerLastRead || 0));
  }, [match, token]);

  useEffect(() => {
    function onMsg(payload: any) {
      if (payload.matchId === match.match_id) {
        setMsgs((prev) =>
          prev.concat([
            {
              id: (prev.at(-1)?.id || 0) + 1,
              sender_id: payload.from,
              body: payload.body,
              sent_at: new Date().toISOString(),
            },
          ])
        );
        markRead();
      }
    }
    function onTyping(payload: any) {
      if (payload.matchId === match.match_id && payload.from !== userId) {
        setIsOtherTyping(!!payload.isTyping);
        if (typingTimer) clearTimeout(typingTimer);
        const t = setTimeout(() => setIsOtherTyping(false), 1600);
        setTypingTimer(t);
      }
    }
    function onRead(p: any) {
      if (p.matchId === match.match_id && p.readerId !== userId)
        setPeerLastRead(p.lastReadMessageId || 0);
    }

    socket.on("message", onMsg);
    socket.on("typing", onTyping);
    socket.on("read", onRead);
    return () => {
      socket.off("message", onMsg);
      socket.off("typing", onTyping);
      socket.off("read", onRead);
    };
  }, [socket, match, typingTimer, userId]);

  useEffect(() => {
    if (listRef.current)
      listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [msgs]);

  async function send() {
    if (!text.trim()) return;
    const r = await fetch(API + "/messages/" + match.match_id, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({ body: text }),
    });
    if (r.ok) {
      setMsgs((prev) =>
        prev.concat([
          {
            id: (prev.at(-1)?.id || 0) + 1,
            sender_id: userId,
            body: text,
            sent_at: new Date().toISOString(),
          },
        ])
      );
      setText("");
      socket.emit("typing", { matchId: match.match_id, isTyping: false });
    }
  }

  function emitTyping() {
    socket.emit("typing", { matchId: match.match_id, isTyping: true });
    if (typingTimer) clearTimeout(typingTimer);
    const t = setTimeout(
      () => socket.emit("typing", { matchId: match.match_id, isTyping: false }),
      1200
    );
    setTypingTimer(t);
  }

  async function markRead() {
    await fetch(API + "/messages/" + match.match_id + "/read", {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
    });
  }

  useEffect(() => {
    markRead(); /* eslint-disable-line */
  }, [msgs.length]);

  const lastMineId = msgs.filter((m) => m.sender_id === userId).at(-1)?.id || 0;
  const seen = peerLastRead >= lastMineId && lastMineId > 0;

  return (
    <div className="max-w-3xl mx-auto p-4">
      <div className="card">
        <div className="flex items-center gap-3 p-4 border-b">
          <img
            src={match.gender === "male" ? maleImg : femaleImg}
            alt={match.gender}
            className="w-10 h-10 rounded-xl"
          />
          <div className="font-semibold">Chat with {match.name}</div>
        </div>
        <div
          ref={listRef}
          className="h-96 overflow-y-auto p-4 space-y-2 bg-slate-50 rounded-b-2xl"
        >
          {msgs.map((m, i) => {
            const mine = m.sender_id === userId;
            return (
              <div
                key={i}
                className={`flex ${mine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[75%] px-3 py-2 rounded-2xl ${
                    mine
                      ? "bg-blue-600 text-white rounded-br-sm"
                      : "bg-white rounded-bl-sm shadow"
                  } `}
                >
                  {m.body}
                </div>
              </div>
            );
          })}
          {isOtherTyping && (
            <div className="text-sm text-slate-600">
              {match.name} is typing…
            </div>
          )}
          {seen && (
            <div className="text-xs text-slate-500 text-right">Seen</div>
          )}
        </div>
        <div className="p-3 border-t flex items-center gap-2">
          <input
            className="input"
            placeholder="Type a message..."
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              emitTyping();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") send();
            }}
          />
          <button onClick={send} className="btn btn-primary">
            Send
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Profile by Route ---------- */

function ProfileRoute({
  token,
  viewerId,
}: {
  token: string;
  viewerId: number;
}) {
  const { id } = useParams();
  const navigate = useNavigate();
  const uid = Number(id);
  if (!Number.isFinite(uid)) return <Navigate to="/" replace />;
  return (
    <ProfilePage
      token={token}
      viewerId={viewerId}
      userId={uid}
      onBack={() => navigate(-1)}
    />
  );
}

/* ---------- App (Router Shell) ---------- */

export default function App() {
  const { token, userId, setToken, setUserId } = useAuth();
  const me = useMe(token);

  if (!token || !userId) {
    return <Login onAuthed={() => window.location.reload()} />;
  }

  const logout = () => {
    localStorage.clear();
    setToken(null);
    setUserId(null);
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <div className="px-2 sm:px-4">
        <Routes>
          <Route path="/" element={<Browse token={token} />} />
          <Route path="/matches" element={<Matches token={token} />} />
          <Route
            path="/chat/:matchId"
            element={<ChatRoute token={token} userId={userId!} />}
          />
          <Route
            path="/profile/:id"
            element={<ProfileRoute token={token} viewerId={userId!} />}
          />
          <Route
            path="/notifications"
            element={<NotificationsPage token={token} />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </div>
  );
}
