"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import emailjs from "@emailjs/browser";
import { useFormik } from "formik";
import * as Yup from "yup";
import { BlogItem, ProjectItem, TabType, ThemeColor } from "./types";
import { BLOGS, PERSONAL_INFO, PROJECTS, SKILLS, TIMELINE } from "./data";
import { TAB_ORDER, THEME_HEX } from "./constants";

const updateFaviconDot = (hex: string) => {
  if (typeof document === "undefined") return;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="#111111"/><text x="27" y="44" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif" font-size="38" font-weight="900" fill="#ffffff">S</text><circle cx="47" cy="40" r="6" fill="${hex}"/></svg>`;
  const href = `data:image/svg+xml,${encodeURIComponent(svg)}`;

  let link =
    document.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"]') ??
    document.querySelector<HTMLLinkElement>('link[rel="icon"]');

  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }

  link.type = "image/svg+xml";
  link.sizes = "any";
  link.href = href;
};

const isScrollableTarget = (target: EventTarget | null, deltaY: number): boolean => {
  let node = target instanceof HTMLElement ? target : null;
  while (node && node !== document.body && node !== document.documentElement) {
    const { overflowY } = window.getComputedStyle(node);
    const canScroll =
      (overflowY === "auto" || overflowY === "scroll") &&
      node.scrollHeight > node.clientHeight + 1;
    if (canScroll) {
      if (deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) {
        return true;
      }
      if (deltaY < 0 && node.scrollTop > 1) {
        return true;
      }
    }
    node = node.parentElement;
  }
  return false;
};

const contactValidationSchema = Yup.object().shape({
  name: Yup.string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .required("Please enter your name"),
  email: Yup.string()
    .trim()
    .email("Please enter a valid email address")
    .required("Please enter your email"),
  subject: Yup.string().trim(),
  message: Yup.string()
    .trim()
    .min(10, "Message must be at least 10 characters")
    .required("Please enter your message"),
});

export const useHome = () => {
  const [activeTab, setActiveTab] = useState<TabType>("home");
  const [direction, setDirection] = useState<1 | -1>(1);
  const [theme, setTheme] = useState<ThemeColor>("yellow");
  const [isThemeSwitcherOpen, setIsThemeSwitcherOpen] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [selectedBlog, setSelectedBlog] = useState<BlogItem | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);

  const [formStatus, setFormStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string>("");

  // Close any open modal on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (selectedProject) { setSelectedProject(null); return; }
      if (selectedBlog)    { setSelectedBlog(null);    return; }
      if (isProfileModalOpen) { setIsProfileModalOpen(false); }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [selectedProject, selectedBlog, isProfileModalOpen]);

  // Refs to coordinate pager transitions and prevent double-skips on trackpad inertia
  const activeTabRef = useRef<TabType>("home");
  const isPagingRef = useRef<boolean>(false);
  const pageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastWheelTimeRef = useRef<number>(0);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  // Sync theme with HTML root
  useEffect(() => {
    const savedTheme = localStorage.getItem("tunis_theme") as ThemeColor | null;
    if (savedTheme && THEME_HEX[savedTheme]) {
      setTheme(savedTheme);
      document.documentElement.setAttribute("data-theme", savedTheme);
    }
  }, []);

  // Sync favicon dot color with active theme
  useEffect(() => {
    updateFaviconDot(THEME_HEX[theme]);
  }, [theme]);

  const handleThemeChange = (newTheme: ThemeColor) => {
    setTheme(newTheme);
    localStorage.setItem("tunis_theme", newTheme);
    document.documentElement.setAttribute("data-theme", newTheme);
  };

  const handleTabChange = useCallback((nextTab: TabType) => {
    setIsMobileMenuOpen(false);
    const currentTab = activeTabRef.current;
    if (nextTab === currentTab) return;

    const currentIndex = TAB_ORDER.indexOf(currentTab);
    const nextIndex = TAB_ORDER.indexOf(nextTab);
    if (nextIndex === -1) return;

    isPagingRef.current = true;
    if (pageTimerRef.current) clearTimeout(pageTimerRef.current);
    pageTimerRef.current = setTimeout(() => {
      isPagingRef.current = false;
    }, 800);

    setDirection(nextIndex > currentIndex ? 1 : -1);
    setActiveTab(nextTab);
  }, []);

  // Wheel & touch pager: only the active tab is shown; scrolling past an edge snaps to the next/prev tab
  useEffect(() => {
    const EDGE_EPS = 8;
    const isOverlayOpen =
      isMobileMenuOpen || !!selectedProject || !!selectedBlog || isProfileModalOpen;

    let touchStartY = 0;
    let touchStartX = 0;
    let touchStartedAtTop = false;
    let touchStartedAtBottom = false;

    const canTrigger = (deltaY: number): TabType | null => {
      const scrollHeight = document.documentElement.scrollHeight;
      const vh = window.innerHeight;
      const atTop = window.scrollY <= EDGE_EPS;
      const atBottom = vh + window.scrollY >= scrollHeight - EDGE_EPS;
      const isShortSection = scrollHeight <= vh + EDGE_EPS;

      const currentIndex = TAB_ORDER.indexOf(activeTabRef.current);
      if (deltaY > 0 && (isShortSection || atBottom) && currentIndex < TAB_ORDER.length - 1) {
        return TAB_ORDER[currentIndex + 1];
      }
      if (deltaY < 0 && (isShortSection || atTop) && currentIndex > 0) {
        return TAB_ORDER[currentIndex - 1];
      }
      return null;
    };

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || isOverlayOpen) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (Math.abs(e.deltaY) < 18) return;
      if (isScrollableTarget(e.target, e.deltaY)) return;

      const now = Date.now();
      const gapSinceLastWheel = now - lastWheelTimeRef.current;
      lastWheelTimeRef.current = now;

      if (isPagingRef.current) {
        e.preventDefault();
        return;
      }

      const nextTab = canTrigger(e.deltaY);
      if (!nextTab) return;

      const isShortSection =
        document.documentElement.scrollHeight <= window.innerHeight + EDGE_EPS;
      // On tall scrollable tabs, require a brief pause between scrolling to the edge and paging
      if (!isShortSection && gapSinceLastWheel < 140) {
        return;
      }

      e.preventDefault();
      handleTabChange(nextTab);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (isOverlayOpen || e.touches.length !== 1) return;
      const vh = window.innerHeight;
      const scrollHeight = document.documentElement.scrollHeight;
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
      touchStartedAtTop = window.scrollY <= EDGE_EPS;
      touchStartedAtBottom = vh + window.scrollY >= scrollHeight - EDGE_EPS;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (isOverlayOpen || isPagingRef.current || e.changedTouches.length !== 1) return;
      const dy = e.changedTouches[0].clientY - touchStartY;
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dy) < 65 || Math.abs(dy) < Math.abs(dx) * 1.3) return;
      if (isScrollableTarget(e.target, -dy)) return;

      const currentIndex = TAB_ORDER.indexOf(activeTabRef.current);
      if (dy < 0 && touchStartedAtBottom && currentIndex < TAB_ORDER.length - 1) {
        handleTabChange(TAB_ORDER[currentIndex + 1]);
      } else if (dy > 0 && touchStartedAtTop && currentIndex > 0) {
        handleTabChange(TAB_ORDER[currentIndex - 1]);
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [isMobileMenuOpen, selectedProject, selectedBlog, isProfileModalOpen, handleTabChange]);

  useEffect(() => {
    return () => {
      if (pageTimerRef.current) clearTimeout(pageTimerRef.current);
    };
  }, []);

  // Formik form handling
  const formik = useFormik({
    initialValues: {
      name: "",
      email: "",
      subject: "",
      message: "",
    },
    validationSchema: contactValidationSchema,
    onSubmit: async (values, { resetForm }) => {
      setFormStatus("submitting");
      setErrorMessage("");

      const serviceId = process.env.NEXT_PUBLIC_EMAIL_SERVICE_ID;
      const templateId = process.env.NEXT_PUBLIC_EMAIL_TEMPLATE_ID;
      const publicKey = process.env.NEXT_PUBLIC_EMAIL_PUBLIC_KEY;

      if (serviceId && templateId && publicKey) {
        try {
          await emailjs.send(
            serviceId,
            templateId,
            {
              name: values.name,
              email: values.email,
              subject: values.subject || "New message from Portfolio",
              message: values.message,
            },
            publicKey
          );
          setFormStatus("success");
          resetForm();
          setTimeout(() => setFormStatus("idle"), 5000);
        } catch (err: unknown) {
          console.error("EmailJS sending error:", err);
          setFormStatus("error");
          setErrorMessage("Failed to send message via EmailJS. Please email me directly at suryansh06shahi@gmail.com.");
        }
      } else {
        // Local simulation / fallback when env keys are not provided
        setTimeout(() => {
          setFormStatus("success");
          resetForm();
          setTimeout(() => setFormStatus("idle"), 5000);
        }, 800);
      }
    },
  });

  const filteredProjects =
    categoryFilter === "all"
      ? PROJECTS
      : PROJECTS.filter((p) => p.category === categoryFilter);

  return {
    activeTab,
    direction,
    handleTabChange,
    theme,
    handleThemeChange,
    isThemeSwitcherOpen,
    setIsThemeSwitcherOpen,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    categoryFilter,
    setCategoryFilter,
    filteredProjects,
    selectedProject,
    setSelectedProject,
    selectedBlog,
    setSelectedBlog,
    isProfileModalOpen,
    setIsProfileModalOpen,
    personalInfo: PERSONAL_INFO,
    skills: SKILLS,
    timeline: TIMELINE,
    blogs: BLOGS,
    formik,
    formStatus,
    errorMessage,
  };
};
