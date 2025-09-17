
import React, { useEffect, useMemo, useRef, useState } from "react";
import { getSocket } from "./socket";
import maleImg from "./assets/male.svg";
import femaleImg from "./assets/female.svg";

const API = "http://localhost:4000";

type Me = { id: number; name: string; email: string; gender: "male"|"female"; bio?: string };

function useAuth() {
  const [token, setToken] = useState<string | null>(null);
  const [userId, setUserId] = useState<number | null>(null);
  useEffect(() => {
    const t = localStorage.getItem("token");
    const uid = localStorage.getItem("userId");
    if (t && uid) { setToken(t); setUserId(Number(uid)); }
  }, []);
  return { token, setToken, userId, setUserId };
}

function useMe(token: string | null) {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    if (!token) return;
    fetch(API + "/users/me", { headers: { Authorization: "Bearer " + token } })
      .then(r => r.json())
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
  const toggle = () => setIsRegister(x=>!x);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const url = isRegister ? "/auth/register" : "/auth/login";
    const body: any = { email, password };
    if (isRegister) { body.name = name; body.gender = gender; }
    const res = await fetch(API+url, { method: "POST", headers: { "Content-Type":"application/json" }, body: JSON.stringify(body)});
    const data = await res.json();
    if (res.ok) {
      const token = data.token;
      localStorage.setItem("token", token);
      const meRes = await fetch(API + "/users/by-email?email=" + encodeURIComponent(email));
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
        <input className="input" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} required />
        <input className="input" placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} required />
        {isRegister && (<>
          <input className="input" placeholder="Name" value={name} onChange={e=>setName(e.target.value)} required />
          <select className="input" value={gender} onChange={e=>setGender(e.target.value)}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </>)}
        <button type="submit" className="btn btn-primary w-full">{isRegister ? "Create account" : "Login"}</button>
      </form>
      <button onClick={toggle} className="block mx-auto text-blue-700 hover:underline">
        {isRegister ? "Have an account? Login" : "New here? Register"}
      </button>
    </div>
  );
}

function Header({ me, onSetView, onLogout }: { me: Me | null, onSetView: (v:"browse"|"matches")=>void, onLogout: ()=>void }) {
  return (
    <header className="flex items-center justify-between px-4 py-3 bg-white shadow-sm">
      <div className="text-xl font-semibold">Halal Match</div>
      <nav className="flex items-center gap-2">
        <button onClick={()=>onSetView("browse")} className="btn btn-outline">Browse</button>
        <button onClick={()=>onSetView("matches")} className="btn btn-outline">Matches</button>
      </nav>
      <div className="flex items-center gap-3">
        {me && (<span className="hidden sm:block text-sm text-slate-600">Hi, <b>{me.name}</b></span>)}
        <button onClick={onLogout} className="btn btn-outline">Logout</button>
      </div>
    </header>
  );
}

function Browse({ token }: { token: string }) {
  const [users, setUsers] = useState<any[]>([]);
  useEffect(() => {
    fetch(API + "/match/browse", { headers: { Authorization: "Bearer "+token } })
      .then(r=>r.json()).then(setUsers);
  }, [token]);

  async function like(id:number) {
    const r = await fetch(API + "/match/like/"+id, { method:"POST", headers:{ Authorization:"Bearer "+token } });
    const data = await r.json();
    if (data.status === "matched") alert("It's a match!");
  }

  return (
    <div className="max-w-5xl mx-auto p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {users.map(u => (
        <div key={u.id} className="card p-4 flex flex-col gap-3">
          <img src={u.gender === "male" ? maleImg : femaleImg} alt={u.gender} className="w-full rounded-xl aspect-square object-cover"/>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-semibold">{u.name}</div>
              <div className="text-sm text-slate-600 capitalize">{u.gender}</div>
            </div>
            <button onClick={()=>like(u.id)} className="btn btn-primary">Like</button>
          </div>
          {u.bio && <p className="text-sm text-slate-700 line-clamp-3">{u.bio}</p>}
        </div>
      ))}
    </div>
  );
}

function Matches({ token, onOpenChat }: { token: string, onOpenChat: (match:any)=>void }) {
  const [matches, setMatches] = useState<any[]>([]);
  useEffect(() => {
    fetch(API + "/match/matches", { headers: { Authorization:"Bearer "+token }})
      .then(r=>r.json()).then(setMatches);
  }, [token]);
  return (
    <div className="max-w-3xl mx-auto p-4 space-y-3">
      {matches.map(m => (
        <div key={m.match_id} className="card p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={m.gender === "male" ? maleImg : femaleImg} alt={m.gender} className="w-12 h-12 rounded-xl"/>
            <div>
              <div className="font-medium">{m.name}</div>
              <div className="text-xs text-slate-500">Matched</div>
            </div>
          </div>
          <button onClick={()=>onOpenChat(m)} className="btn btn-primary">Open chat</button>
        </div>
      ))}
      {matches.length === 0 && <div className="text-center text-slate-500 mt-8">No matches yet. Keep browsing 😊</div>}
    </div>
  );
}

function Chat({ token, userId, match }: { token: string, userId:number, match:any }) {
  const [msgs, setMsgs] = useState<any[]>([]);
  const [text, setText] = useState("");
  const socket = useMemo(()=>getSocket(userId), [userId]);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch(API + "/messages/" + match.match_id, { headers: { Authorization:"Bearer "+token }})
      .then(r=>r.json()).then(setMsgs);
  }, [match, token]);

  useEffect(() => {
    const onMsg = (payload:any) => {
      if (payload.matchId === match.match_id) {
        setMsgs(prev => prev.concat([{ sender_id: payload.from, body: payload.body, sent_at: new Date().toISOString() }]));
      }
    };
    socket.on("message", onMsg);
    return () => { socket.off("message", onMsg); };
  }, [socket, match]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [msgs]);

  async function send() {
    if (!text.trim()) return;
    const r = await fetch(API + "/messages/" + match.match_id, {
      method: "POST",
      headers: { "Content-Type":"application/json", Authorization:"Bearer "+token },
      body: JSON.stringify({ body: text })
    });
    if (r.ok) {
      setMsgs(prev => prev.concat([{ sender_id: userId, body: text, sent_at: new Date().toISOString() }]));
      setText("");
    }
  }

  return (
    <div className="max-w-3xl mx-auto p-4">
      <div className="card">
        <div className="flex items-center gap-3 p-4 border-b">
          <img src={match.gender === "male" ? maleImg : femaleImg} alt={match.gender} className="w-10 h-10 rounded-xl"/>
          <div className="font-semibold">Chat with {match.name}</div>
        </div>
        <div ref={listRef} className="h-96 overflow-y-auto p-4 space-y-2 bg-slate-50 rounded-b-2xl">
          {msgs.map((m, i) => {
            const mine = m.sender_id === userId;
            return (
              <div key={i} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[75%] px-3 py-2 rounded-2xl ${mine ? "bg-blue-600 text-white rounded-br-sm" : "bg-white rounded-bl-sm shadow"} `}>
                  {m.body}
                </div>
              </div>
            );
          })}
        </div>
        <div className="p-3 border-t flex items-center gap-2">
          <input
            className="input"
            placeholder="Type a message..."
            value={text}
            onChange={(e)=>setText(e.target.value)}
            onKeyDown={(e)=>{ if (e.key==='Enter') send(); }}
          />
          <button onClick={send} className="btn btn-primary">Send</button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const { token, setToken, userId, setUserId } = useAuth();
  const me = useMe(token);
  const [matchOpen, setMatchOpen] = useState<any | null>(null);
  const [view, setView] = useState<"browse"|"matches">("browse");

  if (!token || !userId) {
    return <Login onAuthed={() => window.location.reload()} />;
  }

  const logout = () => {
    localStorage.clear();
    setToken(null); setUserId(null);
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header me={me} onSetView={setView} onLogout={logout} />
      {matchOpen ? (
        <Chat token={token} userId={userId!} match={matchOpen} />
      ) : (view==="browse" ? (
        <Browse token={token} />
      ) : (
        <Matches token={token} onOpenChat={setMatchOpen} />
      ))}
    </div>
  );
}
