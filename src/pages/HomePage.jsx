import { useEffect } from "react";
import HeroSection from "../sections/HeroSection.jsx";
import WorkSection from "../sections/WorkSection.jsx";
import OtherWorkSection from "../sections/OtherWorkSection.jsx";
import ArchitectureSection from "../sections/ArchitectureSection.jsx";
import NotesSection from "../sections/NotesSection.jsx";
import StackSection from "../sections/StackSection.jsx";
import AboutSection from "../sections/AboutSection.jsx";
import ContactSection from "../sections/ContactSection.jsx";

export default function HomePage() {
  useEffect(() => {
    document.title = "Mohasin Khan — Full-Stack Developer · Cloud · DevOps";
  }, []);

  return (
    <>
      <HeroSection />
      <AboutSection />
      <WorkSection />
      <OtherWorkSection />
      <ArchitectureSection />
      <NotesSection />
      <StackSection />
      <ContactSection />
    </>
  );
}
