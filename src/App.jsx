import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";

const ease = [0.22, 1, 0.36, 1];
const BASE = import.meta.env.BASE_URL;
const M = `${BASE}m/`;
const JOB = "https://jobs.ashbyhq.com/cluely/8df702c4-22fc-4797-9c92-2df9e6f096c2";
const HC = "https://support.cluely.com/en/articles/";
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Every quote below was copied word for word from cluely.com and support.cluely.com on 7 Dec 2026. */
const SRC = {
  helpCancel: { name: "Help center: Cancel Subscription", url: `${HC}11128019-cancel-subscription` },
  policyCancel: { name: "Policy page: Cancellation Policy", url: "https://cluely.com/terms/cancellation-policy" },
  helpRefund: { name: "Help center: Refund Policy", url: `${HC}11128040-refund-policy` },
  policyRefund: { name: "Policy page: Refund Policy", url: "https://cluely.com/terms/refund-policy" },
  helpImp: { name: "Help center: Refund Policy", url: `${HC}11128040-refund-policy` },
  helpPlans: { name: "Help center: Manage your subscription", url: `${HC}12026933-how-can-i-manage-my-cluely-subscription-including-switching-plans-and-requesting-refunds` },
  helpSupport: { name: "Help center: Do you have customer support?", url: `${HC}11128003-do-you-have-customer-support` },
};

const HERO = [
  { word: "right away.", src: "Your help center says", quote: "Canceling your subscription cancels your access to Pro features immediately." },
  { word: "at month end.", src: "Your policy page says", quote: "You will continue to have access to the paid features until the end of that cycle." },
];

const PAIRS = [
  {
    q: "If I cancel, when does Pro stop?",
    a: { s: SRC.helpCancel, t: "Canceling your subscription cancels your access to Pro features immediately." },
    b: { s: SRC.policyCancel, t: "You will continue to have access to the paid features until the end of that cycle." },
    why: "One says today. The other says the end of the month. A customer who reads both has no idea which is true.",
  },
  {
    q: "What do I need for a refund?",
    a: { s: SRC.helpRefund, t: "We offer a 24-hour refund policy for system-level restrictions such that Cluely does not work on your computer." },
    b: { s: SRC.policyRefund, t: "We offer a 24-hour refund policy for our software subscription ONLY in the condition that you are able to show video evidence that it is not working on your computer." },
    why: "Only the policy page asks for a video. So people send a refund email with no video, and it bounces back and forth.",
  },
  {
    q: "How long until I get my money back?",
    a: { s: SRC.helpRefund, t: "You can expect the refund within 5–10 business days after submitting the request." },
    b: { s: SRC.policyRefund, t: "Refunds will be processed within 5-7 business days." },
    why: "Small, but it makes for an angry email on day eight.",
  },
];

const TICKETS = [
  {
    id: "cancel",
    who: "Maya",
    tag: "Cancelling",
    msg: "I cancelled yesterday and Pro already stopped working. I thought I had it until the end of the month?",
    found: [PAIRS[0].a, PAIRS[0].b],
    reply: `Hi Maya, sorry for the mix-up.

Our help page says Pro stops right away, but our policy says you keep Pro until the end of the month you paid for. The policy is the rule.

I've passed your account to the team to switch Pro back on, and I'll write back here as soon as it's done.

Thanks for your patience!`,
    note: "Written for the policy page's rule. If Pro is meant to stop right away, this reply flips, and the policy page is the one to change.",
  },
  {
    id: "refund",
    who: "Leo",
    tag: "Refund",
    msg: "Cluely won't open on my laptop at all. I bought it this morning. Can I get my money back?",
    found: [PAIRS[1].a, PAIRS[1].b],
    reply: `Hi Leo, sorry Cluely isn't opening for you.

You bought it today, so you can get a refund. Just reply with:
1. the email you signed up with
2. a short screen recording of what happens when you open Cluely

Once it's approved, the money should be back in 5 to 10 business days.`,
    note: "Asks for the video (the policy page's rule) and quotes the longer wait, so support never promises less than it delivers.",
  },
  {
    id: "imp",
    who: "Sam",
    tag: "Strange charge",
    msg: "There's a charge from CluelyAI on my card, but I can't find it anywhere in my account.",
    found: [{ s: SRC.helpImp, t: "If your invoice is from CluelyAI, you need to contact the other company. We are Cluely.com." }],
    reply: `Hi Sam, thanks for checking with us.

That charge is from CluelyAI, a different company. We're not connected to them. We're Cluely.com.

Please contact CluelyAI to dispute it.

If you also have an account with us, send me the email you signed up with and I'll check it.`,
    note: "Same facts as your help article, just shorter, and it leaves a door open in case they really are a Cluely.com customer.",
  },
  {
    id: "plan",
    who: "Priya",
    tag: "Change plan",
    msg: "Can I switch from monthly to yearly right now? The yearly price is way better.",
    found: [{ s: SRC.helpPlans, t: "Currently, Cluely does not offer a direct upgrade option from a monthly to an annual subscription." }],
    reply: `Hi Priya, good call, yearly does work out cheaper!

You can't switch in one click yet, so here's the way to do it:
1. Cancel your monthly plan in Settings > Billing
2. When your current month ends, buy the yearly plan

You keep Pro until your month is up.`,
    note: "Turns the help article's steps into two lines a person can follow on their phone.",
  },
];

const MEDIA = [
  { kind: "video", src: `${M}meeting-left.mp4`, label: "On a call" },
  { kind: "img", src: `${M}dock.png`, label: "Not in your dock" },
  { kind: "video", src: `${M}meeting-right.mp4`, label: "Answers in real time" },
  { kind: "img", src: `${M}event-log.png`, label: "Not in your event log" },
  { kind: "img", src: `${M}activity-monitor.png`, label: "Not in Activity Monitor" },
  { kind: "img", src: `${M}screen-share.png`, label: "Hidden on screen share" },
];
const APPS = ["zoom", "meet", "teams", "slack", "webex"];

function useSmoothScroll() {
  useEffect(() => {
    if (reduced()) return;
    let lenis, id = 0, alive = true;
    const onClick = (e) => {
      const a = e.target.closest('a[href^="#"]');
      const href = a?.getAttribute("href");
      if (!a || !href || href === "#" || !lenis) return;
      const el = document.querySelector(href);
      if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -84 }); }
    };
    import("lenis").then(({ default: Lenis }) => {
      if (!alive) return;
      lenis = new Lenis({ lerp: 0.1 });
      const raf = (t) => { lenis.raf(t); id = requestAnimationFrame(raf); };
      id = requestAnimationFrame(raf);
    });
    document.addEventListener("click", onClick);
    return () => { alive = false; cancelAnimationFrame(id); lenis?.destroy(); document.removeEventListener("click", onClick); };
  }, []);
}

function Reveal({ children, delay = 0, className = "", y = 22, as = "div", ...rest }) {
  const C = motion[as];
  return (
    <C className={className} initial={{ opacity: 0, y, filter: "blur(8px)" }} whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.9, delay, ease }} {...rest}>
      {children}
    </C>
  );
}

function RotatingWord({ word }) {
  return (
    <span className="relative inline-block h-[1.08em] overflow-hidden align-top">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={word} className="inline-flex" initial="hidden" animate="show" exit="exit">
          {word.split("").map((ch, k) => (
            <motion.span key={k} className="inline-block whitespace-pre"
              variants={{ hidden: { y: "100%", opacity: 0, filter: "blur(6px)" }, show: { y: 0, opacity: 1, filter: "blur(0px)" }, exit: { y: "-100%", opacity: 0, filter: "blur(6px)", transition: { duration: 0.22, delay: k * 0.008, ease: "easeIn" } } }}
              transition={{ duration: 0.5, delay: k * 0.026, ease }}>{ch}</motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* types text out like a reply being written; jumps straight to the end for reduced motion */
function useTyped(text, speed = 14, start = true) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!start) { setN(0); return; }
    if (reduced()) { setN(text.length); return; }
    setN(0);
    let i = 0;
    const id = setInterval(() => { i += 2; setN(Math.min(i, text.length)); if (i >= text.length) clearInterval(id); }, speed);
    return () => clearInterval(id);
  }, [text, start, speed]);
  return [text.slice(0, n), n >= text.length];
}

const BTN = "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition duration-300 active:scale-[.97]";

function ConceptStrip() {
  return (
    <div className="fixed inset-x-0 top-0 z-[60] flex h-7 items-center justify-center bg-ink px-3 text-center text-[12px] leading-none text-white/90">
      <span>Concept by <a href="https://dhruvpaleja.vercel.app" className="underline underline-offset-2">Dhruv Paleja</a> &middot; not Cluely&rsquo;s official site</span>
    </div>
  );
}

function Nav() {
  return (
    <motion.header initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }} className="fixed inset-x-0 top-7 z-50 px-3 pt-3 sm:px-6">
      <div className="mx-auto flex h-14 max-w-[1180px] items-center gap-6 rounded-2xl border border-white/60 bg-white/70 px-3 pl-4 shadow-[0_10px_30px_-18px_rgba(25,25,29,.35)] backdrop-blur-xl sm:px-4 sm:pl-5">
        <a href="#top" aria-label="Back to top" className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink text-[12px] font-semibold text-white">DP</span>
          <span className="hidden text-[15px] font-semibold tracking-[-0.02em] sm:inline">One clear answer</span>
        </a>
        <nav className="mx-auto hidden items-center gap-7 text-[14px] text-slate md:flex">
          {[["#answers", "Two answers"], ["#inbox", "Try the inbox"], ["#fix", "The fix"], ["#me", "Me"]].map(([h, t]) => (
            <a key={h} href={h} className="transition hover:text-ink">{t}</a>
          ))}
        </nav>
        <a href={JOB} className={`${BTN} cta ml-auto px-4 py-2 text-[14px] text-white md:ml-0`}>The job</a>
      </div>
    </motion.header>
  );
}

/* the hero's live element: Cluely's own floating bar, asked the question, answering with whichever page you happen to land on */
function HeroBar({ i }) {
  const h = HERO[i];
  const [typed] = useTyped("If I cancel today, do I keep Pro?", 38, true);
  return (
    <div className="glass w-full max-w-[560px] rounded-2xl text-left text-white">
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
        <span className="min-w-0 flex-1 truncate text-[14px] text-white/90 caret">{typed}</span>
        <span aria-hidden="true" className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-white/15 text-[13px] text-white/80">&#8629;</span>
      </div>
      <div className="min-h-[124px] px-4 py-4 sm:min-h-[112px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={i} initial={{ opacity: 0, y: 8, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -6, filter: "blur(6px)" }} transition={{ duration: 0.5, ease }}>
            <p className="text-[12px] font-medium text-amber">{h.src}</p>
            <p className="mt-1.5 text-[15px] leading-snug text-white/90">&ldquo;{h.quote}&rdquo;</p>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="flex items-center gap-3 border-t border-white/10 px-4 py-2.5 text-[12px] text-white/55">
        <span className="grid h-5 w-5 place-items-center rounded-full border border-white/30 text-[10px]">c</span>
        <span>Two pages, same question</span>
        <span className="ml-auto flex gap-1.5">
          {HERO.map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all duration-500 ${k === i ? "w-5 bg-white" : "w-1.5 bg-white/35"}`} />)}
        </span>
      </div>
    </div>
  );
}

function Hero() {
  const [i, setI] = useState(0);
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "22%"]);
  const bgS = useTransform(scrollYProgress, [0, 1], [1.08, 1.2]);
  const barY = useTransform(scrollYProgress, [0, 1], [0, -70]);
  useEffect(() => {
    if (reduced()) return;
    const id = setInterval(() => setI((v) => (v + 1) % HERO.length), 4200);
    return () => clearInterval(id);
  }, []);
  return (
    <section id="top" ref={ref} className="relative isolate overflow-hidden bg-navy pb-24 pt-36 text-white sm:pb-36 sm:pt-44">
      <motion.img src={`${M}bg.jpg`} alt="" style={{ y: bgY, scale: bgS }} className="absolute inset-0 -z-20 h-full w-full object-cover" />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(17,24,52,.55)_0%,rgba(17,24,52,.3)_55%,rgba(17,24,52,.15)_88%,#f6f7f9_100%)]" />
      <div className="mx-auto max-w-[1180px] px-5 sm:px-8">
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1, ease }}
          className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 py-1 pl-1 pr-3 text-[13px] backdrop-blur">
          <span className="rounded-full bg-blue px-2 py-0.5 text-[12px] font-medium">For</span> the Customer Support Specialist role
        </motion.p>
        <h1 className="mt-6 max-w-[15ch] font-bold leading-[0.98] tracking-[-0.05em] [font-size:clamp(2.7rem,7.4vw,6.4rem)]">
          {"Cancel Cluely, and Pro ends".split(" ").map((w, k) => (
            <motion.span key={k} className="mr-[0.22em] inline-block" initial={{ opacity: 0, y: 28, filter: "blur(10px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.9, delay: 0.15 + k * 0.07, ease }}>{w}</motion.span>
          ))}
          <br />
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="text-cream"><RotatingWord word={HERO[i].word} /></motion.span>
        </h1>
        <div className="mt-10 grid items-end gap-10 lg:grid-cols-[1fr_560px]">
          <Reveal delay={0.5} className="max-w-[500px]">
            <p className="text-[18px] leading-relaxed text-white/85 sm:text-[19px]">Ask your help center and you hear one thing. Ask your policy page and you hear another. I wrote one clear answer, plus ready replies your support inbox can send today.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#inbox" className={`${BTN} cta px-5 py-3 text-[15px] text-white`}>Try the inbox</a>
              <a href="#answers" className={`${BTN} border border-white/30 bg-white/10 px-5 py-3 text-[15px] text-white backdrop-blur hover:bg-white/20`}>See both answers</a>
            </div>
          </Reveal>
          <motion.div style={{ y: barY }} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.45, ease }}>
            <HeroBar i={i} />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function Tile({ m }) {
  const ref = useRef(null);
  useEffect(() => { const v = ref.current; if (v && reduced()) v.pause(); }, []);
  return (
    <figure className="w-[270px] shrink-0 sm:w-[340px]">
      <div className="aspect-[16/10] overflow-hidden rounded-2xl border border-ink/8 bg-white shadow-[0_18px_40px_-26px_rgba(25,25,29,.5)]">
        {m.kind === "video"
          ? <video ref={ref} src={m.src} autoPlay muted loop playsInline preload="metadata" className="h-full w-full object-cover" />
          : <img src={m.src} alt="" loading="lazy" className="h-full w-full object-contain p-2" />}
      </div>
      <figcaption className="mt-3 text-[14px] text-slate">{m.label}</figcaption>
    </figure>
  );
}

function Marquee() {
  const row = [...MEDIA, ...MEDIA];
  return (
    <section aria-label="Clips and images from cluely.com" className="overflow-hidden py-14 sm:py-20">
      <Reveal className="mx-auto mb-9 flex max-w-[1180px] flex-col gap-5 px-5 sm:flex-row sm:items-end sm:justify-between sm:px-8">
        <p className="max-w-[560px] text-[18px] leading-relaxed text-slate">Cluely sits quietly on top of every call. That&rsquo;s the promise on your homepage, and it&rsquo;s a great one. Support should feel the same: quick, calm, and the same answer every time.</p>
        <div className="flex gap-2">
          {APPS.map((a) => <img key={a} src={`${M}${a}.png`} alt={a} className="h-9 w-9 rounded-xl object-cover shadow-sm" />)}
        </div>
      </Reveal>
      <div className="flex w-max gap-5 [animation:ticker_60s_linear_infinite] hover:[animation-play-state:paused]">
        {row.map((m, k) => <Tile key={k} m={m} />)}
      </div>
    </section>
  );
}

function Quote({ side, tone }) {
  return (
    <div className={`rounded-2xl border p-5 ${tone === "a" ? "border-ink/10 bg-white" : "border-ink/10 bg-[#fbf8ee]"}`}>
      <a href={side.s.url} className="text-[13px] font-medium text-blue underline-offset-2 hover:underline">{side.s.name}</a>
      <p className="mt-2 text-[16px] leading-snug text-ink">&ldquo;{side.t}&rdquo;</p>
    </div>
  );
}

function Answers() {
  return (
    <section id="answers" className="mx-auto max-w-[1180px] px-5 py-16 sm:px-8 sm:py-24">
      <Reveal>
        <h2 className="max-w-[18ch] font-bold leading-[1.02] tracking-[-0.045em] [font-size:clamp(2.1rem,4.6vw,3.8rem)]">Same question. Two different answers.</h2>
        <p className="mt-5 max-w-[600px] text-[18px] leading-relaxed text-slate">I read your help center and your policy pages side by side. These are the three spots where they don&rsquo;t agree, quoted exactly.</p>
      </Reveal>
      <div className="mt-12 space-y-6">
        {PAIRS.map((p, k) => (
          <Reveal key={k} delay={k * 0.06} className="rounded-3xl border border-ink/8 bg-[#eef0f3] p-4 sm:p-6">
            <p className="px-1 text-[20px] font-semibold tracking-[-0.02em] sm:text-[22px]">&ldquo;{p.q}&rdquo;</p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <Quote side={p.a} tone="a" />
              <Quote side={p.b} tone="b" />
            </div>
            <p className="mt-4 px-1 text-[15px] text-slate">{p.why}</p>
          </Reveal>
        ))}
      </div>
      <Reveal className="mt-6 rounded-3xl bg-ink p-6 text-white sm:p-8">
        <p className="text-[13px] font-medium text-amber">And one more, from your help center</p>
        <p className="mt-2 max-w-[760px] text-[19px] leading-snug sm:text-[22px]">&ldquo;The team is small, so we do not have a dedicated support agent yet.&rdquo;</p>
        <p className="mt-3 text-[15px] text-white/65">That&rsquo;s the job you&rsquo;re hiring for. <a href={SRC.helpSupport.url} className="underline underline-offset-2">Read the page</a></p>
      </Reveal>
    </section>
  );
}

function Copy({ text, dark = false }) {
  const [ok, setOk] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard?.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 1600); }); }}
      className={`${BTN} px-3 py-1.5 text-[13px] ${dark ? "border border-white/20 text-white/85 hover:bg-white hover:text-ink" : "border border-ink/15 text-ink hover:border-ink/40"}`}>{ok ? "Copied" : "Copy"}</button>
  );
}

/* the wow: pick a real kind of ticket, see what the customer finds today, then watch the saved reply get written */
function Inbox() {
  const [id, setId] = useState(TICKETS[0].id);
  const [run, setRun] = useState(0);
  const t = TICKETS.find((x) => x.id === id);
  const [typed, done] = useTyped(t.reply, 12, run > 0);
  const pick = (x) => { setId(x); setRun(0); };
  return (
    <section id="inbox" className="relative overflow-hidden bg-char py-16 text-white sm:py-24">
      <div className="mx-auto max-w-[1180px] px-5 sm:px-8">
        <Reveal>
          <h2 className="max-w-[16ch] font-bold leading-[1.02] tracking-[-0.045em] [font-size:clamp(2.1rem,4.6vw,3.8rem)]">Try the inbox.</h2>
          <p className="mt-5 max-w-[580px] text-[18px] leading-relaxed text-white/70">Pick a customer. See what they&rsquo;d find on your site today, then press Answer to write the reply I&rsquo;d send.</p>
        </Reveal>
        <div className="mt-10 grid gap-5 lg:grid-cols-[340px_1fr]">
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-1" role="tablist" aria-label="Customer tickets">
            {TICKETS.map((x) => (
              <button key={x.id} role="tab" aria-selected={x.id === id} onClick={() => pick(x.id)}
                className={`rounded-2xl border p-3 text-left transition sm:p-4 ${x.id === id ? "border-white/25 bg-white/10" : "border-white/8 hover:border-white/20 hover:bg-white/5"}`}>
                <span className="flex items-center gap-2">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sky/30 text-[12px] font-semibold">{x.who[0]}</span>
                  <span className="text-[14px] font-medium">{x.who}</span>
                  <span className="ml-auto hidden rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-white/70 sm:inline">{x.tag}</span>
                </span>
                <span className="mt-2 line-clamp-2 block text-[13px] leading-snug text-white/60">{x.msg}</span>
              </button>
            ))}
          </div>
          <div className="glass min-w-0 rounded-3xl p-4 sm:p-6">
            <div className="flex gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sky/30 text-[14px] font-semibold">{t.who[0]}</span>
              <div className="min-w-0 rounded-2xl rounded-tl-md bg-white/10 px-4 py-3 text-[15px] leading-snug">{t.msg}</div>
            </div>
            <div className="mt-5">
              <p className="text-[13px] text-white/55">{t.found.length > 1 ? "If they search your site, they find two answers:" : "What they find on your site:"}</p>
              <div className={`mt-2 grid gap-2 ${t.found.length > 1 ? "md:grid-cols-2" : ""}`}>
                {t.found.map((f, k) => (
                  <a key={k} href={f.s.url} className="block rounded-xl border border-white/10 bg-black/15 p-3 text-[13px] leading-snug text-white/80 transition hover:border-white/25">
                    <span className={`block text-[12px] font-medium ${t.found.length > 1 ? (k === 0 ? "text-amber" : "text-[#ff8a75]") : "text-sky"}`}>{f.s.name}</span>
                    <span className="mt-1 block">&ldquo;{f.t}&rdquo;</span>
                  </a>
                ))}
              </div>
            </div>
            <div className="mt-5 rounded-2xl bg-white p-4 text-ink sm:p-5">
              <div className="flex items-center gap-3">
                <span className="text-[13px] font-medium text-slate">Saved reply</span>
                <span className="ml-auto flex gap-2">
                  {run > 0 && done && <Copy text={t.reply} />}
                  <button onClick={() => setRun((r) => r + 1)} className={`${BTN} cta px-4 py-1.5 text-[14px] text-white`}>{run > 0 ? "Write it again" : "Answer"}</button>
                </span>
              </div>
              <div className="mt-3 min-h-[210px] whitespace-pre-wrap text-[15px] leading-relaxed">
                {run > 0 ? <span className={done ? "" : "caret"}>{typed}</span> : <span className="text-mute">Press Answer.</span>}
              </div>
              <p className="mt-3 border-t border-ink/8 pt-3 text-[13px] leading-snug text-slate">{t.note}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const FIX = {
  month: {
    label: "Pro lasts to month end",
    change: SRC.helpCancel,
    title: "Cancel Subscription",
    text: `You can cancel any time in Settings > Billing > Manage.

When you cancel:
- You keep Pro until the end of the month (or year) you already paid for.
- You won't be charged again.
- We don't give part refunds for unused days.

Fin AI can't cancel for you, but it only takes one click on the Billing page.`,
  },
  now: {
    label: "Pro stops right away",
    change: SRC.policyCancel,
    title: "Cancellation Policy",
    text: `You can cancel any time in Settings > Billing > Manage.

When you cancel, Pro stops right away and you won't be charged again.

We don't give part refunds for the rest of your month or year, so the best time to cancel is near the end of it.`,
  },
};

const REFUND = `Refund Policy

If Cluely doesn't work on your computer, you can get a refund within 24 hours of buying.

To ask for one, email help@cluely.com with:
- the email you signed up with
- a short screen recording of Cluely not working

You'll hear back within 2 days. Refunds land in 5 to 10 business days.

Not covered: forgetting to cancel, or changing your plan.`;

function Fix() {
  const [k, setK] = useState("month");
  const f = FIX[k];
  return (
    <section id="fix" className="mx-auto max-w-[1180px] px-5 py-16 sm:px-8 sm:py-24">
      <Reveal>
        <h2 className="max-w-[18ch] font-bold leading-[1.02] tracking-[-0.045em] [font-size:clamp(2.1rem,4.6vw,3.8rem)]">The fix is two edits and one choice.</h2>
        <p className="mt-5 max-w-[620px] text-[18px] leading-relaxed text-slate">Only your team knows how Stripe is set up, so pick which one is true. I&rsquo;ve written the page that needs to change for either case.</p>
      </Reveal>
      <Reveal className="mt-10 grid gap-5 lg:grid-cols-2">
        <div className="rounded-3xl border border-ink/8 bg-white p-5 sm:p-7">
          <p className="text-[15px] font-medium">When someone cancels&hellip;</p>
          <div className="mt-3 inline-flex rounded-full bg-page p-1" role="tablist">
            {Object.entries(FIX).map(([key, v]) => (
              <button key={key} role="tab" aria-selected={k === key} onClick={() => setK(key)}
                className={`rounded-full px-3.5 py-2 text-[14px] transition sm:px-4 ${k === key ? "bg-ink text-white" : "text-slate hover:text-ink"}`}>{v.label}</button>
            ))}
          </div>
          <p className="mt-5 text-[14px] text-slate">Then update: <a href={f.change.url} className="font-medium text-blue hover:underline">{f.change.name}</a></p>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.35, ease }}
              className="mt-3 rounded-2xl bg-char p-4 text-white sm:p-5">
              <div className="flex items-center"><span className="text-[14px] font-semibold">{f.title}</span><span className="ml-auto"><Copy text={f.text} dark /></span></div>
              <pre className="mt-3 whitespace-pre-wrap font-sans text-[14px] leading-relaxed text-white/85">{f.text}</pre>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="rounded-3xl border border-ink/8 bg-white p-5 sm:p-7">
          <p className="text-[15px] font-medium">One refund page for both places</p>
          <p className="mt-2 text-[14px] text-slate">Paste it into the help center and the policy page so they match. It keeps your policy page&rsquo;s stricter rules.</p>
          <div className="mt-4 rounded-2xl bg-char p-4 text-white sm:p-5">
            <div className="flex items-center"><span className="text-[14px] font-semibold">Refund Policy</span><span className="ml-auto"><Copy text={REFUND} dark /></span></div>
            <pre className="mt-3 whitespace-pre-wrap font-sans text-[14px] leading-relaxed text-white/85">{REFUND.split("\n").slice(2).join("\n")}</pre>
          </div>
        </div>
      </Reveal>
      <Reveal className="mt-5 rounded-3xl border border-ink/8 bg-white p-5 sm:p-7">
        <p className="text-[15px] font-medium">Small typo, same help center</p>
        <p className="mt-1 text-[14px] text-slate">On <a href={SRC.helpPlans.url} className="text-blue hover:underline">Manage your subscription</a>, a word went missing.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <p className="rounded-2xl bg-page p-4 text-[15px]"><span className="block text-[12px] font-medium text-brick">Now</span>&ldquo;Support cannot <mark className="bad">subscription actions</mark> directly out of privacy.&rdquo;</p>
          <p className="rounded-2xl bg-page p-4 text-[15px]"><span className="block text-[12px] font-medium text-blue">Better</span>&ldquo;To keep your account private, <mark>our support team can&rsquo;t change your plan for you</mark>.&rdquo;</p>
        </div>
      </Reveal>
    </section>
  );
}

function Me() {
  return (
    <section id="me" className="px-3 pb-16 sm:px-6 sm:pb-24">
      <div className="relative mx-auto max-w-[1180px] overflow-hidden rounded-[28px] bg-navy px-5 py-14 text-white sm:px-12 sm:py-20">
        <img src={`${M}bg.jpg`} alt="" className="absolute inset-0 -z-0 h-full w-full object-cover opacity-35" />
        <div className="relative grid gap-10 lg:grid-cols-[1.1fr_1fr]">
          <Reveal>
            <h2 className="font-bold leading-[1.02] tracking-[-0.045em] [font-size:clamp(2.1rem,4.6vw,3.8rem)]">I&rsquo;d like to answer these myself.</h2>
            <p className="mt-5 max-w-[520px] text-[18px] leading-relaxed text-white/85">I&rsquo;m Dhruv, 20, from Mumbai. I&rsquo;m applying for your part-time Customer Support Specialist role. Your shift is evening for me, and I can join immediately.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={JOB} className={`${BTN} cta px-5 py-3 text-[15px] text-white`}>See the role</a>
              <a href="https://dhruvpaleja.vercel.app" className={`${BTN} border border-white/30 bg-white/10 px-5 py-3 text-[15px] text-white backdrop-blur hover:bg-white/20`}>My work</a>
              <a href="https://www.linkedin.com/in/dhruvpaleja" className={`${BTN} border border-white/30 bg-white/10 px-5 py-3 text-[15px] text-white backdrop-blur hover:bg-white/20`}>LinkedIn</a>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="space-y-3">
            {[
              ["Talking to people one on one", "I've done 20,000+ astrology readings. Most people who write in are worried or confused, and I'm used to that."],
              ["Building the tools behind support", "I co-founded Soul Yatri and built its backend, including an AI calling agent. 5,000 astrologers use the app."],
              ["Writing clearly", "From age 15 I ran communications at Go Shoonya and did 600+ interviews."],
              ["Ready for your stack", "I've built apps with React, Node and Python for 5 years, so learning Intercom, Slack and Stripe will be quick."],
            ].map(([h, p]) => (
              <div key={h} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md sm:p-5">
                <p className="text-[16px] font-semibold">{h}</p>
                <p className="mt-1 text-[15px] leading-snug text-white/75">{p}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  useSmoothScroll();
  return (
    <>
      <ConceptStrip />
      <Nav />
      <main>
        <Hero />
        <Marquee />
        <Answers />
        <Inbox />
        <Fix />
        <Me />
      </main>
      <footer className="px-5 pb-10 text-center text-[13px] text-mute sm:px-8">
        Unsolicited concept by Dhruv Paleja, not affiliated with Cluely. Clips, images and the wallpaper belong to Cluely and are shown from cluely.com for this review. Quotes copied from cluely.com and support.cluely.com on 7 Dec 2026. The customers in the inbox are made-up examples.
      </footer>
    </>
  );
}
