import { useState } from "react";
import { Link } from "wouter";
import { QRCodeSVG } from "qrcode.react";
import { generatePixPayload } from "@/lib/pix";

const PIX_KEY = "9773c174-4a12-4099-9232-2ee3b79add8f";
const MERCHANT_NAME = "NEXOX GROUP";
const MERCHANT_CITY = "SAO PAULO";
const BASE = () => import.meta.env.BASE_URL.replace(/\/$/, "");

function priceToNumber(price: string): number {
  return parseFloat(price.replace("R$ ", "").replace(",", "."));
}

type Plan = { name: string; price: string; planId: string; popular?: boolean };
type ModalState =
  | { step: "plans"; product: "rage" | "lite" }
  | { step: "pix"; product: "rage" | "lite"; plan: Plan }
  | { step: "key"; key: string; plan: Plan }
  | null;

const ragePlans: Plan[] = [
  { name: "Diário",     price: "R$ 5,00",  planId: "rage-diario" },
  { name: "Semanal",    price: "R$ 15,00", planId: "rage-semanal" },
  { name: "15 Dias",    price: "R$ 20,00", planId: "rage-15dias" },
  { name: "Mensal",     price: "R$ 30,00", planId: "rage-mensal", popular: true },
  { name: "Trimensal",  price: "R$ 43,99", planId: "rage-trimensal" },
  { name: "Permanente", price: "R$ 50,00", planId: "rage-permanente" },
];

const litePlans: Plan[] = [
  { name: "Diário",     price: "R$ 4,00",  planId: "lite-diario" },
  { name: "Semanal",    price: "R$ 13,00", planId: "lite-semanal" },
  { name: "Mensal",     price: "R$ 27,00", planId: "lite-mensal", popular: true },
  { name: "Permanente", price: "R$ 45,90", planId: "lite-permanente" },
];

const rageFeatures = [
  "Aim Assist Avançado",
  "ESP / Wallhack Visual",
  "No Recoil Premium",
  "Radar Hack",
  "Speed Hack",
  "Bhop Integrado",
  "Menu Ultra Clean",
  "Atualização Diária",
  "Anti-Ban Avançado",
  "Suporte Prioritário 24h",
];

const liteFeatures = [
  "Aim Assist Suave",
  "ESP Básico",
  "No Recoil",
  "Menu Clean",
  "Atualização Semanal",
  "Anti-Ban Básico",
  "Suporte 24h",
];

const freeFeatures = [
  "Aim Assist Básico",
  "No Recoil Simples",
  "Menu Limitado",
  "Atualização Mensal",
  "Suporte por Ticket",
];

type CouponData = { id: number; code: string; discountType: string; discountValue: number };

export default function ProdutosPage() {
  const [tab, setTab] = useState<"rage" | "lite" | "free">("rage");
  const [modal, setModal] = useState<ModalState>(null);
  const [buyerName, setBuyerName] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [couponData, setCouponData] = useState<CouponData | null>(null);
  const [couponError, setCouponError] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);

  const closeModal = () => {
    setModal(null); setBuyerName(""); setError(""); setCopied(false);
    setCouponCode(""); setCouponData(null); setCouponError("");
  };

  const copyPix = () => {
    navigator.clipboard.writeText(PIX_KEY);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const applyDiscount = (originalAmount: number): number => {
    if (!couponData) return originalAmount;
    if (couponData.discountType === "percent") {
      return Math.max(0.01, originalAmount * (1 - couponData.discountValue / 100));
    }
    return Math.max(0.01, originalAmount - couponData.discountValue);
  };

  const validateCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true); setCouponError(""); setCouponData(null);
    try {
      const res = await fetch(`${BASE()}/api/coupons/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode }),
      });
      const data = await res.json();
      if (!res.ok) { setCouponError(data.error); setCouponLoading(false); return; }
      setCouponData(data);
    } catch {
      setCouponError("Erro ao validar cupom.");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (modal?.step !== "pix") return;
    if (!buyerName.trim()) { setError("Informe seu nome para receber a key."); return; }
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${BASE()}/api/keys/take`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: modal.plan.planId, buyerName: buyerName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erro ao buscar sua key. Contate o suporte."); setLoading(false); return; }
      // Marcar cupom como usado
      if (couponData) {
        await fetch(`${BASE()}/api/coupons/use`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: couponData.code }),
        }).catch(() => {});
      }
      const purchase = {
        plan: modal.plan.name,
        planId: modal.plan.planId,
        price: modal.plan.price,
        product: modal.product === "rage" ? "RAGE PANEL" : "LITE PANEL",
        key: data.key,
        buyerName: buyerName.trim(),
        date: new Date().toISOString(),
      };
      const existing = JSON.parse(localStorage.getItem("nexox_purchases") ?? "[]");
      localStorage.setItem("nexox_purchases", JSON.stringify([purchase, ...existing]));
      setModal({ step: "key", key: data.key, plan: modal.plan });
    } catch {
      setError("Erro de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const copyKey = (key: string) => {
    navigator.clipboard.writeText(key);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const plans = tab === "rage" ? ragePlans : litePlans;

  return (
    <div className="min-h-screen bg-black text-white font-sans relative">
      <div className="absolute inset-0 bg-gradient-to-br from-black via-zinc-900 to-zinc-700" />
      <div className="absolute inset-0 opacity-10">
        <div className="w-full h-full bg-[linear-gradient(rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.08)_1px,transparent_1px)] bg-[size:40px_40px]" />
      </div>

      {/* HEADER */}
      <header className="relative z-10 border-b border-white/10 backdrop-blur-xl bg-white/5 sticky top-0">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-8 py-4">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-xl group-hover:scale-105 transition-transform">
              <img src={`${BASE()}/logo.png`} alt="logo" className="w-7 h-7 object-contain" />
            </div>
            <span className="font-black text-lg">NEXOX GROUP</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm text-zinc-400">
            <Link to="/" className="hover:text-white transition">Início</Link>
            <Link to="/produtos" className="text-white font-bold">Produtos</Link>
            <Link to="/tickets" className="hover:text-white transition">Suporte</Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link to="/minhas-compras" className="px-4 py-2 rounded-xl border border-white/10 hover:bg-white/10 transition text-sm">
              Minhas Compras
            </Link>
            <Link to="/tickets" className="px-4 py-2 rounded-xl bg-white text-black font-bold hover:scale-105 transition text-sm">
              Suporte
            </Link>
          </div>
        </div>
      </header>

      <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
        {/* TÍTULO */}
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/10 bg-white/5 mb-5 text-sm text-zinc-300">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            Entrega automática via PIX • Online agora
          </div>
          <h1 className="text-5xl font-black mb-4">Escolha seu Painel</h1>
          <p className="text-zinc-400 text-lg max-w-xl mx-auto">
            Selecione o produto e o plano ideal para você. Pagamento via PIX com entrega instantânea da key.
          </p>
        </div>

        {/* TABS */}
        <div className="flex justify-center mb-12">
          <div className="flex rounded-2xl border border-white/10 bg-white/5 p-1.5 gap-1">
            {(["rage", "lite", "free"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-8 py-3 rounded-xl font-black text-sm transition-all ${tab === t ? "bg-white text-black shadow-lg scale-[1.02]" : "text-zinc-400 hover:text-white"}`}
              >
                {t === "rage" ? "RAGE PANEL" : t === "lite" ? "LITE PANEL" : "CHEAT FREE"}
              </button>
            ))}
          </div>
        </div>

        {/* RAGE / LITE */}
        {(tab === "rage" || tab === "lite") && (
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Features */}
            <div className="rounded-[28px] border border-white/10 bg-white/5 backdrop-blur-xl p-8">
              <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center mb-6 shadow-xl">
                <img src={`${BASE()}/logo.png`} alt="logo" className="w-10 h-10 object-contain" />
              </div>
              <h2 className="text-2xl font-black mb-2">
                {tab === "rage" ? "RAGE PANEL" : "LITE PANEL"}
              </h2>
              <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
                {tab === "rage"
                  ? "Versão completa com todos os recursos premium. Máxima performance e funções avançadas."
                  : "Versão otimizada, mais leve e perfeita para qualquer configuração de PC."}
              </p>
              <div className="space-y-2">
                {(tab === "rage" ? rageFeatures : liteFeatures).map((f) => (
                  <div key={f} className="flex items-center gap-2 text-sm">
                    <div className="w-4 h-4 rounded-full bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                      <div className="w-1.5 h-1.5 rounded-full bg-white" />
                    </div>
                    <span className="text-zinc-300">{f}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Plans */}
            <div className="lg:col-span-2 grid sm:grid-cols-2 gap-4">
              {plans.map((plan) => (
                <div
                  key={plan.planId}
                  className={`relative rounded-[24px] border p-6 flex flex-col justify-between transition-all hover:scale-[1.02] cursor-pointer group ${
                    plan.popular
                      ? "border-white/40 bg-white/10 shadow-[0_0_40px_rgba(255,255,255,0.08)]"
                      : "border-white/10 bg-white/5 hover:bg-white/10"
                  }`}
                  onClick={() => setModal({ step: "pix", product: tab as "rage" | "lite", plan })}
                >
                  {plan.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-white text-black text-xs font-black">
                      MAIS POPULAR
                    </div>
                  )}
                  <div>
                    <h3 className="text-xl font-black mb-1">{plan.name}</h3>
                    <p className="text-zinc-400 text-xs">Key de acesso {tab === "rage" ? "RAGE" : "LITE"}</p>
                  </div>
                  <div className="mt-6 flex items-end justify-between">
                    <span className="text-3xl font-black">{plan.price}</span>
                    <div className="px-4 py-2 rounded-xl bg-white text-black font-bold text-sm group-hover:scale-105 transition">
                      Comprar
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* FREE */}
        {tab === "free" && (
          <div className="max-w-2xl mx-auto">
            <div className="rounded-[28px] border border-white/10 bg-white/5 backdrop-blur-xl p-10 text-center">
              <div className="w-20 h-20 rounded-3xl bg-white flex items-center justify-center mx-auto mb-6 shadow-2xl">
                <img src={`${BASE()}/logo.png`} alt="logo" className="w-12 h-12 object-contain" />
              </div>
              <h2 className="text-3xl font-black mb-3">CHEAT FREE</h2>
              <p className="text-zinc-400 mb-8 leading-relaxed max-w-sm mx-auto">
                Versão gratuita para testar o sistema NEXOX. Funcionalidades limitadas, sem custo algum.
              </p>
              <div className="grid grid-cols-2 gap-3 mb-8 text-left max-w-sm mx-auto">
                {freeFeatures.map((f) => (
                  <div key={f} className="flex items-center gap-2 text-sm">
                    <div className="w-4 h-4 rounded-full bg-zinc-700 flex items-center justify-center shrink-0">
                      <div className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
                    </div>
                    <span className="text-zinc-300">{f}</span>
                  </div>
                ))}
              </div>
              <Link
                to="/cheat-free"
                className="inline-block px-10 py-4 rounded-2xl bg-white text-black font-black hover:scale-105 transition text-lg"
              >
                Baixar Grátis
              </Link>
              <p className="text-zinc-500 text-xs mt-4">Sem cadastro • Sem pagamento • Imediato</p>
            </div>

            <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-6 text-center">
              <p className="text-zinc-400 text-sm mb-3">Quer mais recursos? Experimente o plano completo!</p>
              <button
                onClick={() => setTab("rage")}
                className="px-6 py-2.5 rounded-xl border border-white/20 hover:bg-white hover:text-black transition font-bold text-sm"
              >
                Ver RAGE PANEL →
              </button>
            </div>
          </div>
        )}

        {/* GARANTIAS */}
        <div className="mt-16 grid md:grid-cols-3 gap-4">
          {[
            { icon: "⚡", title: "Entrega Instantânea", desc: "Receba sua key logo após confirmar o pagamento via PIX." },
            { icon: "🛡️", title: "Anti-Ban Integrado", desc: "Sistema de proteção avançado para manter sua conta segura." },
            { icon: "🎧", title: "Suporte 24h", desc: "Nossa equipe de staff está sempre disponível para te ajudar." },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-white/10 bg-white/5 p-6 text-center">
              <div className="text-3xl mb-3">{item.icon}</div>
              <h3 className="font-black mb-2">{item.title}</h3>
              <p className="text-zinc-400 text-sm">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* MODAL */}
      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm px-4"
          onClick={(e) => e.target === e.currentTarget && closeModal()}
        >
          <div className="w-full max-w-md rounded-[32px] border border-white/10 bg-zinc-950 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-8 pt-8 pb-4">
              <div>
                {modal.step === "pix" && (
                  <>
                    <p className="text-xs text-zinc-500 mb-1">
                      {modal.product === "rage" ? "RAGE" : "LITE"} — {modal.plan.name}
                    </p>
                    <h2 className="text-2xl font-black">Pagar via PIX</h2>
                  </>
                )}
                {modal.step === "key" && (
                  <h2 className="text-2xl font-black text-green-400">Compra Confirmada!</h2>
                )}
              </div>
              <button onClick={closeModal} className="rounded-xl bg-zinc-800 hover:bg-red-500 px-3 py-2 text-sm font-bold transition">✕</button>
            </div>
            <div className="px-8 pb-8">
              {modal.step === "pix" && (() => {
                const originalAmount = priceToNumber(modal.plan.price);
                const finalAmount = applyDiscount(originalAmount);
                const hasDiscount = couponData !== null;
                const txId = `NEXOX${modal.plan.planId.toUpperCase().replace(/-/g, "")}`;
                const pixPayload = generatePixPayload({ pixKey: PIX_KEY, amount: finalAmount, merchantName: MERCHANT_NAME, merchantCity: MERCHANT_CITY, txId });
                return (
                  <div className="space-y-4">
                    <div className="rounded-2xl bg-white/5 border border-white/10 p-4 flex items-center justify-between">
                      <div>
                        <p className="text-zinc-400 text-xs mb-0.5">Plano</p>
                        <p className="font-black text-lg">{modal.plan.name}</p>
                      </div>
                      <div className="text-right">
                        {hasDiscount && (
                          <p className="text-zinc-500 text-xs line-through">{modal.plan.price}</p>
                        )}
                        <p className={`text-2xl font-black ${hasDiscount ? "text-green-400" : ""}`}>
                          R$ {finalAmount.toFixed(2).replace(".", ",")}
                        </p>
                        {hasDiscount && (
                          <p className="text-green-400 text-xs">
                            -{couponData!.discountType === "percent" ? `${couponData!.discountValue}%` : `R$ ${couponData!.discountValue}`}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* CUPOM */}
                    <div>
                      <p className="text-zinc-400 text-xs mb-2">Cupom de desconto (opcional):</p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={couponCode}
                          onChange={(e) => { setCouponCode(e.target.value.toUpperCase()); setCouponData(null); setCouponError(""); }}
                          onKeyDown={(e) => e.key === "Enter" && validateCoupon()}
                          placeholder="EX: DESCONTO10"
                          disabled={!!couponData}
                          className="flex-1 px-3 py-2.5 rounded-xl bg-black/40 border border-white/10 text-white placeholder-zinc-600 focus:outline-none focus:border-white/30 transition text-sm font-mono disabled:opacity-50"
                        />
                        {couponData ? (
                          <button onClick={() => { setCouponData(null); setCouponCode(""); }} className="px-3 py-2 rounded-xl bg-red-500/20 text-red-400 font-bold text-xs transition hover:bg-red-500/30">
                            ✕
                          </button>
                        ) : (
                          <button onClick={validateCoupon} disabled={couponLoading || !couponCode.trim()} className="px-4 py-2 rounded-xl bg-zinc-700 hover:bg-zinc-600 font-bold text-xs transition disabled:opacity-50">
                            {couponLoading ? "..." : "Aplicar"}
                          </button>
                        )}
                      </div>
                      {couponError && <p className="text-red-400 text-xs mt-1">{couponError}</p>}
                      {couponData && (
                        <p className="text-green-400 text-xs mt-1">✓ Cupom {couponData.code} aplicado!</p>
                      )}
                    </div>

                    <div className="flex flex-col items-center gap-2">
                      <p className="text-zinc-400 text-sm">Escaneie com o app do seu banco:</p>
                      <div className="p-4 rounded-2xl bg-white shadow-2xl">
                        <QRCodeSVG value={pixPayload} size={180} bgColor="#ffffff" fgColor="#000000" level="M" />
                      </div>
                    </div>
                    <div>
                      <p className="text-zinc-400 text-xs mb-2">Ou copie a chave PIX:</p>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 font-mono text-xs text-white truncate">{PIX_KEY}</div>
                        <button onClick={copyPix} className={`px-3 py-2 rounded-xl font-bold text-xs transition shrink-0 ${copied ? "bg-green-500 text-white" : "bg-zinc-700 hover:bg-zinc-600"}`}>
                          {copied ? "Copiado!" : "Copiar"}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm text-zinc-400 mb-2">Seu nome (para registrar a compra):</label>
                      <input
                        type="text"
                        value={buyerName}
                        onChange={(e) => setBuyerName(e.target.value)}
                        placeholder="Ex: João Silva"
                        className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/10 text-white placeholder-zinc-600 focus:outline-none focus:border-white/30 transition"
                      />
                    </div>
                    {error && <p className="text-red-400 text-sm">{error}</p>}
                    <button onClick={handleConfirmPayment} disabled={loading} className="w-full py-4 rounded-2xl bg-white text-black font-black hover:scale-[1.02] transition disabled:opacity-50">
                      {loading ? "Verificando..." : "Já paguei — Receber minha key"}
                    </button>
                    <button onClick={closeModal} className="w-full text-center text-zinc-500 text-sm hover:text-white transition">← Voltar</button>
                  </div>
                );
              })()}
              {modal.step === "key" && (
                <div className="space-y-5">
                  <div className="text-center">
                    <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-3">
                      <svg className="w-8 h-8 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <p className="text-zinc-400 text-sm">Plano <strong className="text-white">{modal.plan.name}</strong> ativado!</p>
                  </div>
                  <div>
                    <p className="text-zinc-400 text-sm mb-2">Sua key de acesso:</p>
                    <div className="px-4 py-4 rounded-xl bg-black/60 border border-green-500/30 font-mono text-green-400 text-center text-lg font-black tracking-widest">
                      {modal.key}
                    </div>
                    <button onClick={() => copyKey(modal.key)} className={`mt-3 w-full py-3 rounded-2xl font-bold transition ${copied ? "bg-green-500 text-white" : "bg-white text-black hover:scale-[1.02]"}`}>
                      {copied ? "Copiado!" : "Copiar Key"}
                    </button>
                  </div>
                  <div className="rounded-2xl bg-zinc-900 border border-white/5 p-4 text-sm text-zinc-400">
                    <strong className="text-white">Guarde sua key!</strong> Ela é única e não pode ser recuperada depois.
                  </div>
                  <button onClick={closeModal} className="w-full text-center text-zinc-500 text-sm hover:text-white transition">Fechar</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
