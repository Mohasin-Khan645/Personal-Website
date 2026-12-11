export const projects = [
  {
    slug: "intelligent-cloud-deployment",
    n: "01",
    title: "Intelligent Cloud Application Deployment & CI/CD Platform",
    lede: "A deployment platform connecting GitHub, automated CI/CD, Docker, AWS ECR, ECS, health checks, monitoring, and rollback into one deployment workflow.",
    summary:
      "The application records projects, users, and a deployment as it moves through stages. The workflow builds an image, pushes it to ECR, and updates an ECS service. Terraform describes the network and the cluster around that service.",
    stack: [
      "React",
      "Node.js",
      "Express",
      "PostgreSQL",
      "Docker",
      "GitHub Actions",
      "AWS ECR",
      "AWS ECS",
      "ALB",
      "CloudWatch",
      "Terraform",
    ],
    repo: "https://github.com/Mohasin-Khan645/intelligent-cloud-deployment-platform",
    figure: "pipeline",
    note: "broke-my-pipeline",
    sections: [
      {
        label: "The Problem",
        paragraphs: [
          "I could run a service on my machine. That was not the same as being able to say, from a git push, which image was live and what would happen if the new one failed.",
          "I wanted one place to see a deployment, and a real path behind it: source, image, registry, service, load balancer, logs. Not a diagram I had copied, and not a script I only half understood.",
        ],
      },
      {
        label: "The Idea",
        paragraphs: [
          "Split the work cleanly. The control plane is a web application: sign in, register a project, launch a deployment, and read the stages back. The shipping path is separate. GitHub Actions builds the demo service, tags the image with the commit, pushes it to ECR, and updates an ECS task definition.",
          "Terraform holds the pieces I do not want to remember from a console session: the VPC, subnets, security groups, the repository, the cluster, the service, the load balancer, and the alarms.",
        ],
      },
      {
        label: "Architecture",
        paragraphs: [
          "A push to main is the start. Actions checks out the repo, installs dependencies, and runs tests before anything is allowed to become an image. The image is named with the commit SHA and stored in ECR. ECS receives a new task definition that points at that image. The service sits behind an Application Load Balancer, and CloudWatch collects task logs and alarms.",
          "The control plane itself is React and Vite in the browser, Express on the API, PostgreSQL for users, projects, deployments, and environments, and JWT on the routes that should not be public.",
        ],
        figure: "pipeline",
      },
      {
        label: "The Build",
        paragraphs: [
          "Auth, project records, deployment history, environment status, and a view of the pipeline stages. Docker Compose brings Postgres up for local work. The API can fall back to memory if the database is absent, which kept early development moving and later became a lesson of its own.",
        ],
      },
      {
        label: "The Pipeline",
        paragraphs: [
          "The workflow uses GitHub’s OIDC flow to assume an AWS role without long-lived static keys. It installs dependencies, runs tests as a hard gate before any registry login, builds from the demo app, and skips the push when an immutable commit tag already exists.",
        ],
      },
      {
        label: "The Deployment",
        paragraphs: [
          "Once the image is in ECR, the workflow renders a new ECS task definition pointing at that commit SHA and updates the ECS service behind the Application Load Balancer.",
        ],
      },
      {
        label: "Health & Rollback",
        paragraphs: [
          "I do not treat a finished workflow job as proof that a service is healthy. The running count and ALB target health are the proof. When a rollout fails its checks, immutable SHA tags and previous ECS task definition revisions make it possible to point the service back to the last stable version instead of rebuilding blindly.",
        ],
      },
      {
        label: "What Broke",
        paragraphs: [
          "Postgres was down and the API did not crash. It switched to an in-memory store, the interface still answered, and I almost trusted data that would vanish with the process. The app looked done while the data layer was pretending.",
          "On the shipping side, a workflow can print its last line while the new task is still failing to start. A short wait for stability is not a health check, and an immutable ECR tag will not let you quietly overwrite a broken image with the same commit.",
        ],
      },
    ],
    learned: [
      "A green job is not a healthy service. The target has to answer.",
      "A silent fallback can hide the exact failure you needed to see.",
      "Immutable image tags make a rollback possible. They also make a sloppy rebuild impossible.",
    ],
  },
  {
    slug: "neural-vault",
    n: "02",
    title: "Neural Vault",
    lede: "A notes application with accounts, private records, search, and a view of my own writing. The interface is the easy part. The query is the product.",
    summary:
      "React on the front, Express and MongoDB behind it. JWT keeps a session. Notes support the usual create, read, update, and delete, plus search, filters, and a small analytics view scoped to the signed-in person.",
    stack: ["React", "Node.js", "Express", "MongoDB", "JWT"],
    repo: "https://github.com/Mohasin-Khan645/Notes_app",
    figure: "vault",
    note: "docker-and-aws",
    sections: [
      {
        label: "Problem",
        paragraphs: [
          "A notes app looks finished the moment a textarea saves. It is not finished when a second person can sign up. Then every note has an owner, search can leak, and a token can expire while you are still typing.",
          "I wanted that version: an application I would actually leave notes in, with auth, filters, and a plain sense of what I had written.",
        ],
      },
      {
        label: "Approach",
        paragraphs: [
          "Keep the split boring and strict. React renders the workspace. Express owns the rules. MongoDB stores users and notes. A password is hashed. A JWT is checked before a note route does any work.",
          "The interface is a workspace rather than a single scrolling page: a list, search, filters, the open note, and a quieter analytics view of my own collection. No feed, no public timeline.",
        ],
      },
      {
        label: "Architecture",
        paragraphs: [
          "The browser talks to REST routes. Auth routes handle register and login. Note routes handle the records. Mongoose models sit between the handlers and MongoDB. The token is how the API knows which owner id to attach.",
          "Search and filters are not a second database. They are a narrower read of the same notes, still limited to that owner. Analytics reads counts and shape from those same records. If the owner is missing from any of those queries, the feature is wrong even when the screen looks right.",
        ],
        figure: "vault",
      },
      {
        label: "Build",
        paragraphs: [
          "Registration, login, create, update, delete, search, and filtering. The front end is organized by the parts of the workspace: auth, the note itself, search, dashboard, analytics. The API is the source of a note. The component is not allowed to invent one the server did not return.",
          "I kept the stack small on purpose. React, Express, MongoDB, JWT. The interest for me was the boundary between a form and a private record, not a longer list of libraries.",
        ],
      },
      {
        label: "Failure",
        paragraphs: [
          "The first search felt done because the keyword matched. Matching is not ownership. A filter that only looks at text will happily surface a note that belongs to the query and not to the person.",
          "The other rough edge was the session. A token that expires does not wait for a polite moment. The editor has to lose the request cleanly, tell you, and send you back through login without pretending the save succeeded.",
        ],
      },
      {
        label: "Solution",
        paragraphs: [
          "The owner id is part of the query, including search. The middleware rejects a missing or bad token before the handler runs. What the list renders and what MongoDB returned are the same set.",
          "Expired auth is a state, not a surprise alert from nowhere. The interface treats a 401 as a reason to stop saving and ask for a session again.",
        ],
      },
      {
        label: "Result",
        paragraphs: [
          "Neural Vault is a full-stack notes application: authenticated, private to the account, editable, searchable, filterable, with a small view of my own notes. It is the project where I practiced the boundary I care about in application work — the screen and the rule behind it have to agree.",
        ],
      },
    ],
    learned: [
      "Privacy is a condition on the query, not a layout choice.",
      "Search is another read path. It needs the same rules as the list.",
      "An expired token is part of the interface. Handle it while the person is still looking at the note.",
    ],
  },
  {
    slug: "cloud-auto-healing",
    n: "03",
    title: "Cloud Auto-Healing Platform",
    lede: "EC2 behind a load balancer, replaced when it fails and added when the work grows. Built in ap-south-1 and checked by stopping the thing I had just launched.",
    summary:
      "An application load balancer, a target group, and an Auto Scaling group. Health checks decide who serves traffic. CloudWatch target tracking changes capacity. The page on each instance prints its own id, so a replacement is visible.",
    stack: ["AWS", "EC2", "ALB", "Auto Scaling", "CloudWatch", "Linux"],
    repo: "https://github.com/Mohasin-Khan645/cloud-auto-healing-platform",
    figure: "heal",
    note: "infrastructure-recovered",
    sections: [
      {
        label: "Problem",
        paragraphs: [
          "A single instance is a demo until it stops. I wanted the next step: traffic should land on a healthy machine, a bad machine should leave the group, and a new one should appear without me launching it by hand.",
          "I also wanted scaling to be a policy. If the only way to add capacity is to repeat the launch, I do not yet have a platform. I have a habit.",
        ],
      },
      {
        label: "Approach",
        paragraphs: [
          "Put an internet-facing application load balancer in front of an Auto Scaling group in more than one availability zone. A launch template carries the instance type, the AMI, and user data. User data installs nginx and writes a page that includes the instance id.",
          "Health checks use HTTP on `/`. The group’s minimum, desired, and maximum are different decisions: survive a failure, hold a steady count, and allow growth. CloudWatch target tracking moves the desired count. I built this version on AWS directly, in ap-south-1, and proved it with the CLI and the target health API. Terraform is the follow-up, so the same loop is a file I can review. It is not how this one was first stood up, and I do not want to pretend otherwise.",
        ],
      },
      {
        label: "Architecture",
        paragraphs: [
          "The listener on the load balancer forwards to a target group. The group only contains instances the health check accepts. The Auto Scaling group owns launch, registration, and replacement. CloudWatch watches the metric the scaling policy cares about and also makes the unhealthy state visible.",
          "The instance security group accepts web traffic from the load balancer’s security group. The load balancer is the public door. SSH, when I needed it, stayed limited to an address I controlled.",
        ],
        figure: "heal",
      },
      {
        label: "Build",
        paragraphs: [
          "VPC subnets across availability zones, both security groups, the launch template, user data, the target group, the listener, and the Auto Scaling group with EC2 and ELB health checks. For recovery I wanted at least two instances so one can die and the site still has a target. For scaling, the maximum has to sit above the desired count or the policy has nothing to do.",
          "The user-data script updates the host, installs nginx, and prints the instance id into the page. That id is how I know a replacement happened, instead of trusting a console refresh.",
        ],
      },
      {
        label: "Failure",
        paragraphs: [
          "The instance answered when I curled it from the box. The target group still called it unhealthy. I had checked the wrong client. The load balancer does not arrive as localhost, and it does not use whatever path I happened to test by hand.",
          "A second limit was quieter. With a maximum of one, the group can look configured and still be unable to scale out. I also opened the instance wider than it needed while I was debugging, which made the page work for me and taught me nothing about the path the load balancer uses.",
        ],
      },
      {
        label: "Solution",
        paragraphs: [
          "The health check is HTTP on `/`, on the port nginx actually listens to. The instance allows that port from the load balancer security group and not from the whole internet. ELB health checks mean a dead process is unhealthy even if the virtual machine is still running.",
          "Minimum two when the point is to survive a replacement. Maximum above desired when the point is to grow. I verify with target health and the load balancer’s DNS name. SSH is for reading a log, not for deciding that the system works.",
        ],
      },
      {
        label: "Result",
        paragraphs: [
          "Stopping an instance leads to a new one. The load balancer continues to serve a healthy target, and the page shows a different instance id. Scaling is a policy on the group, with CloudWatch alarms I can name. The next piece of work is to put this loop in Terraform so I am not the only copy of the checklist.",
        ],
      },
    ],
    learned: [
      "The health check is a different client. Test as that client.",
      "Recovery and scale-out are separate numbers on the same group.",
      "A setup I can only repeat from memory is not finished. It still needs to become code.",
    ],
  },
];

export const otherProjects = [
  {
    n: "04",
    title: "Furniture E-Commerce Application",
    description:
      "Full-stack storefront with product catalog, cart, and order management backed by a REST API and relational database.",
    stack: ["HTML", "CSS", "JavaScript", "Django REST", "PostgreSQL"],
    repo: "https://github.com/Mohasin-Khan645",
  },
  {
    n: "05",
    title: "DDoS Detection System",
    description:
      "Traffic analysis and anomaly detection web application built to inspect request patterns and flag abnormal spikes.",
    stack: ["Django", "MySQL"],
    repo: "https://github.com/Mohasin-Khan645",
  },
];

export function getProject(slug) {
  return projects.find((project) => project.slug === slug);
}
