import { useEffect } from "react";
import { Link } from "react-router-dom";
import { site } from "../data/site.js";
import { applyPageMetadata } from "../lib/pageMetadata.js";

const RESUME_SKILLS = [
  { label: "Programming", items: "Python, JavaScript, TypeScript, Java, C" },
  {
    label: "Backend",
    items: "Django, Node.js, Express.js, REST APIs, JWT Authentication, RBAC",
  },
  { label: "Frontend", items: "React.js, HTML, CSS, Tailwind CSS" },
  { label: "Databases", items: "PostgreSQL, MongoDB, MySQL" },
  {
    label: "AI & Tools",
    items:
      "AI-assisted development (GitHub Copilot, Cursor, Antigravity, ChatGPT, Claude), LLM prompting, RAG, OCR, Machine Learning (XGBoost, Random Forest, SVM)",
  },
  { label: "Big Data & Streaming", items: "Apache Kafka, Apache Spark" },
  {
    label: "Cloud & DevOps",
    items:
      "AWS (EC2, S3, IAM, VPC, CloudFront, Route 53, CloudWatch, ECS, ECR), Terraform, Docker, CI/CD, Linux, Git, GitHub",
  },
];

const RESUME_PROJECTS = [
  {
    title: "DrugSafe — Medication Safety & Drug Interaction Platform",
    stack: "React.js | Node.js | Express.js | Tailwind CSS | AI/RAG",
    bullets: [
      "Built a medication safety platform with role-based access control across 4 clinical roles — Patient, Doctor, Pharmacist, and Admin.",
      "Implemented a multi-drug interaction engine classifying findings into 5 severity tiers, grounded in evidence from 4 authoritative sources (RxNorm, DailyMed, openFDA, PubMed).",
      "Developed prescription OCR with 3-tier confidence scoring, medication reconciliation, audit logging, and AI/RAG-based explanation generation for clinical decisions.",
    ],
  },
  {
    title: "Distributed DDoS Attacks Detection & Prevention System (IDS/IPS)",
    stack: "Python | Django | Apache Kafka | Apache Spark | PostgreSQL | XGBoost",
    bullets: [
      "Built a distributed IDS/IPS using Apache Kafka for streaming ingestion and Apache Spark for micro-batch processing of network traffic.",
      "Trained and compared 3 machine learning models for attack classification — XGBoost (95.2% accuracy), Random Forest (93.2%), and SVM (91.2%).",
      "Developed a Django and PostgreSQL dashboard with a 3-phase risk engine and dynamic iptables drop rules for automated threat mitigation.",
    ],
  },
  {
    title: "Neural Vault — Full-Stack Notes Application",
    stack: "JavaScript | Node.js | CSS | MongoDB | JWT",
    bullets: [
      "Built and deployed a full-stack notes application (live on Vercel) with JWT-based authentication and complete CRUD functionality.",
      "Developed REST APIs supporting search, filtering, and analytics features.",
      "Designed a responsive interface optimized for both desktop and mobile users.",
    ],
  },
  {
    title: "Intelligent Cloud Application Deployment and CI/CD Platform",
    stack: "React | Node.js | PostgreSQL | Docker | AWS (Terraform/ECS – in progress)",
    bullets: [
      "Built a full-stack DevOps deployment platform (React, Node.js, PostgreSQL) simulating an 8-stage CI/CD pipeline covering checkout, testing, build, Docker build, push, deploy, and health checks.",
      "Designed a modular backend with pluggable interfaces for AWS ECS/ECR deployment and CloudWatch monitoring; Terraform-based infrastructure automation currently in progress.",
      "Developed a DevOps dashboard to track projects, deployments, environments, and logs from a centralized interface.",
    ],
  },
  {
    title: "Self-Healing Cloud Infrastructure with Automated Recovery and Auto Scaling",
    stack: "AWS | EC2 | CloudWatch | Auto Scaling | Load Balancer | IAM | VPC",
    bullets: [
      "Architected a highly available AWS environment integrating 8 services — VPC, EC2, Launch Templates, Application Load Balancer, Target Groups, Auto Scaling, CloudWatch, and Security Groups.",
      "Implemented automated EC2 instance replacement and health-check-based recovery, validated through controlled instance-failure testing.",
      "Documented deployment, testing, and troubleshooting procedures across three guides.",
    ],
  },
];

const CERTIFICATIONS = [
  "AWS Cloud Practitioner Essentials – AWS Training & Certification, 2026",
  "Mastering Voice AI – ATLAS SkillTech University, 2026",
  "Full Stack Web Development Program – DevTown, 2024",
  "Core Concepts of Java – DevTown, 2024",
];

export default function ResumePage() {
  useEffect(() => {
    return applyPageMetadata({
      title: "Resume — Mohammad Mohasin Khan",
      description:
        "Professional summary, skills, projects, education, and certifications for Mohammad Mohasin Khan.",
      url: `${site.url.replace(/\/+$/, "")}/resume`,
    });
  }, []);

  return (
    <article className="detail-page">
      <div className="container">
        <div className="resume-top-actions no-print">
          <Link to="/" className="back-link" style={{ marginBottom: 0 }}>
            ← Back to Portfolio
          </Link>
          <button type="button" className="btn-secondary" onClick={() => window.print()}>
            Print / Save as PDF →
          </button>
        </div>

        <header className="detail-header" style={{ marginTop: "2rem" }}>
          <div className="detail-meta">
            <span className="detail-meta-accent">RESUME</span>
            <span>+91 73556 09842</span>
          </div>
          <h1 className="detail-title">{site.name}</h1>
          <p className="detail-lede">Software Engineer | Full-Stack &amp; AI Developer</p>
          <div className="detail-links">
            <a href="tel:+917355609842" className="text-link">
              +91 73556 09842
            </a>
            <a href={`mailto:${site.email}`} className="text-link">
              {site.email}
            </a>
            <a href={site.github} target="_blank" rel="noreferrer" className="text-link">
              GitHub ↗
            </a>
            <a href={site.linkedin} target="_blank" rel="noreferrer" className="text-link">
              LinkedIn ↗
            </a>
          </div>
        </header>

        <div className="article-body">
          <section className="article-section">
            <h2 className="article-section-label">Professional Summary</h2>
            <p>
              Computer Science Engineering student and full-stack developer who builds with
              Python/Django, Node.js, and React, including AI/RAG-powered features and a
              healthcare medication-safety platform. Uses AI coding tools daily to build and
              iterate faster. Strong fundamentals in data modeling, REST API design, and debugging,
              with cloud and DevOps experience in AWS, Docker, and CI/CD. Seeking a software
              engineering role building reliable, user-facing products.
            </p>
          </section>

          <section className="article-section">
            <h2 className="article-section-label">Technical Skills</h2>
            <div className="stack-list">
              {RESUME_SKILLS.map((group) => (
                <div key={group.label} className="stack-row">
                  <div className="stack-label">{group.label}</div>
                  <div className="resume-skill-text">{group.items}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="article-section">
            <h2 className="article-section-label">Projects</h2>
            <ul className="resume-project-list">
              {RESUME_PROJECTS.map((project) => (
                <li key={project.title} className="resume-project-item">
                  <div className="resume-project-head">
                    <strong>{project.title}</strong>
                    <span className="mono muted" style={{ fontSize: "0.75rem" }}>
                      {project.stack}
                    </span>
                  </div>
                  <ul className="resume-bullets">
                    {project.bullets.map((bullet, idx) => (
                      <li key={idx}>{bullet}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </section>

          <section className="article-section">
            <h2 className="article-section-label">Education</h2>
            <div className="resume-project-item" style={{ borderBottom: 0, paddingBottom: 0 }}>
              <div className="resume-edu-head">
                <strong>Bachelor of Technology – Computer Science Engineering</strong>
                <span className="mono muted" style={{ fontSize: "0.75rem" }}>
                  Expected 2027
                </span>
              </div>
              <p className="muted" style={{ fontSize: "0.95rem" }}>
                Sri Venkateswara College of Engineering Technology (Autonomous), Chittoor
              </p>
              <p className="muted" style={{ fontSize: "0.95rem" }}>
                Affiliated to Jawaharlal Nehru Technological University, Anantapur
              </p>
            </div>
          </section>

          <section className="article-section">
            <h2 className="article-section-label">Certifications</h2>
            <ul className="resume-bullets">
              {CERTIFICATIONS.map((cert) => (
                <li key={cert}>{cert}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </article>
  );
}
