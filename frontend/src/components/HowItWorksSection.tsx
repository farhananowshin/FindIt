"use client";

import React, { useState, useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";

interface HowItWorksSectionProps {
  onOpenReport?: (type: "lost" | "found") => void;
  onExploreFeed?: () => void;
}

export default function HowItWorksSection({
  onOpenReport,
  onExploreFeed,
}: HowItWorksSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [hasEntered, setHasEntered] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -30px 0px",
      }
    );

    const currentEl = sectionRef.current;
    if (currentEl) observer.observe(currentEl);
    const fallback = window.setTimeout(() => setHasEntered(true), 900);

    return () => {
      observer.disconnect();
      window.clearTimeout(fallback);
    };
  }, []);

  const steps = [
    {
      step: "01",
      title: "Report an item",
      description:
        "Add a photo, mark the Sylhet area, and post in under a minute.",
      action: () => onOpenReport?.("lost"),
      actionLabel: "Start a report",
    },
    {
      step: "02",
      title: "Review matches",
      description:
        "We compare photos, details, and nearby locations for you.",
      action: onExploreFeed,
      actionLabel: "Browse reports",
    },
    {
      step: "03",
      title: "Verify and pick up",
      description:
        "Answer a quick private check and collect your item safely.",
      action: () => onOpenReport?.("found"),
      actionLabel: "Report a found item",
    },
  ];

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      className="border-b border-[#DDD7CB] bg-[#ECE8DE]"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-14 lg:py-20 flex flex-col gap-10">
        {/* Centered Editorial Header */}
        <div className="flex flex-col items-center text-center gap-2 max-w-2xl mx-auto">
          <h2 className="font-display text-[28px] leading-[34px] lg:text-[40px] lg:leading-[46px] font-semibold tracking-[-0.4px] text-[#1E2420]">
            How it works
          </h2>
          <p className="font-body text-[14px] leading-[22px] text-[#3F4742]">
            Three simple steps from losing something to getting it back safely.
          </p>
        </div>

        {/* Clean Box-Free Editorial 3-Column Steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
          {steps.map((item, index) => (
            <div
              key={item.step}
              onClick={() => item.action?.()}
              style={{
                opacity: hasEntered ? 1 : 0,
                transform: hasEntered
                  ? "translate3d(0, 0, 0)"
                  : "translate3d(0, 16px, 0)",
                transition: `opacity 600ms cubic-bezier(0.22, 1, 0.36, 1) ${index * 110}ms, transform 640ms cubic-bezier(0.22, 1, 0.36, 1) ${index * 110}ms`,
              }}
              className="group border-t border-[#C9C1B2] pt-6 flex flex-col justify-between gap-6 cursor-pointer hover:border-[#245B45] transition-colors duration-300"
            >
              <div className="flex flex-col gap-3">
                <span className="font-display text-[36px] leading-none font-semibold text-[#245B45]/85 tabular-nums group-hover:text-[#245B45] transition-colors duration-200">
                  {item.step}
                </span>

                <h3 className="font-headline text-[22px] leading-[28px] font-semibold text-[#1E2420] pt-1">
                  {item.title}
                </h3>

                <p className="font-body text-[14px] leading-[23px] text-[#3F4742] max-w-[34ch]">
                  {item.description}
                </p>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  item.action?.();
                }}
                className="self-start inline-flex items-center gap-1.5 font-label text-[13px] font-medium text-[#245B45] group-hover:text-[#1E2420] transition-colors duration-200 cursor-pointer"
              >
                <span>{item.actionLabel}</span>
                <ArrowRight
                  className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-200"
                  aria-hidden="true"
                />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
