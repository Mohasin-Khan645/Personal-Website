import { useEffect } from "react";
import HeroSection from "../sections/HeroSection.jsx";
import AboutFocusSection from "../sections/AboutFocusSection.jsx";
import WorkSection from "../sections/WorkSection.jsx";
import NotesSection from "../sections/NotesSection.jsx";
import ProcessSection from "../sections/ProcessSection.jsx";
import StackSection from "../sections/StackSection.jsx";
import ContactSection from "../sections/ContactSection.jsx";

export default function HomePage() {
  useEffect(() => {
    document.title = "Mohasin Khan — Full-Stack Developer | Cloud & DevOps";
  }, []);

  return (
    <>
      <HeroSection />
      <AboutFocusSection />
      <WorkSection />
      <NotesSection />
      <ProcessSection />
      <StackSection />
      <ContactSection />
    </>
  );
}
