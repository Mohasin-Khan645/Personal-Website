export const site = {
  name: "Mohammad Mohasin Khan",
  short: "Mohasin",
  role: "Aspiring Cloud & DevOps Engineer | Full-Stack Developer",
  url: "https://mohasin-khan645.github.io/My_portfolio/",
  github: "https://github.com/Mohasin-Khan645",
  linkedin: "https://linkedin.com/in/mohasin-khan-086a66301",
  email: "mohasinkhan9825@gmail.com",
  location: "Lumbini, Nepal",
  description:
    "Mohammad Mohasin Khan is a computer science student building full-stack applications, cloud infrastructure, and the automation that deploys them.",
};

export const stack = [
  {
    label: "Cloud",
    items: [
      "AWS",
      "EC2",
      "S3",
      "IAM",
      "VPC",
      "CloudFront",
      "Route 53",
      "CloudWatch",
      "ECS",
      "ECR",
      "SSM",
      "CloudFormation",
      "ACM",
    ],
  },
  {
    label: "Infrastructure",
    items: ["Terraform", "Docker", "Linux", "Git", "GitHub"],
  },
  {
    label: "CI/CD",
    items: [
      "GitHub Actions",
      "CI/CD pipelines",
      "Automated testing",
      "Deployment automation",
    ],
  },
  {
    label: "Backend",
    items: ["Node.js", "Express", "Django", "REST APIs", "JWT"],
  },
  {
    label: "Frontend",
    items: ["React", "JavaScript", "TypeScript", "HTML", "CSS"],
  },
  {
    label: "Database",
    items: ["MongoDB", "MySQL", "PostgreSQL"],
  },
  {
    label: "Languages",
    items: ["Java", "Python", "C", "JavaScript", "TypeScript"],
  },
];

export const focus = [
  {
    n: "01",
    title: "Full-stack development",
    text: "Interfaces, APIs, and the data they have to share. React on one side, Node on the other, with auth that actually gates the query.",
  },
  {
    n: "02",
    title: "Cloud infrastructure",
    text: "VPCs, compute, load balancers, and the path a request takes after it leaves the laptop. AWS is where I practice that path.",
  },
  {
    n: "03",
    title: "DevOps & CI/CD",
    text: "GitHub Actions, Docker, and a workflow that stops when tests fail. A push should become a known image, not a manual ritual.",
  },
  {
    n: "04",
    title: "Automation",
    text: "Health checks, replacement, and scaling. The interesting part is a system that can notice it is wrong and do something about it.",
  },
];

export const process = [
  {
    n: "01",
    title: "Understand",
    text: "Name the problem before choosing a service. A tool is not an architecture.",
  },
  {
    n: "02",
    title: "Build",
    text: "Get the smallest version running. A page, a route, a container, a target.",
  },
  {
    n: "03",
    title: "Break",
    text: "Find the assumption that only works on localhost. That is usually the real task.",
  },
  {
    n: "04",
    title: "Fix",
    text: "Stay with the cause. A restart that hides the error is not a fix.",
  },
  {
    n: "05",
    title: "Ship",
    text: "Put it where a health check, a pipeline, or another person can reach it.",
  },
  {
    n: "06",
    title: "Observe",
    text: "Watch what happens after the deploy. The log and the target group get a vote.",
  },
];

export function routerBasename() {
  const base = import.meta.env.BASE_URL;
  if (!base || base === "/") return undefined;
  return base.replace(/\/$/, "");
}
