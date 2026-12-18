import {
  Volume2,
  ArrowRight,
  Sun,
  Moon,
  Phone,
  HeartPulse,
} from "lucide-react";

export default function Home() {
  const issue =
    "https://github.com/NandaKumar876/Marundhu-Match/issues/new?title=Request%20a%20training%20demo";
  return (
    <main className="site mx-auto max-w-7xl px-5 md:px-12">
      <style>{`
 .site{color:#123b4a}.site p{color:#405e66}.site a:hover{text-decoration:underline}
 .site nav a,.site footer a{padding:12px 0}
 .site .cta{border-radius:12px;display:inline-flex;gap:10px;align-items:center;background:#087366;color:white;padding:16px 20px;font-weight:600}
 .site .sheet{box-shadow:0 20px 60px #123b4a17;border:1px solid #ddeae6}
 .site h2{font-size:clamp(26px,3vw,40px);letter-spacing:-1px;line-height:1.2;margin-bottom:20px}
 .site section{scroll-margin-top:22px}
 `}</style>
      <header className="flex flex-wrap items-center justify-between gap-4 py-5 border-b border-teal-900/10">
        <a href="/" className="flex items-center gap-2 text-xl font-bold">
          <img src="/icon.svg" alt="" width="40" />
          Marundhu Match
        </a>
        <nav className="flex flex-wrap gap-x-6 text-sm font-semibold">
          <a href="#product">Product</a>
          <a href="#how">How it works</a>
          <a href="#pricing">Pricing</a>
          <a href="#about">About</a>
        </nav>
        <a className="button" href="/workspace">
          Staff login <ArrowRight size={16} />
        </a>
      </header>
      <section
        id="product"
        className="grid md:grid-cols-[1.2fr_1fr] items-center gap-12 py-14 lg:py-24"
      >
        <div>
          <div className="flex gap-2 items-center text-teal-800 font-bold tracking-widest text-xs uppercase">
            <HeartPulse /> Medication accessibility · Tamil Nadu
          </div>
          <h1
            className="my-6"
            style={{
              fontSize: "clamp(46px,6.4vw,89px)",
              lineHeight: 1.02,
              letterSpacing: "-.055em",
            }}
          >
            Every Medicine <span className="text-[#087F73]">Understood.</span>
          </h1>
          <p className="max-w-xl text-lg">
            Helping patients understand their prescribed medicines through
            visual guidance, regional-language voice instructions and
            pharmacist-verified understanding checks.
          </p>
          <div className="flex flex-wrap gap-5 items-center my-7">
            <a className="cta" href="#contact">
              Request a Demo <ArrowRight size={18} />
            </a>
            <a
              href="/demo"
              className="font-semibold underline underline-offset-4"
            >
              Explore Interactive Demo
            </a>
          </div>
          <p className="text-sm">
            Fictional exercises only. Never use this prototype to take
            medication.
          </p>
        </div>
        <div className="bg-[#dcefe9] rounded-[36px] p-5 lg:p-10">
          <div className="sheet bg-white p-6 rounded-3xl">
            <div className="flex justify-between items-center">
              <span className="font-bold text-lg" lang="ta">
                என் மருந்துகள்
              </span>
              <Volume2 className="text-teal-700" />
            </div>
            <p className="text-sm mb-6">Practice card · Fictional packets</p>
            {[
              ["Demo Alpha", "Morning", "●"],
              ["Demo Beta", "Night", "▲"],
            ].map(([name, time, mark], i) => (
              <div
                key={name}
                className="flex gap-4 items-center py-5 border-t border-teal-900/10"
              >
                <span
                  aria-hidden
                  className={
                    i ? "text-blue-800 text-6xl" : "text-amber-700 text-6xl"
                  }
                >
                  {mark}
                </span>
                <div>
                  <strong>{name}</strong>
                  <p className="flex gap-2 items-center text-sm">
                    {i ? <Moon size={16} /> : <Sun size={16} />}
                    {time}
                  </p>
                </div>
              </div>
            ))}
            <a
              className="flex items-center justify-between bg-teal-50 text-teal-900 p-4 rounded-xl font-bold"
              href="/pharmacist"
            >
              Review sample <ArrowRight size={18} />
            </a>
          </div>
        </div>
      </section>
      <section id="how" className="border-y border-teal-900/10 py-12">
        <h2>From counter to home</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            [
              "01",
              "Pharmacies",
              "Check each instruction against the fictional prescription. Assign a different shape to each packet.",
            ],
            [
              "02",
              "Hospital discharge",
              "Practise matching the packet, quantity and time with a patient before they leave.",
            ],
            [
              "03",
              "Rural accessibility",
              "Explore Tamil guidance with pictures or try the keypad phone simulator.",
            ],
          ].map(([n, title, body]) => (
            <div key={n}>
              <strong className="text-teal-700">{n}</strong>
              <h3 className="my-2">{title}</h3>
              <p>{body}</p>
            </div>
          ))}
        </div>
        <a className="button mt-6" href="/phone">
          <Phone size={18} /> Try Marundhu Voice
        </a>
      </section>
      <section id="pricing" className="py-12">
        <h2>Proposed monthly pricing</h2>
        <p>Experimental plans · No live purchases · Telephone usage separate</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          {[
            ["Starter", "₹499", "Labels and basic reports"],
            ["Professional", "₹1,499", "Extraction and teach-back"],
            ["Premium", "₹2,999", "Voice and team workflows"],
            ["Enterprise", "Custom", "Multiple branches and hospitals"],
          ].map(([name, price, copy]) => (
            <div
              key={name}
              className="rounded-xl bg-white p-5 border border-teal-900/10"
            >
              <h3>{name}</h3>
              <strong className="text-3xl block my-4">{price}</strong>
              <p>{copy}</p>
            </div>
          ))}
        </div>
        <a className="button mt-5" href="/workspace">
          Start trial registration
        </a>
      </section>
      <section
        id="about"
        className="grid gap-8 md:grid-cols-2 py-10 border-t border-teal-900/10"
      >
        <div>
          <h2>About Marundhu Match</h2>
          <p>
            Founded by Nanda Kumar R, this Tamil Nadu project explores how
            people with limited vision, literacy or connectivity can practise
            understanding a prescription.
          </p>
        </div>
        <div id="contact">
          <h2>Request a Demo</h2>
          <p>
            Contact the project through a public GitHub issue. Share no patient
            records, personal contact details or prescription images.
          </p>
          <a className="cta mt-4" href={issue}>
            Open demo request on GitHub
          </a>
        </div>
      </section>
      <footer className="py-8 border-t border-teal-900/10">
        <details>
          <summary className="cursor-pointer py-3">
            Privacy policy for training
          </summary>
          <p>
            The rehearsal stores local browser data. Configured cloud features
            can send fictional images to Gemini, scripts to ElevenLabs and
            rehearsal records to Supabase. Training accounts use a separate
            database. Use test accounts only. Clear site data on shared devices.
            Cloud deletion needs the project operator.
          </p>
        </details>
        <details>
          <summary className="cursor-pointer py-3">Terms of use</summary>
          <p>
            Educational simulation only. Do not use for clinical decisions or
            actual patient care. A practice result or scan does not establish
            consumption.
          </p>
        </details>
      </footer>
    </main>
  );
}
