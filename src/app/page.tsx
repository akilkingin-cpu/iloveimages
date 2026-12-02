
"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

const tools = [
  { name: "Image Compressor", description: "Compress images while keeping quality.", icon: "🗜️", category: "Compress", href: "/compress-image", tag: "FREE" },
  { name: "Image Resizer", description: "Resize photos to your required dimensions.", icon: "📐", category: "Resize", href: "/resize-image", tag: "FREE" },
  { name: "Image Converter", description: "Convert JPG, PNG and WEBP formats.", icon: "🔄", category: "Convert", href: "/convert-image", tag: "FREE" },
  { name: "Photo Editor", description: "Edit photos and create beautiful designs.", icon: "🎨", category: "Edit", href: "/photo-editor", tag: "EDITOR" },
  { name: "PHOTO Enhancer", description: "Enhance clarity, details and lighting with AI.", icon: "✨", category: "AI Tools", href: "/photo-enhancer", tag: "AI" },
  { name: "Add Text to Image", description: "Add names, captions and stylish text to photos.", icon: "🔤", category: "Edit", href: "/add-text-to-image", tag: "NEW" },
  { name: "Crop Image", description: "Crop photos with custom dimensions and professional aspect ratios.", icon: "✂️", category: "Edit", href: "/crop-image", tag: "NEW" },
  { name: "Background Remover", description: "Remove image backgrounds automatically and download transparent PNG images.", icon: "✂️", category: "AI Tools", href: "/background-remover", tag: "AI" },
  { name: "Passport Photo Maker", description: "Create print-ready passport photographs.", icon: "🪪", category: "Create", href: "", tag: "COMING SOON" },
  { name: "Image Color Picker", description: "Pick colors directly from your images.", icon: "🎯", category: "Create", href: "", tag: "COMING SOON" },
  { name: "Photo to Text", description: "Extract text from photographs.", icon: "📝", category: "AI Tools", href: "", tag: "COMING SOON" },
];

const categories = ["All Tools", "Compress", "Resize", "Convert", "Edit", "AI Tools", "Create"];

function HeartLogo() {
  return (
    <svg viewBox="0 0 100 92" className="heart-logo" aria-label="I Love Images">
      <defs>
        <linearGradient id="redHeart" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffb1b1" />
          <stop offset="40%" stopColor="#ff293c" />
          <stop offset="100%" stopColor="#8d0010" />
        </linearGradient>
        <filter id="redGlow">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <path d="M50 86 C39 76 5 52 5 29 C5 5 34 -3 50 19 C66 -3 95 5 95 29 C95 52 61 76 50 86Z" fill="url(#redHeart)" stroke="#ff7780" strokeWidth="2" filter="url(#redGlow)" />
      <path d="M17 27 C18 12 34 9 44 21" fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" opacity=".8" />
    </svg>
  );
}

function ECG() {
  return (
    <svg className="ecg" viewBox="0 0 240 55" preserveAspectRatio="none">
      <path d="M0 28 H55 L68 28 L78 18 L88 42 L102 4 L116 49 L128 28 H240" />
    </svg>
  );
}

export default function Home() {
  const [category, setCategory] = useState("All Tools");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => tools.filter((tool) => {
    const categoryMatch = category === "All Tools" || tool.category === category;
    const searchMatch = `${tool.name} ${tool.description}`.toLowerCase().includes(search.toLowerCase());
    return categoryMatch && searchMatch;
  }), [category, search]);

  return (
    <main className="site">
      <header className="header">
        <Link href="/" className="brand">
          <ECG />
          <HeartLogo />
          <span><b>I LOVE</b> IMAGES</span>
          <ECG />
          <span className="mini-heart">♥</span>
        </Link>
        <nav>
          <Link className="active" href="/">⌂ Home</Link>
          <a href="#tools">Tools⌄</a>
          <a href="#premium">♛ Premium</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
        <div className="header-buttons">
          <a href="#login" className="login">♙ Login</a>
          <a href="#premium" className="premium-button">♛ Get Premium</a>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">✦ EXPLORE THE WORKSPACE</span>
          <h1>Everything you need<br /><span>in one place.</span></h1>
          <p>Powerful image tools, just a click away. Create, edit and transform your images with ease.</p>
          <div className="hero-actions">
            <a href="#tools" className="primary">Explore All Tools →</a>
            <a href="#about" className="secondary">Discover More</a>
          </div>
          <div className="trust"><span>✓ Easy to use</span><span>✓ Fast tools</span><span>✓ Free options</span></div>
        </div>
        <div className="hero-visual">
          <div className="glow-circle" />
          <div className="float-heart h1">♥</div>
          <div className="float-heart h2">♥</div>
          <div className="float-heart h3">♥</div>
          <ECG />
          <div className="big-heart">
            <HeartLogo />
            <div className="heart-banner"><strong>I LOVE IMAGES</strong><span>Create · Edit · Download</span></div>
          </div>
          <span className="bubble b1">✨ AI CREATIVE STUDIO</span>
          <span className="bubble b2">♥ MADE WITH LOVE</span>
        </div>
      </section>

      <section className="tools-section" id="tools">
        <div className="section-title">
          <span>YOUR CREATIVE TOOLBOX</span>
          <h2>All your image tools in one place.</h2>
          <p>Choose a tool and complete your work in a few clicks.</p>
        </div>
        <div className="search">
          <span>⌕</span>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search image tools..." />
          {search && <button onClick={() => setSearch("")}>✕</button>}
        </div>
        <div className="categories">
          {categories.map((item) => (
            <button key={item} className={category === item ? "selected" : ""} onClick={() => setCategory(item)}>{item}</button>
          ))}
        </div>
        <div className="tool-grid">
          {filtered.map((tool) => (
            <article className="tool-card" key={tool.name}>
              <div className="card-top">
                <div className="tool-icon">{tool.icon}</div>
                <span className={tool.href ? "free" : "soon"}>{tool.tag}</span>
              </div>
              <h3>{tool.name}</h3>
              <p>{tool.description}</p>
              {tool.href ? <Link href={tool.href} className="open">Open Tool <span>→</span></Link> : <div className="open disabled">Coming Soon <span>✦</span></div>}
            </article>
          ))}
        </div>
        {filtered.length === 0 && <p className="no-results">No tools found. Try another search.</p>}
      </section>

      <section className="workflow" id="about">
        <div className="section-title">
          <span>SIMPLE WORKFLOW</span>
          <h2>Three steps. Perfect results.</h2>
          <p>Creating beautiful images has never been easier.</p>
        </div>
        <div className="steps">
          <article><b>01</b><div>☁️</div><h3>Upload Your Image</h3><p>Choose a photo from your device.</p></article>
          <article><b>02</b><div>⚙️</div><h3>Choose Your Tool</h3><p>Edit, enhance, resize or convert.</p></article>
          <article><b>03</b><div>⬇️</div><h3>Download Result</h3><p>Save your finished image.</p></article>
        </div>
      </section>

      <section className="premium-area" id="premium">
        <div><span>✦ UNLOCK MORE POSSIBILITIES</span><h2>Make more. Create better.</h2><p>Discover advanced creative features and premium tools.</p></div>
        <a href="#contact">♛ Explore Premium →</a>
      </section>

      <footer id="contact">
        <div className="footer-brand"><HeartLogo /><div><b>I LOVE IMAGES</b><p>Create · Edit · Download</p></div></div>
        <p>© 2026 I LOVE IMAGES. All rights reserved.</p>
        <a href="#tools">Explore Tools ↑</a>
      </footer>

      <style jsx global>{`
        *{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#111a32;background:white}a{text-decoration:none}.site{overflow:hidden}.header{min-height:82px;padding:12px 4%;display:flex;align-items:center;justify-content:space-between;gap:16px;background:#fff;position:sticky;top:0;z-index:10;border-bottom:1px solid #edf0f6;backdrop-filter:blur(15px)}.brand{display:flex;align-items:center;gap:7px;color:#111;font-weight:950;font-size:clamp(17px,2vw,28px);font-style:italic;white-space:nowrap}.brand b{color:#ed1d32}.heart-logo{width:49px;height:47px;flex-shrink:0;filter:drop-shadow(0 4px 8px #ef243c66);animation:beat 1.2s infinite}.brand .ecg{width:65px;height:34px}.ecg path{fill:none;stroke:#ee1d32;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:240;stroke-dashoffset:240;animation:ecg 2s linear infinite;filter:drop-shadow(0 0 4px #ff5968)}.mini-heart{color:#e51b32;font-size:28px;animation:beat 1s infinite}nav{display:flex;gap:5px;align-items:center}nav a{color:#263047;padding:12px 14px;border-radius:30px;font-size:13px;font-weight:800}nav a:hover,nav .active{background:linear-gradient(110deg,#7000dc,#a000e9);color:white}.header-buttons{display:flex;gap:9px;align-items:center}.login,.premium-button{padding:12px 17px;border-radius:30px;font-size:13px;font-weight:900;white-space:nowrap}.login{border:1px solid #8a32ed;color:#7000d4}.premium-button{background:linear-gradient(110deg,#7000d9,#a000eb);color:white}.hero{min-height:560px;padding:55px 9%;display:grid;grid-template-columns:1fr 1fr;align-items:center;background:radial-gradient(ellipse at 85% 35%,#ead8ff,transparent 48%),linear-gradient(120deg,#fff,#f5f7ff);position:relative}.hero-copy{z-index:2}.eyebrow,.section-title>span{color:#7800d9;font-weight:950;font-size:12px;letter-spacing:1.3px}.eyebrow{background:#f0e5ff;border-radius:30px;padding:10px 15px}.hero h1{font-size:clamp(39px,5vw,63px);line-height:1.08;letter-spacing:-2.5px;margin:24px 0 15px;font-weight:950}.hero h1 span{background:linear-gradient(100deg,#6800d8,#a000e9);background-clip:text;color:transparent}.hero-copy>p{color:#59657c;font-size:17px;line-height:1.7;max-width:490px}.hero-actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:25px}.primary,.secondary{padding:14px 22px;border-radius:30px;font-size:13px;font-weight:900}.primary{color:white;background:linear-gradient(100deg,#7000dc,#a000e9);box-shadow:0 8px 22px #8000df38}.secondary{background:white;color:#252d42;box-shadow:0 5px 15px #17255412}.trust{display:flex;gap:15px;flex-wrap:wrap;margin-top:25px;color:#637089;font-size:12px;font-weight:800}.trust span:first-child{color:#11945b}.hero-visual{min-height:430px;position:relative;display:flex;align-items:center;justify-content:center}.glow-circle{position:absolute;width:min(390px,90%);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#ffb8d0 0,#ffdce9 40%,#eadbff 68%,transparent 70%);filter:blur(8px)}.big-heart{position:relative;z-index:2;display:flex;align-items:center;flex-direction:column}.big-heart .heart-logo{width:290px;height:270px;animation:beat 1.2s infinite;filter:drop-shadow(0 10px 20px #e51b3d77)}.heart-banner{background:linear-gradient(100deg,#ad0018,#fa2438,#bd001a);color:white;text-align:center;padding:15px 28px;min-width:290px;transform:rotate(-4deg);border-radius:7px 23px;box-shadow:0 12px 24px #bd001a44}.heart-banner strong{display:block;font-size:24px;font-style:italic}.heart-banner span{display:block;font-size:12px;margin-top:5px;font-style:italic}.hero-visual>.ecg{position:absolute;width:100%;height:75px;top:47%;z-index:1}.float-heart{position:absolute;color:#f31e42;text-shadow:0 0 12px #ff839c;z-index:3;animation:float 3s infinite}.h1{top:13%;left:10%;font-size:33px}.h2{top:20%;right:7%;font-size:42px}.h3{bottom:8%;left:13%;font-size:43px}.bubble{position:absolute;z-index:4;background:white;border:1px solid #eee2ff;padding:10px 13px;border-radius:30px;color:#7900d6;font-size:10px;font-weight:950;box-shadow:0 8px 20px #17255418}.b1{top:10%;right:0}.b2{bottom:5%;right:0;color:#e51b32}.tools-section{padding:75px 7% 85px}.section-title{text-align:center;margin:0 auto 30px}.section-title h2{font-size:clamp(28px,3.5vw,42px);letter-spacing:-1.3px;margin:12px 0}.section-title p{color:#69758c;font-size:14px}.search{max-width:470px;margin:28px auto 22px;border:1px solid #e5eaf3;background:#f9faff;border-radius:35px;padding:12px 18px;display:flex;align-items:center;gap:12px}.search span{font-size:25px;color:#7800d9}.search input{border:0;outline:0;background:transparent;flex:1;min-width:0;color:#18233a}.search button{border:0;background:none;cursor:pointer;color:#7600d9}.categories{display:flex;justify-content:center;flex-wrap:wrap;gap:9px;margin:25px 0 34px}.categories button{padding:11px 17px;border:1px solid #e9eaf2;background:white;border-radius:30px;color:#30384b;font-size:12px;font-weight:900;cursor:pointer}.categories button:hover,.categories .selected{background:linear-gradient(100deg,#7000dc,#a000e9);color:white;border-color:transparent}.tool-grid{max-width:1300px;margin:auto;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:19px}.tool-card{background:linear-gradient(145deg,#fff,#fbfaff);border:1px solid #e9edf5;border-radius:21px;padding:21px;min-height:220px;display:flex;flex-direction:column;box-shadow:0 8px 25px #1725540a;transition:.25s}.tool-card:hover{transform:translateY(-5px);box-shadow:0 15px 30px #17255418;border-color:#d9c2ff}.card-top{display:flex;align-items:center;justify-content:space-between}.tool-icon{width:55px;height:55px;display:grid;place-items:center;background:linear-gradient(145deg,#e4f3ff,#f0e6ff);border-radius:16px;font-size:28px}.free,.soon{font-size:10px;font-weight:950;padding:7px 10px;border-radius:20px;background:#dcfce7;color:#07864a}.soon{background:#f1e7ff;color:#8241b6}.tool-card h3{font-size:16px;margin:17px 0 7px}.tool-card p{font-size:12px;line-height:1.6;color:#69758b;margin:0 0 18px}.open{margin-top:auto;background:#f0e7ff;color:#6500c9;border-radius:25px;padding:11px 14px;display:flex;justify-content:space-between;font-size:12px;font-weight:950}.open span{font-size:17px}.disabled{color:#8b6ab1;background:#f5f0fa}.no-results{text-align:center;color:#6b7280;padding:40px}.workflow{padding:75px 8%;background:#faf9ff}.steps{max-width:1100px;margin:40px auto 0;display:grid;grid-template-columns:repeat(3,1fr);gap:22px}.steps article{position:relative;text-align:center;background:linear-gradient(145deg,#f0ebff,#fff);border:1px solid #eee5ff;border-radius:25px;padding:35px 20px}.steps article>b{position:absolute;top:-14px;left:calc(50% - 16px);width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:#7900dc;color:white;font-size:11px}.steps article>div{font-size:42px;margin:8px}.steps h3{font-size:17px}.steps p{font-size:12px;color:#69758b}.premium-area{margin:65px 7%;padding:42px 5%;border-radius:27px;background:linear-gradient(110deg,#201044,#5910a9,#7914dc);color:white;display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap}.premium-area span{font-size:11px;font-weight:900;color:#e3c8ff;letter-spacing:1px}.premium-area h2{font-size:34px;margin:12px 0}.premium-area p{color:#e8dcf8;font-size:14px}.premium-area>a{background:white;color:#7000ce;padding:14px 20px;border-radius:30px;font-size:13px;font-weight:950}footer{border-top:1px solid #e9edf4;padding:27px 7%;display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap;color:#69758b;font-size:12px}.footer-brand{display:flex;align-items:center;gap:12px;color:#151b2d}.footer-brand .heart-logo{width:48px;height:45px}.footer-brand p{margin:5px 0;color:#778197}.footer-brand b{font-size:15px}footer>a{color:#7000ce;font-weight:900}@keyframes beat{0%,100%{transform:scale(1)}12%{transform:scale(1.1)}24%{transform:scale(1)}38%{transform:scale(1.07)}52%{transform:scale(1)}}@keyframes ecg{0%{stroke-dashoffset:240}100%{stroke-dashoffset:0}}@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}@media(max-width:1100px){.header{flex-wrap:wrap;justify-content:center}nav{order:3;width:100%;justify-content:center}.tool-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:760px){.header{padding:12px}.brand .ecg{display:none}.header-buttons{display:none}nav{justify-content:flex-start;overflow-x:auto}nav a{white-space:nowrap;padding:10px}.hero{grid-template-columns:1fr;padding:45px 7% 20px}.hero-visual{min-height:350px}.big-heart .heart-logo{width:225px;height:215px}.heart-banner{min-width:235px}.heart-banner strong{font-size:20px}.tools-section,.workflow{padding:55px 5%}.tool-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.tool-card{padding:15px;min-height:210px}.tool-card h3{font-size:14px}.steps{grid-template-columns:1fr;gap:28px}.premium-area{margin:40px 5%;padding:28px 22px}footer{justify-content:center;text-align:center}}@media(max-width:390px){.tool-grid{grid-template-columns:1fr}.brand{font-size:18px}}@media(prefers-reduced-motion:reduce){.heart-logo,.mini-heart,.ecg path,.float-heart{animation:none}}
      `}</style>
    </main>
  );
}
