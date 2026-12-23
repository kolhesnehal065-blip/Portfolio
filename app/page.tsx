"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const POUR_SOURCE = "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261218_120031_f4dd9b2e-b4fd-4cba-a27c-e4a0f8d06a8d.png";
const imageAtWidth = (width: number) =>
  `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(POUR_SOURCE)}&w=${width}&q=85`;
const POUR_IMAGE = imageAtWidth(1280);
const POUR_DETAIL_IMAGE = imageAtWidth(2688);

type LiquidPoint = { x: number; y: number; width: number };

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smooth01 = (value: number) => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};
const segment = (time: number, start: number, end: number) =>
  smooth01((time - start) / (end - start));

function paintLiquidBand(
  context: CanvasRenderingContext2D,
  points: LiquidPoint[],
  scale: number,
  shift: number,
  color: string,
  closed = false,
) {
  if (points.length < 2) return;
  const near: Array<{ x: number; y: number }> = [];
  const far: Array<{ x: number; y: number }> = [];

  points.forEach((point, index) => {
    const previous = points[closed ? (index - 1 + points.length) % points.length : Math.max(0, index - 1)];
    const next = points[closed ? (index + 1) % points.length : Math.min(points.length - 1, index + 1)];
    const dx = next.x - previous.x;
    const dy = next.y - previous.y;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length;
    const ny = dx / length;
    const half = point.width * scale * 0.5;
    const offset = point.width * shift;
    near.push({ x: point.x + nx * (offset + half), y: point.y + ny * (offset + half) });
    far.push({ x: point.x + nx * (offset - half), y: point.y + ny * (offset - half) });
  });

  context.beginPath();
  context.moveTo(near[0].x, near[0].y);
  for (let i = 1; i < near.length; i += 1) context.lineTo(near[i].x, near[i].y);
  for (let i = far.length - 1; i >= 0; i -= 1) context.lineTo(far[i].x, far[i].y);
  context.closePath();
  context.fillStyle = color;
  context.fill();
}

function paintDroplet(context: CanvasRenderingContext2D, x: number, y: number, radius: number, angle: number) {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.scale(1.3, 0.82);
  const shine = context.createRadialGradient(-radius * 0.35, -radius * 0.42, radius * 0.08, 0, 0, radius);
  shine.addColorStop(0, "#f1c7b2");
  shine.addColorStop(0.28, "#d98a79");
  shine.addColorStop(1, "#6c2039");
  context.fillStyle = shine;
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "rgba(255,238,224,.8)";
  context.beginPath();
  context.arc(-radius * 0.3, -radius * 0.32, Math.max(0.8, radius * 0.24), 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawSpiralSplash(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  pourImage: HTMLImageElement,
) {
  const centerX = width / 2;
  const centerY = height / 2;
  const diagonal = Math.hypot(width, height) / 2;
  const radius = Math.min(Math.max(width * 0.06, Math.min(width, height) * 0.09), Math.min(width, height) * 0.11);
  const ringKnots = [
    [1.16, 0.157], [1.24, 0.383], [1.32, 0.436], [1.4, 0.523],
    [1.48, 0.575], [1.56, 0.784], [1.64, 0.871], [1.8, 1.08], [2.05, 1.4],
  ];
  let ringRadius = radius * 1.5;
  if (time >= 1.16) {
    for (let i = 1; i < ringKnots.length; i += 1) {
      const [endTime, endShare] = ringKnots[i];
      const [startTime, startShare] = ringKnots[i - 1];
      if (time <= endTime) {
        const progress = clamp01((time - startTime) / (endTime - startTime));
        ringRadius = diagonal * (startShare + (endShare - startShare) * progress);
        break;
      }
      if (i === ringKnots.length - 1) ringRadius = diagonal * endShare;
    }
  }

  const darkAlpha = 1 - segment(time, 1.22, 1.55);
  context.clearRect(0, 0, width, height);
  if (darkAlpha > 0.001) {
    const dark = context.createRadialGradient(centerX, centerY, radius * 0.1, centerX, centerY, diagonal * 1.2);
    dark.addColorStop(0, "#4a2430");
    dark.addColorStop(1, "#211018");
    context.globalAlpha = darkAlpha;
    context.fillStyle = dark;
    context.fillRect(0, 0, width, height);
    context.globalAlpha = 1;
  }

  const ringWidth = time < 1.16
    ? 0
    : Math.max(radius * 0.5, diagonal * (0.12 + 0.07 * segment(time, 1.24, 1.9))) * segment(time, 1.16, 1.24) + radius * 0.5 * (1 - segment(time, 1.16, 1.24));

  if (time >= 1.16 && darkAlpha > 0.01) {
    context.save();
    context.globalCompositeOperation = "destination-out";
    context.beginPath();
    context.arc(centerX, centerY, Math.max(0, ringRadius - ringWidth * 0.3), 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  const dropAlpha = segment(time, 0, 0.25) * (1 - segment(time, 1.16, 1.26));
  if (dropAlpha > 0.001) {
    context.save();
    context.globalAlpha = dropAlpha;
    context.beginPath();
    context.arc(centerX, centerY, radius, 0, Math.PI * 2);
    context.clip();
    const drop = context.createRadialGradient(centerX - radius * 0.28, centerY - radius * 0.32, radius * 0.08, centerX, centerY, radius);
    drop.addColorStop(0, "#f0c2a9");
    drop.addColorStop(0.52, "#c87b70");
    drop.addColorStop(1, "#672139");
    context.fillStyle = drop;
    context.fillRect(centerX - radius, centerY - radius, radius * 2, radius * 2);
    if (pourImage.complete && pourImage.naturalWidth > 0) {
      context.globalAlpha = dropAlpha * 0.58;
      context.drawImage(pourImage, centerX - radius, centerY - radius, radius * 2, radius * 2);
    }
    context.restore();

    context.save();
    context.globalAlpha = dropAlpha * 0.72;
    context.strokeStyle = "rgba(255,232,216,.78)";
    context.lineWidth = Math.max(1, radius * 0.035);
    context.beginPath();
    context.arc(centerX, centerY, radius * 0.96, Math.PI * 0.95, Math.PI * 1.6);
    context.stroke();
    context.restore();
  }

  const spiralAlpha = 1 - segment(time, 1.24, 1.5);
  if (spiralAlpha > 0.001 && time >= 0.38) {
    const startU = -1.2;
    const endU = 3.05 * Math.PI + 0.4;
    const head = time < 0.52
      ? startU + (0 - startU) * segment(time, 0.42, 0.52)
      : endU * Math.pow(segment(time, 0.52, 1.18), 1.1);
    const tail = startU + (1.1 * Math.PI + 0.4 - startU) * segment(time, 0.95, 1.35);
    const carry = Math.max(1, ringRadius / (radius * 1.5));
    const samples: LiquidPoint[] = [];
    const total = Math.max(12, Math.ceil(Math.max(0, head - tail) / 0.035));
    for (let i = 0; i <= total; i += 1) {
      const u = tail + (head - tail) * (i / total);
      const phi = -Math.PI / 2 - 0.7 - u;
      const pathRadius = radius * (1.45 + 3.4 * Math.exp(-u / 1.5)) * carry;
      const taper = Math.max(0.35, smooth01((u - tail) / 0.5) * (0.75 + 0.25 * smooth01((head - u) / 0.25)));
      const bandWidth = radius * (0.16 + 0.4 * smooth01((u - 0.8 * Math.PI - 0.4) / (1.6 * Math.PI))) *
        (1 + 0.55 * segment(time, 1, 1.2)) * Math.pow(carry, 0.55) * taper;
      samples.push({ x: centerX + Math.cos(phi) * pathRadius, y: centerY + Math.sin(phi) * pathRadius, width: bandWidth });
    }
    context.save();
    context.globalAlpha = spiralAlpha;
    const liquidLayers = [
      [1, 0, "#5d1f36"], [0.86, -0.03, "#9c4b60"], [0.5, -0.1, "#d58b83"], [0.14, -0.24, "rgba(255,238,224,.92)"],
    ] as const;
    liquidLayers.forEach(([scale, shift, color], index) => {
      if (index === 0) {
        context.shadowColor = "rgba(54,15,28,.38)";
        context.shadowBlur = radius * 0.28;
      } else {
        context.shadowBlur = 0;
      }
      paintLiquidBand(context, samples, scale, shift, color);
    });
    if (samples.length) {
      const last = samples[samples.length - 1];
      paintDroplet(context, last.x, last.y, last.width * 0.55, -0.4);
    }
    context.restore();
  }

  if (time >= 1.12) {
    const ringAlpha = segment(time, 1.12, 1.16);
    const ring: LiquidPoint[] = [];
    for (let i = 0; i < 140; i += 1) {
      const phi = (i / 140) * Math.PI * 2;
      const wave = 1 + 0.05 * Math.sin(3 * phi + 5 * time) + 0.025 * Math.sin(5 * phi - 3.2 * time);
      const widthWave = 1 + 0.22 * Math.sin(2 * phi + 1.3 + 2 * time);
      ring.push({
        x: centerX + Math.cos(phi) * ringRadius * wave,
        y: centerY + Math.sin(phi) * ringRadius * wave,
        width: Math.max(radius * 0.5, ringWidth) * widthWave,
      });
    }
    context.save();
    context.globalAlpha = ringAlpha;
    const ringLayers = [
      [1, 0, "#5d1f36"], [0.86, -0.03, "#9c4b60"], [0.5, -0.1, "#d58b83"], [0.14, -0.24, "rgba(255,238,224,.92)"],
    ] as const;
    ringLayers.forEach(([scale, shift, color], index) => {
      if (index === 0) {
        context.shadowColor = "rgba(54,15,28,.32)";
        context.shadowBlur = Math.max(4, ringWidth * 0.24);
      } else {
        context.shadowBlur = 0;
      }
      paintLiquidBand(context, ring, scale, shift, color, true);
    });

    for (let index = 0; index < 26; index += 1) {
      const angle = (index / 26) * Math.PI * 2 + index * 1.7;
      const progress = clamp01((time - 1.2 - (index % 7) * 0.035) / 0.7);
      const out = diagonal * (0.16 + ((index * 37) % 100) / 230) * progress;
      const size = radius * (0.06 + ((index * 13) % 10) / 75) * (1 - 0.45 * progress);
      paintDroplet(context, centerX + Math.cos(angle) * (ringRadius + ringWidth * 0.4 + out), centerY + Math.sin(angle) * (ringRadius + ringWidth * 0.4 + out), size, angle);
    }
    context.restore();
  }
}

const projects = [
  {
    number: "01 / 03",
    type: "Internship exposure",
    title: "JSGSmile",
    summary:
      "Exploring the workflows behind procurement and supplier management, from requests and tenders to order follow-through.",
    tags: ["Enterprise web", "Product workflows"],
    art: "procure",
    detail: (
      <>
        <strong>My internship exposure:</strong> UI review, testing, technical
        documentation, and learning how buyer and supplier workflows connect.
        Specific feature ownership and implementation details can be added once
        confirmed.
      </>
    ),
  },
  {
    number: "02 / 03",
    type: "HackGenX 2026 · Team Inception",
    title: "Janseva Tracker",
    summary:
      "A civic grievance-management team project focused on clearer reporting, location context, and administrative follow-up.",
    tags: ["Civic tech", "Team project"],
    art: "janseva",
    detail: (
      <>
        <strong>Project direction:</strong> complaint reports with images and
        map locations, duplicate-issue detection, and an admin dashboard. Add
        your individual role and the final demo or repository link when ready.
      </>
    ),
  },
  {
    number: "03 / 03",
    type: "SIH 2026 · Team Pixel Pirates",
    title: "SmartProcure",
    summary:
      "A hackathon concept for helping teams review GeM bid documents and spot compliance details that need attention.",
    tags: ["Document workflows", "AI concept"],
    art: "smart",
    detail: (
      <>
        <strong>Concept explored:</strong> extracting information from
        documents and surfacing compliance and risk signals for human review.
        The final implementation scope and individual contribution still need
        confirmation.
      </>
    ),
  },
];

const socialLinks = {
  github: "https://github.com/kolhesnehal065-blip",
  linkedin: "https://www.linkedin.com/in/snehal-kolhe-453860352/",
};

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="19.5" fill="currentColor" />
      <text x="7.5" y="28" fill="#ead7b8" fontFamily="Allura, cursive" fontSize="27">S</text>
      <path d="M23 13v15m0-7 8-8m-8 8 8 7" fill="none" stroke="#ead7b8" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.35" />
      <circle cx="31.5" cy="10" r="1" fill="#ead7b8" />
    </svg>
  );
}

function GithubIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.08c-3.1.67-3.76-1.32-3.76-1.32-.5-1.28-1.24-1.62-1.24-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.72 1.15 1.72 1.15 1 .1.6.99 1.91 1.89.26-.39.53-.66.81-.81-2.47-.28-5.06-1.24-5.06-5.51 0-1.22.44-2.22 1.16-3-.12-.29-.5-1.43.11-2.98 0 0 .95-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.1-1.45 3.05-1.15 3.05-1.15.61 1.55.23 2.69.11 2.98.72.78 1.16 1.78 1.16 3 0 4.28-2.6 5.22-5.08 5.5.34.3.63.88.63 1.78v2.63c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
    </svg>
  );
}

function LinkedinIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.45 2H3.55A1.55 1.55 0 0 0 2 3.55v16.9A1.55 1.55 0 0 0 3.55 22h16.9A1.55 1.55 0 0 0 22 20.45V3.55A1.55 1.55 0 0 0 20.45 2ZM8 18.4H5.05V9H8Zm-1.48-10.7a1.71 1.71 0 1 1 0-3.42 1.71 1.71 0 0 1 0 3.42Zm12.43 10.7H16V13.8c0-1.1-.02-2.52-1.54-2.52-1.54 0-1.78 1.2-1.78 2.44v4.68H9.74V9h2.82v1.28h.04a3.1 3.1 0 0 1 2.8-1.54c2.99 0 3.55 1.97 3.55 4.53Z" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M3 10h13M10 4l6 6-6 6" />
    </svg>
  );
}

function ProjectArtwork({ type }: { type: string }) {
  if (type === "janseva") {
    return (
      <div className="project-art janseva" aria-hidden="true">
        <div className="map-grid" />
        <div className="map-marker" />
        <div className="map-label">Janseva · complaint map</div>
      </div>
    );
  }

  if (type === "smart") {
    return (
      <div className="project-art smart" aria-hidden="true">
        <div className="smart-doc">
          <div className="doc-title">BID DOCUMENT<br />COMPLIANCE REVIEW</div>
          <i /><i /><i /><i /><i />
        </div>
        <div className="risk-tag">AI-assisted review</div>
      </div>
    );
  }

  return (
    <div className="project-art procure" aria-hidden="true">
      <div className="mini-ui">
        <div className="mini-top"><i /><i /><i /></div>
        <div className="mini-nav"><i /><i /><i /></div>
        <div className="mini-body">
          <div className="mini-line short" />
          <div className="mini-line long" />
          <div className="mini-table">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const pageRef = useRef<HTMLDivElement>(null);
  const splashRef = useRef<HTMLCanvasElement>(null);

  useGSAP(() => {
    const scope = pageRef.current;
    if (!scope) return;

    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const loader = scope.querySelector<HTMLElement>(".site-loader");
      let loaderWasSeen = false;
      try {
        loaderWasSeen = window.sessionStorage.getItem("snehal-portfolio-loader") === "done";
      } catch {
        loaderWasSeen = false;
      }
      const playIntro = !loaderWasSeen && window.scrollY <= 20;

      if (playIntro && loader) {
        gsap.set(loader, { display: "grid", autoAlpha: 1 });
        const loaderTimeline = gsap.timeline({
          onComplete: () => {
            try {
              window.sessionStorage.setItem("snehal-portfolio-loader", "done");
            } catch {
              // The loader can still complete when storage is unavailable.
            }
          },
        });
        loaderTimeline
          .from(".loader-mark", { scale: 0.74, rotation: -14, autoAlpha: 0, duration: 0.52, ease: "back.out(1.6)" })
          .from(".loader-name, .loader-caption", { y: 10, autoAlpha: 0, duration: 0.42, stagger: 0.08, ease: "power2.out" }, "-=0.18")
          .fromTo(".loader-fill", { scaleX: 0 }, { scaleX: 1, duration: 1.12, ease: "power2.inOut" }, 0.25)
          .to(".loader-content", { y: -8, autoAlpha: 0, duration: 0.34, ease: "power2.in" }, 1.46)
          .to(loader, { autoAlpha: 0, duration: 0.38, ease: "power2.inOut" }, 1.48)
          .set(loader, { display: "none" });
      } else if (loader) {
        gsap.set(loader, { display: "none" });
      }

      let resizeSplash: (() => void) | undefined;
      let restoreScroll = () => {};
      const splashCanvas = splashRef.current;
      const splashContext = splashCanvas?.getContext("2d", { alpha: true });

      if (playIntro && splashCanvas && splashContext) {
        const oldHtmlOverflow = document.documentElement.style.overflow;
        const oldBodyOverflow = document.body.style.overflow;
        restoreScroll = () => {
          document.documentElement.style.overflow = oldHtmlOverflow;
          document.body.style.overflow = oldBodyOverflow;
        };

        document.documentElement.style.overflow = "hidden";
        document.body.style.overflow = "hidden";
        splashCanvas.style.display = "block";

        const splashImage = new Image();
        splashImage.crossOrigin = "anonymous";
        splashImage.src = POUR_IMAGE;
        const splashClock = { time: 0 };
        const draw = () => {
          const width = window.innerWidth;
          const height = window.innerHeight;
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const pixelWidth = Math.round(width * dpr);
          const pixelHeight = Math.round(height * dpr);
          if (splashCanvas.width !== pixelWidth || splashCanvas.height !== pixelHeight) {
            splashCanvas.width = pixelWidth;
            splashCanvas.height = pixelHeight;
          }
          splashContext.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawSpiralSplash(splashContext, width, height, splashClock.time, splashImage);
        };

        resizeSplash = draw;
        window.addEventListener("resize", resizeSplash, { passive: true });
        gsap.to(splashClock, {
          time: 2.05,
          duration: 2.05,
          ease: "none",
          onUpdate: draw,
          onComplete: () => {
            splashCanvas.style.display = "none";
            restoreScroll();
          },
        });
      }

      const entrance = gsap.timeline({ defaults: { ease: "power3.out" } });
      entrance
        .from(".topbar", { y: -18, autoAlpha: 0, duration: 0.65 })
        .from(".brand-mark", { rotation: -18, scale: 0.76, transformOrigin: "50% 50%", duration: 0.52 }, "-=0.38")
        .from(".hero-kicker", { y: 12, autoAlpha: 0, duration: 0.45 }, "-=0.3")
        .from(".hero-line", { yPercent: 115, duration: 0.85, stagger: 0.11 }, "-=0.14")
        .from(".hero-summary, .hero-actions", { y: 18, autoAlpha: 0, duration: 0.6, stagger: 0.1 }, "-=0.38")
        .from(".art-window", { y: 32, rotate: 7, scale: 0.94, autoAlpha: 0, duration: 1 }, "-=0.75")
        .from(".float-note", { y: 14, autoAlpha: 0, duration: 0.45, stagger: 0.1 }, "-=0.45");

      gsap.to(".orbit", { rotation: 360, duration: 24, ease: "none", repeat: -1 });
      gsap.to(".orbit", { y: -7, duration: 2.6, ease: "sine.inOut", repeat: -1, yoyo: true });

      gsap.fromTo(
        ".scroll-progress",
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: "none",
          scrollTrigger: { trigger: ".site-shell", start: "top top", end: "bottom bottom", scrub: true },
        },
      );

      gsap.fromTo(
        ".project-grid",
        { clipPath: "circle(0% at 50% 50%)" },
        {
          clipPath: "circle(145% at 50% 50%)",
          ease: "none",
          scrollTrigger: {
            trigger: ".work",
            start: "top 95%",
            end: "top 42%",
            scrub: 0.7,
          },
        },
      );

      gsap.fromTo(
        ".expertise-card",
        { y: 28, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.72,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".expertise-grid",
            start: "top 82%",
            toggleActions: "play none none reverse",
          },
        },
      );

      gsap.fromTo(
        ".project-card",
        { y: 34, scale: 0.98, autoAlpha: 0 },
        {
          y: 0,
          scale: 1,
          autoAlpha: 1,
          duration: 0.68,
          stagger: 0.14,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".project-grid",
            start: "top 82%",
            toggleActions: "play none none reverse",
          },
        },
      );

      gsap.fromTo(
        ".timeline-item",
        { x: -22, autoAlpha: 0 },
        {
          x: 0,
          autoAlpha: 1,
          duration: 0.65,
          stagger: 0.16,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".timeline",
            start: "top 82%",
            toggleActions: "play none none reverse",
          },
        },
      );

      gsap.fromTo(
        ".skill-group",
        { y: 22, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.62,
          stagger: 0.11,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".skill-groups",
            start: "top 84%",
            toggleActions: "play none none reverse",
          },
        },
      );

      gsap.fromTo(
        ".manifesto-orbit",
        { rotation: -12 },
        {
          rotation: 18,
          ease: "none",
          scrollTrigger: {
            trigger: ".manifesto",
            start: "top bottom",
            end: "bottom top",
            scrub: 1,
          },
        },
      );

      scope.querySelectorAll<HTMLElement>(".reveal").forEach((item) => {
        gsap.fromTo(
          item,
          { y: 24, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.75,
            ease: "power3.out",
            scrollTrigger: {
              trigger: item,
              start: "top 88%",
              toggleActions: "play none none reverse",
            },
          },
        );
      });

      return () => {
        if (resizeSplash) window.removeEventListener("resize", resizeSplash);
        restoreScroll();
      };
    });

    return () => media.revert();
  }, { scope: pageRef });

  return (
    <div className="site-shell" ref={pageRef}>
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="site-loader" aria-hidden="true">
        <div className="loader-content">
          <div className="loader-mark"><BrandMark /></div>
          <div className="loader-name">Snehal Kolhe</div>
          <div className="loader-track"><span className="loader-fill" /></div>
          <p className="loader-caption">Making room for what comes next</p>
        </div>
      </div>
      <header className="topbar">
        <nav className="nav wrap" aria-label="Main navigation">
          <a className="brand" href="#top" aria-label="Snehal Kolhe, home">
            <BrandMark />
            <span>Snehal Kolhe</span>
          </a>
          <div className="nav-links">
            <a href="#about">About</a>
            <a href="#expertise">Expertise</a>
            <a href="#work">Work</a>
            <a href="#contact">Contact</a>
          </div>
          <div className="nav-social" aria-label="Social profiles">
            <a href={socialLinks.github} target="_blank" rel="noreferrer" aria-label="GitHub profile"><GithubIcon /></a>
            <a href={socialLinks.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn profile"><LinkedinIcon /></a>
          </div>
        </nav>
        <div className="scroll-progress" aria-hidden="true" />
      </header>

      <canvas className="spiral-splash" ref={splashRef} aria-hidden="true" />

      <main id="main">
        <section className="hero wrap" id="top" aria-labelledby="hero-title">
          <div className="hero-copy">
            <div className="eyebrow hero-kicker">Snehal Kolhe / Computer engineering</div>
            <h1 id="hero-title"><span className="hero-line">A different</span><span className="hero-line name-last">perspective.</span></h1>
            <p className="hero-summary">I build thoughtful web experiences and explore practical AI, bringing a curious engineering mindset to everyday problems.</p>
            <div className="hero-actions">
              <a className="button" href="#work">Explore selected work <ArrowIcon /></a>
              <a className="button secondary" href="#about">A little about me</a>
            </div>
          </div>

          <div className="hero-visual" aria-label="Snehal Kolhe monogram artwork">
            <div className="hero-ai-backdrop" aria-hidden="true" style={{ backgroundImage: `url("${POUR_IMAGE}")` }} />
            <div className="orbit" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2.7v18.6M2.7 12h18.6M5.4 5.4l13.2 13.2m0-13.2L5.4 18.6" /></svg></div>
            <div className="float-note one">Curious by default</div>
            <div className="art-window" aria-hidden="true">
              <div className="window-bar"><i /><i /><i /><span className="window-path">snehal / portfolio</span></div>
              <div className="art-canvas">
                <span className="art-index">PERSONAL SPACE — 01</span>
                <span className="art-circle" />
                <span className="monogram">SK</span>
                <div className="art-caption"><div><strong>Learning out loud.</strong><span>Ideas into useful software</span></div><span className="art-version">2026 ↗</span></div>
              </div>
            </div>
            <div className="float-note two">Web · People · Possibility</div>
          </div>
          <div className="hero-bottom"><span>Based in Jalgaon, India</span><span className="scroll-cue"><i aria-hidden="true" />Scroll to explore</span></div>
        </section>

        <div className="rule wrap" aria-hidden="true" />

        <section className="section expertise wrap" id="expertise" aria-labelledby="expertise-title">
          <div className="section-head reveal">
            <div><div className="section-kicker">Think. Create. Transform.</div><h2 id="expertise-title">Where curiosity<br />meets <em>execution.</em></h2></div>
            <p className="section-intro">Bringing together technology, thoughtful design and steady problem-solving to build what comes next.</p>
          </div>
          <div className="expertise-grid">
            <article className="expertise-card"><div className="expertise-top"><span>01 / 04</span><span aria-hidden="true">✳</span></div><h3>AI &amp; Generative AI</h3><p>Exploring where AI, OCR and data can make practical workflows more helpful.</p><a href="#work" aria-label="See related projects">↗</a></article>
            <article className="expertise-card"><div className="expertise-top"><span>02 / 04</span><span aria-hidden="true">&lt;/&gt;</span></div><h3>Software engineering</h3><p>Working across frontend, backend, databases and testing to build dependable web apps.</p><a href="#work" aria-label="See related projects">↗</a></article>
            <article className="expertise-card featured"><div className="expertise-top"><span>03 / 04</span><span aria-hidden="true">⌘</span></div><h3>Web &amp; mobile</h3><p>Building responsive interfaces with HTML, CSS, JavaScript, React and Next.js.</p><a href="#work" aria-label="See related projects">↗</a></article>
            <article className="expertise-card"><div className="expertise-top"><span>04 / 04</span><span aria-hidden="true">◫</span></div><h3>Team development</h3><p>Clear communication, Git and GitHub workflows, documentation, and learning with a team.</p><a href="#experience" aria-label="See experience">↗</a></article>
          </div>
        </section>

        <section className="manifesto" aria-labelledby="manifesto-title">
          <div className="manifesto-inner wrap reveal">
            <div className="section-kicker">The way I work</div>
            <h2 id="manifesto-title">Think beyond<br /><em>the expected.</em></h2>
            <p>Curiosity keeps me exploring. Practical thinking helps turn an idea into something people can use.</p>
            <span className="manifesto-orbit" aria-hidden="true" />
          </div>
        </section>

        <section className="section wrap" id="about" aria-labelledby="about-title">
          <div className="section-head reveal">
            <div><div className="section-kicker">A bit about me</div><h2 id="about-title">Curious by nature.<br />Building by iteration.</h2></div>
            <p className="section-intro">A computer engineering student learning how to turn real needs into clear, reliable digital products.</p>
          </div>
          <div className="about-grid">
            <blockquote className="about-quote reveal">I like the moment an idea becomes something <em>someone can actually use.</em></blockquote>
            <div className="about-copy reveal">
              <p>My work and learning span <strong>frontend, backend, databases, testing, and collaborative development.</strong> I enjoy understanding how a product works end to end, then finding small ways to make it easier to use.</p>
              <p>I’m also exploring <strong>AI and Generative AI</strong> with a practical question in mind: where can these tools help people get useful work done?</p>
              <div className="edu-card"><div className="micro-label">Currently studying</div><h3>Computer Engineering</h3><p>SSBT’s College of Engineering &amp; Technology · Jalgaon, Maharashtra</p></div>
            </div>
          </div>
        </section>

        <section
          className="section work"
          id="work"
          aria-labelledby="work-title"
          style={{ backgroundImage: `linear-gradient(rgba(241,227,220,.94), rgba(241,227,220,.94)), url("${POUR_DETAIL_IMAGE}")` }}
        >
          <div className="wrap">
            <div className="section-head reveal">
              <div><div className="section-kicker">Selected work &amp; explorations</div><h2 id="work-title">Built to solve.<br /><em>Designed to evolve.</em></h2></div>
              <p className="section-intro">Projects shaped by real workflows, collaborative problem-solving and an interest in useful technology.</p>
            </div>
            <div className="project-grid">
              {projects.map((project) => (
                <article className="project-card" key={project.title}>
                  <ProjectArtwork type={project.art} />
                  <div className="project-content">
                    <div className="project-meta"><span>{project.type}</span><span className="project-number">{project.number}</span></div>
                    <h3>{project.title}</h3>
                    <p>{project.summary}</p>
                    <div className="project-tags">{project.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
                    <details className="project-details"><summary>More context <span aria-hidden="true">+</span></summary><div>{project.detail}</div></details>
                  </div>
                </article>
              ))}
            </div>
            <p className="work-note">Project visuals are illustrative. Hackathon descriptions show the team’s project direction; they do not claim specific individual ownership.</p>
          </div>
        </section>

        <section className="section wrap" id="experience" aria-labelledby="experience-title">
          <div className="path-grid">
            <div className="path-lead reveal">
              <div className="section-kicker">The path so far</div>
              <h2 id="experience-title">Learning through real work.</h2>
              <p>Good software comes from asking better questions, sharing progress early, and making the next iteration clearer than the last.</p>
              <div className="mini-mark" aria-hidden="true">SK</div>
            </div>
            <div className="timeline">
              <article className="timeline-item"><div className="timeline-year">Experience</div><div><h3>PugArch Technology</h3><div className="role">Full Stack Developer Intern</div><p>Contributed within a collaborative software team through UI improvements, testing, documentation, and knowledge sharing. Gained exposure to frontend and backend workflows, databases, and Git-based collaboration.</p></div></article>
              <article className="timeline-item"><div className="timeline-year">Education</div><div><h3>SSBT’s College of Engineering &amp; Technology</h3><div className="role">Computer Engineering · Expected graduation 2028</div><p>Building a foundation in software engineering while developing practical web projects and exploring AI-oriented ideas.</p></div></article>
              <article className="timeline-item"><div className="timeline-year">Next</div><div><h3>Keep making, keep learning</h3><div className="role">Full-stack development · Useful AI</div><p>Interested in production-minded software, thoughtful interfaces, and solving everyday problems with technology.</p></div></article>
            </div>
          </div>
        </section>

        <section className="section skills" id="skills" aria-labelledby="skills-title">
          <div className="wrap">
            <div className="section-head reveal">
              <div><div className="section-kicker">Tools &amp; topics</div><h2 id="skills-title">What I’m working with.</h2></div>
              <p className="section-intro">A developing toolkit across web engineering, databases, collaboration, and AI exploration.</p>
            </div>
            <div className="skill-groups">
              <div className="skill-group"><div className="micro-label">01 / Frontend</div><h3>Build the interface</h3><p>HTML · CSS · JavaScript<br />React · Next.js</p></div>
              <div className="skill-group"><div className="micro-label">02 / Backend</div><h3>Connect the pieces</h3><p>Node.js · Express.js<br />PostgreSQL</p></div>
              <div className="skill-group"><div className="micro-label">03 / Workflow</div><h3>Work together</h3><p>Git · GitHub · VS Code<br />Testing · Documentation</p></div>
              <div className="skill-group"><div className="micro-label">04 / Exploring</div><h3>Stay curious</h3><p>Generative AI · AI/ML<br />OCR · Java · Kotlin</p></div>
            </div>
            <p className="skill-note">This list mixes hands-on experience and active learning. It doesn’t imply the same level of experience with every tool.</p>
          </div>
        </section>

        <section className="contact" id="contact" aria-labelledby="contact-title">
          <div className="contact-inner wrap reveal">
            <div>
              <div className="section-kicker">Have an idea in mind?</div>
              <h2 id="contact-title">Let&apos;s build<br /><em>what&apos;s next.</em></h2>
              <p className="contact-copy">I&apos;m happy to connect about internships, collaborative projects, and thoughtful ways to use technology.</p>
            </div>
            <div className="contact-links">
              <a className="contact-cta" href={socialLinks.linkedin} target="_blank" rel="noreferrer">Start a conversation <ArrowIcon /></a>
              <a href={socialLinks.github} target="_blank" rel="noreferrer"><span><GithubIcon /></span>GitHub</a>
              <a href={socialLinks.linkedin} target="_blank" rel="noreferrer"><span><LinkedinIcon /></span>LinkedIn</a>
            </div>
          </div>
        </section>
      </main>

      <footer><div className="footer-row wrap"><span>© {new Date().getFullYear()} Snehal Kolhe</span><a href="#top">Back to the top ↑</a></div></footer>
    </div>
  );
}
