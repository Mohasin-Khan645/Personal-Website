import Reveal from "../components/Reveal.jsx";

const SYSTEM_STAGES = [
  { n: "01", name: "GitHub", detail: "Source & PRs" },
  { n: "02", name: "CI/CD", detail: "GitHub Actions" },
  { n: "03", name: "Docker", detail: "Containerized builds" },
  { n: "04", name: "Container Registry", detail: "ECR / image storage" },
  { n: "05", name: "Deployment", detail: "ECS / infrastructure" },
  { n: "06", name: "Health Check", detail: "ALB / application health" },
  { n: "07", name: "Rollback", detail: "Previous known-good version" },
  { n: "08", name: "Monitoring", detail: "CloudWatch / system signals" },
];

export default function ArchitectureSection() {
  return (
    <section id="architecture" className="section" aria-labelledby="architecture-heading">
      <div className="container">
        <div className="doc-section-head">
          <h2 id="architecture-heading" className="panel-kicker">
            ARCHITECTURE
          </h2>
          <div>
            <h3 className="doc-heading">HOW CODE BECOMES A RUNNING SYSTEM.</h3>
            <p className="doc-section-sub">
              The complete software delivery lifecycle from source control to health verification,
              rollback, and monitoring.
            </p>
          </div>
        </div>

        <Reveal>
          <div className="arch-system-grid" role="list" aria-label="System delivery architecture">
            {SYSTEM_STAGES.map((stage) => (
              <div key={stage.n} className="arch-system-node" role="listitem">
                <span className="arch-system-num">{stage.n}</span>
                <span className="arch-system-name">{stage.name}</span>
                <span className="arch-system-detail">{stage.detail}</span>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
