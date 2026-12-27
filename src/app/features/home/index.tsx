"use client";

import React from "react";
import { AnimatePresence, motion, Variants } from "framer-motion";
import { useHome } from "./useHook";
import Navbar from "@/components/navbar";
import ThemeSwitcher from "@/components/themeSwitcher";
import WhatsAppButton from "@/components/whatsappButton";
import ProjectModal from "@/components/modal/ProjectModal";
import BlogModal from "@/components/modal/BlogModal";
import ProfileModal from "@/components/modal/ProfileModal";
import HeroSection from "./sections/HeroSection";
import AboutSection from "./sections/AboutSection";
import PortfolioSection from "./sections/PortfolioSection";
import ContactSection from "./sections/ContactSection";
import BlogSection from "./sections/BlogSection";

const pageVariants: Variants = {
  enter: (direction: 1 | -1) => ({
    opacity: 0,
    y: direction > 0 ? 56 : -56,
  }),
  center: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.42,
      ease: [0.22, 1, 0.36, 1],
    },
  },
  exit: (direction: 1 | -1) => ({
    opacity: 0,
    y: direction > 0 ? -56 : 56,
    transition: {
      duration: 0.28,
      ease: [0.4, 0, 1, 1],
    },
  }),
};

const HomeFeature: React.FC = () => {
  const {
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
    blogs,
    formik,
    formStatus,
    errorMessage,
  } = useHome();

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#111111] text-white selection:bg-[var(--primary)] selection:text-white">
      {/* Floating Theme Customizer */}
      <ThemeSwitcher
        currentTheme={theme}
        onThemeChange={handleThemeChange}
        isOpen={isThemeSwitcherOpen}
        setIsOpen={setIsThemeSwitcherOpen}
      />

      {/* Floating Navigation Pill */}
      <Navbar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        isMobileMenuOpen={isMobileMenuOpen}
        setIsMobileMenuOpen={setIsMobileMenuOpen}
      />

      {/* Floating WhatsApp CTA Button */}
      <WhatsAppButton />

      {/* Main Content — Single Active View with Directional Snap Pager Transitions */}
      <div className="w-full min-h-screen">
        <AnimatePresence
          mode="wait"
          custom={direction}
          initial={false}
          onExitComplete={() => window.scrollTo({ top: 0, behavior: "instant" })}
        >
          <motion.div
            key={activeTab}
            custom={direction}
            variants={pageVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="w-full min-h-screen"
          >
            {activeTab === "home" && (
              <HeroSection
                onNavigate={handleTabChange}
                onOpenProfileModal={() => setIsProfileModalOpen(true)}
              />
            )}

            {activeTab === "about" && <AboutSection />}

            {activeTab === "portfolio" && (
              <PortfolioSection
                projects={filteredProjects}
                categoryFilter={categoryFilter}
                onFilterChange={setCategoryFilter}
                onSelectProject={setSelectedProject}
              />
            )}

            {activeTab === "contact" && (
              <ContactSection
                formik={formik}
                formStatus={formStatus}
                errorMessage={errorMessage}
              />
            )}

            {activeTab === "blog" && (
              <BlogSection blogs={blogs} onSelectBlog={setSelectedBlog} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Quick Profile Bottom Sheet Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />

      {/* Project Lightbox Modal */}
      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      {/* Blog Lightbox Modal */}
      <BlogModal blog={selectedBlog} onClose={() => setSelectedBlog(null)} />
    </main>
  );
};

export default HomeFeature;
