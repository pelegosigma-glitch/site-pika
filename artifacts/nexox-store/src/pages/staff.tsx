import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";

const BASE = () => import.meta.env.BASE_URL.replace(/\/$/, "");

type StaffUser = { username: string; email: string; token: string };

type Ticket = {
  id: number;
  clientName: string;
  clientEmail: string;
  subject: string;
  status: string;
  createdAt: string;
};

type Message = {
  id: number;
  senderType: "client" | "staff";
  senderName: string;
  message: string;
  createdAt: string;
};

type TicketDetail = Ticket & { messages: Message[] };

function statusLabel(s: string) {
  if (s === "open") return { label: "Aberto", cls: "bg-blue-500/20 text-blue-400" };
  if (s === "in_progress") return { label: "Em Andamento", cls: "bg-yellow-500/20 text-yellow-400" };
  return { label: "Encerrado", cls: "bg-zinc-500/20 text-zinc-400" };
}

export default function StaffPage() {
  const [staffUser, setStaffUser] = useState<StaffUser | null>(null);
  const [tab, setTab] = useState<"login" | "register">("login");

  useEffect(() => {
    const saved = localStorage.getItem("nexox_staff_user");
    if (saved) try { setStaffUser(JSON.parse(saved)); } catch {}
  }, []);

  const handleLogin = (user: StaffUser) => {
    localStorage.setItem("nexox_staff_user", JSON.stringify(user));
    setStaffUser(user);
  };

  const handleLogout = () => {
    localStorage.removeItem("nexox_staff_user");
    setStaffUser(null);
  };

  return (
    <div className="min-h-screen bg-black text-white font-sans relative">
      <div className="absolute inset-0 bg-gradient-to-br from-black via-zinc-900 to-zinc-800 opacity-90" />

      <header className="relative z-10 border-b border-white/10 backdrop-blur-xl bg-white/5">
        <div className="max-w-5xl mx-auto flex items-center justify-between px-8 py-5">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-xl group-hover:scale-105 transition-transform">
              <img src={`${BASE()}/logo.png`} alt="logo" className="w-7 h-7 object-contain" />
            </div>
            <span className="font-black text-lg">NEXOX GROUP</span>
          </Link>
          <div className="flex items-center gap-3">
            {staffUser && (
              <span className="text-zinc-400 text-sm">{staffUser.username}</span>
            )}
            <span className="text-zinc-400 text-sm">Painel Staff</span>
            {staffUser && (
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-xl border border-white/10 hover:bg-white/10 transition text-sm"
              >
                Sair
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="relative z-10 max-w-5xl mx-auto px-8 py-12">
        {!staffUser ? (
          <StaffAuth tab={tab} setTab={setTab} onLogin={handleLogin} />
        ) : (
          <StaffDashboard staffUser={staffUser} />
        )}
      </div>
    </div>
  );
}

// ── AUTH ─────────────────────────────────────────
function StaffAuth({
  tab,
  setTab,
  onLogin,
}: {
  tab: "login" | "register";
  setTab: (t: "login" | "register") => void;
  onLogin: (u: StaffUser) => void;
}) {
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);

  const handleLogin = async () => {
    setLoading(true); setMsg(""); setIsError(false);
    try {
      const res = await fetch(`${BASE()}/api/staff/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email, password: form.password }),
      });
      const data = await res.json();
      if (!res.ok) { setMsg(data.error); setIsError(true); setLoading(false); return; }
      onLogin(data);
    } catch {
      setMsg("Erro de conexão."); setIsError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setLoading(true); setMsg(""); setIsError(false);
    try {
      const res = await fetch(`${BASE()}/api/staff/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) { setMsg(data.error); setIsError(true); setLoading(false); return; }
      setMsg(data.message); setIsError(false);
      setTimeout(() => setTab("login"), 2000);
    } catch {
      setMsg("Erro de conexão."); setIsError(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto">
      <h1 className="text-3xl font-black mb-8 text-center">Acesso Staff</h1>

      <div className="flex rounded-2xl border border-white/10 bg-white/5 p-1 mb-6">
        <button
          onClick={() => setTab("login")}
          className={`flex-1 py-2.5 rounded-xl font-bold text-sm transition-all ${tab === "login" ? "bg-white text-black" : "text-zinc-400 hover:text-white"}`}
        >
          Entrar
        </button>
        <button
          onClick={() => setTab("register")}
          className={`flex-1 py-2.5 rounded-xl font-bold text-sm transition-all ${tab === "register" ? "bg-white text-black" : "text-zinc-400 hover:text-white"}`}
        >
          Solicitar Acesso
        </button>
      </div>

      <div className="rounded-[28px] border border-white/10 bg-white/5 backdrop-blur-2xl p-8 space-y-4">
        {tab === "register" && (
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Username</label>
            <input
              type="text"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="staff_user"
              className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/10 text-white placeholder-zinc-600 focus:outline-none focus:border-white/30 transition"
            />
          </div>
        )}
        <div>
          <label className="block text-sm text-zinc-400 mb-2">Email</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="staff@nexox.com"
            className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/10 text-white placeholder-zinc-600 focus:outline-none focus:border-white/30 transition"
          />
        </div>
        <div>
          <label className="block text-sm text-zinc-400 mb-2">Senha</label>
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="••••••••"
            onKeyDown={(e) => e.key === "Enter" && (tab === "login" ? handleLogin() : handleRegister())}
            className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/10 text-white placeholder-zinc-600 focus:outline-none focus:border-white/30 transition"
          />
        </div>

        {msg && (
          <p className={`text-sm ${isError ? "text-red-400" : "text-green-400"}`}>{msg}</p>
        )}

        <button
          onClick={tab === "login" ? handleLogin : handleRegister}
          disabled={loading}
          className="w-full py-3 rounded-2xl bg-white text-black font-black hover:scale-[1.02] transition disabled:opacity-50"
        >
          {loading ? "Aguarde..." : tab === "login" ? "Entrar" : "Solicitar Acesso"}
        </button>

        {tab === "register" && (
          <p className="text-zinc-500 text-xs text-center">
            Sua conta será ativada após aprovação do administrador.
          </p>
        )}
      </div>
    </div>
  );
}

// ── DASHBOARD ────────────────────────────────────
function StaffDashboard({ staffUser }: { staffUser: StaffUser }) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selected, setSelected] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const bottomRef = useRef<HTMLDivElement>(null);

  const headers = { "x-staff-token": staffUser.token };

  useEffect(() => { fetchTickets(); }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selected?.messages]);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE()}/api/staff/tickets`, { headers });
      const data = await res.json();
      if (res.ok) setTickets(data);
    } finally {
      setLoading(false);
    }
  };

  const openTicket = async (t: Ticket) => {
    const res = await fetch(`${BASE()}/api/staff/tickets/${t.id}`, { headers });
    const data = await res.json();
    if (res.ok) setSelected(data);
  };

  const sendReply = async () => {
    if (!reply.trim() || !selected) return;
    setSending(true);
    try {
      const res = await fetch(`${BASE()}/api/staff/tickets/${selected.id}/messages`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ message: reply }),
      });
      const data = await res.json();
      if (res.ok) {
        setSelected((prev) => prev ? { ...prev, messages: [...prev.messages, data] } : prev);
        setReply("");
      }
    } finally {
      setSending(false);
    }
  };

  const changeStatus = async (status: string) => {
    if (!selected) return;
    await fetch(`${BASE()}/api/staff/tickets/${selected.id}/status`, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setSelected((prev) => prev ? { ...prev, status } : prev);
    setTickets((prev) => prev.map((t) => t.id === selected.id ? { ...t, status } : t));
  };

  const filtered = filterStatus === "all" ? tickets : tickets.filter((t) => t.status === filterStatus);

  const countByStatus = (s: string) => tickets.filter((t) => t.status === s).length;

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-black">Tickets de Suporte</h1>
        <button onClick={fetchTickets} className="px-4 py-2 rounded-xl border border-white/10 hover:bg-white/10 transition text-sm">
          Atualizar
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: "Abertos", status: "open", cls: "text-blue-400" },
          { label: "Em Andamento", status: "in_progress", cls: "text-yellow-400" },
          { label: "Encerrados", status: "closed", cls: "text-zinc-400" },
        ].map((s) => (
          <div key={s.status} className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center">
            <p className={`text-3xl font-black ${s.cls}`}>{countByStatus(s.status)}</p>
            <p className="text-zinc-400 text-xs mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Lista de tickets */}
        <div>
          <div className="flex gap-2 mb-4 flex-wrap">
            {["all", "open", "in_progress", "closed"].map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${filterStatus === s ? "bg-white text-black" : "border border-white/10 hover:bg-white/10"}`}
              >
                {s === "all" ? "Todos" : statusLabel(s).label}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="text-zinc-400 text-sm">Carregando...</p>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-zinc-500 text-sm">
              Nenhum ticket encontrado.
            </div>
          ) : (
            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {filtered.map((t) => {
                const st = statusLabel(t.status);
                return (
                  <button
                    key={t.id}
                    onClick={() => openTicket(t)}
                    className={`w-full text-left rounded-2xl border p-4 transition hover:bg-white/10 ${selected?.id === t.id ? "border-white/30 bg-white/10" : "border-white/10 bg-white/5"}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm truncate">#{t.id} — {t.subject}</p>
                        <p className="text-zinc-400 text-xs truncate">{t.clientName} · {t.clientEmail}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded-lg text-xs font-bold shrink-0 ${st.cls}`}>{st.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Chat do ticket selecionado */}
        <div>
          {!selected ? (
            <div className="rounded-[28px] border border-white/10 bg-white/5 p-12 text-center text-zinc-500 text-sm">
              Selecione um ticket para ver as mensagens.
            </div>
          ) : (
            <div className="rounded-[28px] border border-white/10 bg-white/5 flex flex-col" style={{ height: "500px" }}>
              {/* Header do chat */}
              <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
                <div>
                  <p className="font-bold text-sm">#{selected.id} — {selected.subject}</p>
                  <p className="text-zinc-400 text-xs">{selected.clientName} · {selected.clientEmail}</p>
                </div>
                <select
                  value={selected.status}
                  onChange={(e) => changeStatus(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-black/40 border border-white/10 text-white text-xs focus:outline-none focus:border-white/30 transition"
                >
                  <option value="open" className="bg-zinc-900">Aberto</option>
                  <option value="in_progress" className="bg-zinc-900">Em Andamento</option>
                  <option value="closed" className="bg-zinc-900">Encerrado</option>
                </select>
              </div>

              {/* Mensagens */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {selected.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex gap-2 ${msg.senderType === "staff" ? "flex-row-reverse" : ""}`}
                  >
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${msg.senderType === "staff" ? "bg-white text-black" : "bg-zinc-700"}`}>
                      {msg.senderType === "staff" ? "S" : msg.senderName[0]?.toUpperCase()}
                    </div>
                    <div
                      className={`rounded-2xl px-3 py-2 max-w-[78%] text-sm ${
                        msg.senderType === "staff"
                          ? "bg-white text-black rounded-tr-none"
                          : "bg-zinc-900 border border-white/10 rounded-tl-none"
                      }`}
                    >
                      <p className={`text-xs font-bold mb-0.5 ${msg.senderType === "staff" ? "text-black/50" : "text-zinc-500"}`}>
                        {msg.senderType === "staff" ? `Staff · ${msg.senderName}` : msg.senderName}
                      </p>
                      <p>{msg.message}</p>
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>

              {/* Input de resposta */}
              {selected.status !== "closed" ? (
                <div className="px-4 py-3 border-t border-white/10 flex gap-2">
                  <input
                    type="text"
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && sendReply()}
                    placeholder="Responder..."
                    className="flex-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white placeholder-zinc-600 focus:outline-none focus:border-white/30 transition text-sm"
                  />
                  <button
                    onClick={sendReply}
                    disabled={sending || !reply.trim()}
                    className="px-4 py-2 rounded-xl bg-white text-black font-bold text-sm hover:scale-105 transition disabled:opacity-50"
                  >
                    Enviar
                  </button>
                </div>
              ) : (
                <div className="px-4 py-3 border-t border-white/10 text-center text-zinc-500 text-xs">
                  Ticket encerrado
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
