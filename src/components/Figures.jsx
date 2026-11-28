export function PipelineFigure() {
  return (
    <figure className="figure-frame" aria-label="Deployment pipeline and rollback architecture">
      <div className="arch-diagram">
        <div className="arch-top">
          <div className="arch-node">GitHub</div>
          <div className="arch-arrow-v" aria-hidden="true">↓</div>
          <div className="arch-node is-wide">GitHub Actions</div>
        </div>

        <div className="arch-connector-bar" aria-hidden="true" />

        <div className="arch-row">
          <div className="arch-node">Docker</div>
          <span className="arch-arrow-h" aria-hidden="true">→</span>
          <div className="arch-node">ECR</div>
          <span className="arch-arrow-h" aria-hidden="true">→</span>
          <div className="arch-node is-accent">ECS</div>
          <span className="arch-arrow-h" aria-hidden="true">→</span>
          <div className="arch-node">ALB</div>
        </div>

        <div className="arch-bottom">
          <div className="arch-node is-sub">
            <span className="arch-node-title">CloudWatch</span>
            <span className="arch-node-sub">Logs &amp; Metrics</span>
          </div>
          <div className="arch-node is-sub is-accent">
            <span className="arch-node-title">Health Check / Rollback</span>
            <span className="arch-node-sub">Previous Stable Revision</span>
          </div>
        </div>
      </div>
    </figure>
  );
}

export function VaultFigure() {
  return (
    <figure className="figure-frame" aria-label="Neural Vault application preview">
      <div className="vault-window">
        <div className="vault-chrome" aria-hidden="true">
          <span className="vault-dot" />
          <span className="vault-dot" />
          <span className="vault-dot" />
        </div>
        <div className="vault-preview">
          <div className="vault-sidebar">
            <div className="vault-brand">Neural Vault</div>
            <div className="vault-nav-item is-active">Notes</div>
            <div className="vault-nav-item">Search</div>
            <div className="vault-nav-item">Analytics</div>
            <div className="vault-nav-item">Settings</div>
          </div>
          <div className="vault-main">
            <div className="vault-main-inner">
              <div className="vault-hero-title">
                Your Notes.
                <br />
                Organized &amp; Secure.
              </div>
              <div className="vault-hero-sub">Capture. Search. Manage.</div>
              <div className="vault-cta">Create Note →</div>
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}

export function HealFigure() {
  return (
    <figure className="figure-frame" aria-label="Cloud Auto-Healing Platform architecture">
      <div className="diagram-grid">
        <div className="diagram-box is-accent">
          <div className="diagram-box-label">01 · INGRESS</div>
          <div className="diagram-box-title">Application Load Balancer</div>
          <div className="diagram-box-sub">HTTP :80 → Target Group health check on /</div>
        </div>
        <div className="diagram-box">
          <div className="diagram-box-label">02 · COMPUTE</div>
          <div className="diagram-box-title">Auto Scaling Group (Multi-AZ)</div>
          <div className="diagram-box-sub">Launch template + nginx user data printing instance-id</div>
        </div>
        <div className="diagram-box">
          <div className="diagram-box-label">03 · RECOVERY</div>
          <div className="diagram-box-title">ELB Health Replacement</div>
          <div className="diagram-box-sub">Unhealthy target drained → replaced automatically</div>
        </div>
        <div className="diagram-box is-accent">
          <div className="diagram-box-label">04 · SCALING</div>
          <div className="diagram-box-title">CloudWatch Target Tracking</div>
          <div className="diagram-box-sub">Desired capacity adjusts between min and max</div>
        </div>
      </div>
    </figure>
  );
}

export function HealthFigure() {
  return (
    <figure className="figure-frame" aria-label="Load balancer health check path versus localhost">
      <div className="diagram-grid">
        <div className="diagram-box">
          <div className="diagram-box-label">FALSE SIGNAL</div>
          <div className="diagram-box-title">curl 127.0.0.1:80</div>
          <div className="diagram-box-sub">Bypasses ALB security group and target check</div>
        </div>
        <div className="diagram-box is-accent">
          <div className="diagram-box-label">REAL CLIENT</div>
          <div className="diagram-box-title">ALB → SG Rule → nginx /</div>
          <div className="diagram-box-sub">Target health decides whether traffic arrives</div>
        </div>
      </div>
    </figure>
  );
}

export function PlacesFigure() {
  return (
    <figure className="figure-frame" aria-label="Local Docker Compose versus AWS ECS task definition">
      <div className="diagram-grid">
        <div className="diagram-box">
          <div className="diagram-box-label">LAPTOP · COMPOSE</div>
          <div className="diagram-box-title">Implicit Environment</div>
          <div className="diagram-box-sub">.env beside code · localhost:5432 · stdout terminal</div>
        </div>
        <div className="diagram-box is-accent">
          <div className="diagram-box-label">CLOUD · ECS TASK</div>
          <div className="diagram-box-title">Explicit Contract</div>
          <div className="diagram-box-sub">ECR image URI · task env · IAM role · CloudWatch logs</div>
        </div>
      </div>
    </figure>
  );
}

export function FilesFigure() {
  return (
    <figure className="figure-frame" aria-label="Terraform files as reviewable infrastructure">
      <div className="diagram-grid">
        <div className="diagram-box">
          <div className="diagram-box-label">CONSOLE CLICKING</div>
          <div className="diagram-box-title">Undocumented State</div>
          <div className="diagram-box-sub">Lives in memory · drifts silently · cannot diff</div>
        </div>
        <div className="diagram-box is-accent">
          <div className="diagram-box-label">TERRAFORM HCL</div>
          <div className="diagram-box-title">Reviewable Architecture</div>
          <div className="diagram-box-sub">vpc.tf · ecr.tf · ecs.tf · alb.tf · plan before apply</div>
        </div>
      </div>
    </figure>
  );
}

const FIGURE_MAP = {
  pipeline: PipelineFigure,
  vault: VaultFigure,
  heal: HealFigure,
  health: HealthFigure,
  places: PlacesFigure,
  files: FilesFigure,
};

export default function Figure({ name }) {
  const Component = FIGURE_MAP[name];
  if (!Component) return null;
  return <Component />;
}
