const CURRENT_STACK = ["AWS", "Docker", "Terraform", "CI/CD"];

export default function CurrentlyBuildingCard() {
  return (
    <aside className="building-card" aria-label="Currently building">
      <div className="building-card-kicker">
        <span className="status-dot" aria-hidden="true" />
        <span>CURRENTLY BUILDING</span>
      </div>

      <div className="building-card-title">
        Intelligent Cloud
        <br />
        Deployment Platform
      </div>

      <div className="building-card-body">
        <ul className="building-card-list">
          {CURRENT_STACK.map((item) => (
            <li key={item} className="building-card-item">
              <span className="building-card-bullet" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <svg
          className="building-card-mark"
          viewBox="0 0 80 64"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M22 46h36a12 12 0 0 0 2-23.8A16 16 0 0 0 29 18a14 14 0 0 0-7 28Z"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path
            d="M40 38V24m0 0-5 5m5-5 5 5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="building-card-foot">
        <span className="building-card-active">
          <span className="status-dot" aria-hidden="true" />
          ACTIVE
        </span>
      </div>
    </aside>
  );
}
