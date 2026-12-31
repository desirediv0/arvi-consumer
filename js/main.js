// Enquiries go to this address. It is also written in index.html (contact section and footer).
const CONTACT_EMAIL = "Founder.arvigroup@gmail.com";

const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let lenis;
let journey; // set while the sideways section is pinned

/* ---------- Header and menu ---------- */
const header = $("header");
const menuBtn = $("menu-btn");
const setMenu = (open) => {
  header.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", open);
  if (lenis) open ? lenis.stop() : lenis.start();
};
menuBtn.addEventListener("click", () => setMenu(!header.classList.contains("open")));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && header.classList.contains("open")) { setMenu(false); menuBtn.focus(); }
});
let lastY = 0;
const onScroll = () => {
  const y = scrollY;
  header.classList.toggle("solid", y > innerHeight * 0.85);
  header.classList.toggle("away", y > innerHeight * 0.85 && y > lastY);
  lastY = y;
};
addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ---------- In-page links ---------- */
document.querySelectorAll('a[href^="#"]:not(.skip)').forEach((a) =>
  a.addEventListener("click", (e) => {
    const target = document.querySelector(a.hash);
    if (!target) return;
    e.preventDefault();
    setMenu(false);
    if (lenis) lenis.scrollTo(a.hash === "#journey" && journey ? journey.start : target, { duration: 1.4 });
    else target.scrollIntoView();
    history.replaceState(null, "", a.hash);
  })
);

/* ---------- Motion ---------- */
const animate = () => {
  gsap.registerPlugin(ScrollTrigger, SplitText);

  lenis = new Lenis({ lerp: 0.11 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  // Hero: starts as the sun from the logo, then opens into the landscape
  const title = SplitText.create(".hero h1", { type: "lines", mask: "lines", linesClass: "ln" });
  gsap.set(".hero-text", { visibility: "visible" });
  gsap.timeline({ defaults: { ease: "power4.out" } })
    .fromTo(".hero-photo", { clipPath: "circle(0% at 48% 45%)" }, { clipPath: "circle(7% at 48% 45%)", duration: 0.7, ease: "back.out(2)" })
    .to(".hero-photo", { clipPath: "circle(115% at 48% 45%)", duration: 1.5, ease: "power3.inOut" }, "+=0.15")
    .from(".hero-photo img", { scale: 1.35, duration: 2.2, ease: "power2.out" }, 0.5)
    .from(title.lines, { yPercent: 120, duration: 1.1, stagger: 0.12, onComplete: () => title.revert() }, 1.5)
    .from(".hero-side", { y: 30, autoAlpha: 0, duration: 1 }, 1.9)
    .from(".site-header", { autoAlpha: 0, duration: 0.8, clearProps: "all" }, 1.7);
  gsap.to(".hero-photo", { yPercent: 18, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

  // Statement: words fill in while scrolling
  const words = SplitText.create(".big", { type: "words", ignore: ".chip" }).words;
  gsap.timeline({ scrollTrigger: { trigger: ".statement", start: "top 65%", end: "bottom 75%", scrub: 0.6 } })
    .from(words, { opacity: 0.14, stagger: 0.1 })
    .from(".chip", { scaleX: 0, stagger: 1, duration: 1 }, 0.4);

  // Field photo grows to fill the screen
  gsap.timeline({ scrollTrigger: { trigger: ".reveal", start: "top 90%", end: "top top", scrub: true } })
    .fromTo(".reveal", { clipPath: "inset(12% 26% 12% 26% round 28px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none" })
    .from(".reveal img", { scale: 1.3, ease: "none" }, 0);

  // Headings slide up line by line
  gsap.utils.toArray(".reveal h2, .card h2, .promise h2, .contact h2").forEach((h) => {
    const s = SplitText.create(h, { type: "lines", mask: "lines", linesClass: "ln" });
    gsap.from(s.lines, { yPercent: 120, duration: 1, stagger: 0.1, ease: "power4.out", onComplete: () => s.revert(), scrollTrigger: { trigger: h, start: "top 88%" } });
  });

  // Chapters: photo drifts, Hindi word slides, previous chapter sinks back
  const cards = gsap.utils.toArray(".card");
  cards.forEach((card, i) => {
    const st = { trigger: card, start: "top bottom", end: "top top", scrub: true };
    gsap.from(card.querySelector(".hindi"), { xPercent: 35, ease: "none", scrollTrigger: st });
    gsap.fromTo(card.querySelector("img"), { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { ...st, end: "+=200%" } });
    gsap.from(card.querySelectorAll("li"), { x: 40, autoAlpha: 0, duration: 0.8, stagger: 0.1, ease: "power3.out", scrollTrigger: { trigger: card, start: "top 40%" } });
    if (cards[i + 1]) gsap.to(card, { scale: 0.92, ease: "none", scrollTrigger: { trigger: cards[i + 1], start: "top bottom", end: "top top", scrub: true } });
  });

  // Languages: endless line that speeds up with scrolling
  const track = $("track");
  const copy = track.firstElementChild.cloneNode(true);
  copy.setAttribute("aria-hidden", "true");
  track.append(copy);
  const loop = gsap.to(track, { xPercent: -50, duration: 42, ease: "none", repeat: -1 });
  ScrollTrigger.create({
    trigger: ".languages",
    onToggle: (s) => (s.isActive ? loop.play() : loop.pause()),
    onUpdate: (s) => {
      gsap.to(loop, { timeScale: 1 + Math.min(Math.abs(s.getVelocity()) / 350, 5), duration: 0.2, overwrite: true });
      gsap.to(loop, { timeScale: 1, duration: 1.2, delay: 0.25 });
    },
  });

  // Journey: vertical scroll moves the photos sideways (desktop only)
  gsap.matchMedia().add("(min-width: 901px)", () => {
    const rail = $("rail");
    const distance = () => rail.scrollWidth - innerWidth;
    const move = gsap.to(rail, { x: () => -distance(), ease: "none", scrollTrigger: { trigger: ".journey", pin: true, scrub: 0.8, end: () => "+=" + distance(), invalidateOnRefresh: true, refreshPriority: 1 } });
    journey = move.scrollTrigger;
    rail.querySelectorAll("figure").forEach((f) => {
      gsap.fromTo(f.querySelector("img"), { xPercent: -12 }, { xPercent: 0, ease: "none", scrollTrigger: { trigger: f, containerAnimation: move, start: "left right", end: "right left", scrub: true } });
    });
    return () => { journey = null; };
  });

  // Promise icons draw attention one after another
  gsap.from(".promise li", { y: 70, autoAlpha: 0, duration: 1, stagger: 0.14, ease: "power3.out", scrollTrigger: { trigger: ".promise ul", start: "top 82%" } });
  gsap.fromTo(".contact-photo img", { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: ".contact", scrub: true } });
  gsap.from(".foot-logo", { yPercent: 45, autoAlpha: 0, ease: "none", scrollTrigger: { trigger: ".foot-logo", start: "top bottom", end: "clamp(top 60%)", scrub: true } });
};
if (!calm && window.gsap && window.Lenis) {
  // Wait for fonts so lines split correctly, but never longer than 1.5 seconds
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => {
    animate();
    addEventListener("load", () => ScrollTrigger.refresh());
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  });
} else {
  document.documentElement.classList.remove("js");
}

/* ---------- Contact form: opens the visitor's email app ---------- */
$("contact-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const status = $("form-status");
  if (!CONTACT_EMAIL) {
    status.textContent = "Our contact address is being set up, so this message was not sent. Please try again soon.";
    return;
  }
  const f = new FormData(e.target);
  const body = `${f.get("message")}\n\n${f.get("name")}\n${f.get("email")}`;
  location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(f.get("topic"))}&body=${encodeURIComponent(body)}`;
  status.textContent = "Your email app should now be open with the message ready to send.";
});

$("year").textContent = new Date().getFullYear();
