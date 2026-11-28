export const notes = [
  {
    number: "001",
    slug: "the-deployment-worked",
    title: ["The deployment worked.", "The server didn't."],
    topic: "DevOps / Cloud",
    minutes: 7,
    intro:
      "The instance had a page. The load balancer did not agree. Moving a small Linux box onto AWS taught me that “it runs” depends on who is asking.",
    sections: [
      {
        label: "Problem",
        paragraphs: [
          "I had a page on an EC2 instance and a wish to stop visiting the instance directly. The point of the auto-healing work was a load balancer and a group of machines, in ap-south-1, with a health check in the middle.",
          "On the laptop, and then on the box, the page was fine. I treated that as the deployment. It was only the first half.",
        ],
      },
      {
        label: "Attempt",
        paragraphs: [
          "User data installed nginx, enabled it, and wrote a short HTML page that included the instance id. I put the instance in a target group, pointed an application load balancer at that group, and opened the security group enough that I could load the page from my own browser.",
          "I curled the instance from the shell, saw a response, and went to the target health API expecting the same answer.",
        ],
      },
      {
        label: "Failure",
        paragraphs: [
          "The target was not healthy. The page I could see and the member the load balancer was willing to use were not the same thing. Refreshing the instance did nothing useful. From my side, the deployment had worked. From the only side that mattered, the server was not in service.",
        ],
      },
      {
        label: "Investigation",
        paragraphs: [
          "I stopped looking at the HTML and started looking at the check. Protocol, port, path, and the security group the check actually comes from. The load balancer does not arrive as a user on SSH, and it does not care that curl on 127.0.0.1 succeeded.",
          "A wide-open instance security group can hide this, because then everyone can reach port 80, including me, and I learn nothing about the path I meant to build. The honest rule is narrower: the instance accepts web traffic from the load balancer’s security group.",
        ],
        figure: "health",
        code: {
          caption: "The rule that matched the client I had forgotten",
          text: `ingress {
  description     = "HTTP from the load balancer only"
  from_port       = 80
  to_port         = 80
  protocol        = "tcp"
  security_groups = [aws_security_group.alb.id]
}`,
        },
      },
      {
        label: "Fix",
        paragraphs: [
          "Health check path `/`, HTTP, on the port nginx was actually listening to. Instance ingress from the load balancer security group. ELB health checks on the group, so a dead process counts as unhealthy even when the virtual machine is still up.",
          "I checked the result with target health and with the load balancer’s DNS name. Not with the public IP of a single box.",
        ],
      },
      {
        label: "Result",
        paragraphs: [
          "The target went healthy. Traffic came through the load balancer. When I later stopped an instance, the page that came back belonged to a different id. That was the first time the deployment and the server were the same fact.",
        ],
      },
    ],
    learned: [
      "Local success is a clue. The health check is the client you have to satisfy.",
      "A security group is part of the application path, not a lock you tighten at the end.",
      "If you can only prove the system by SSHing in, you have not finished deploying it.",
    ],
  },
  {
    number: "002",
    slug: "broke-my-pipeline",
    title: ["I broke my pipeline", "so I could understand it."],
    topic: "CI/CD",
    minutes: 6,
    intro:
      "The deploy workflow was long enough to feel finished and too long for me to actually see. I needed a failure in the right place before the rest of the file meant anything.",
    sections: [
      {
        label: "Problem",
        paragraphs: [
          "The deployment platform’s workflow is a sequence: checkout, install, test, assume a role, push an image to ECR, render a task definition, update ECS. Read top to bottom, it sounds orderly. Read as something I had to trust, it was a single block of hope.",
          "I could not point at the step that was allowed to stop the line. If everything is “and then,” nothing is a gate.",
        ],
      },
      {
        label: "Attempt",
        paragraphs: [
          "I walked the file and narrated it to myself. Checkout. Node. npm ci. Tests. AWS. Docker. Push. Deploy. The narration was smooth, which is how I knew I was not looking closely.",
          "So I stopped treating a green local run as the pipeline. The pipeline is the runner, with a clean checkout, no leftover Postgres on localhost, and no memory of what I exported in my own shell.",
        ],
      },
      {
        label: "Failure",
        paragraphs: [
          "The useful break was a red test step. Before that, I could imagine the image build as the start of the story. It is not. If tests fail, there should be no login to the registry and no new task definition. A pipeline that pushes anyway is just a script with extra YAML.",
          "I had also left myself a trap in the application: if Postgres is down, the API can fall back to memory and keep answering. That feels kind on a laptop. In a pipeline it is a way to go green without the dependency you claim to have.",
        ],
      },
      {
        label: "Investigation",
        paragraphs: [
          "I added dull, loud steps. Print the commit. Print the branch. Show the health route that was actually checked out. I wanted the runner’s tree, not my memory of it.",
          "The order got simpler once I believed a failure would stick. Install happens before test. Test happens before credentials matter. Credentials happen before a push. A push of an immutable tag happens once per commit. ECS is last, and even then the service can still be wrong.",
        ],
        figure: "pipeline",
      },
      {
        label: "Fix",
        paragraphs: [
          "Tests stay in front of the registry. The memory fallback is not a pass. The image tag is the commit SHA, so the artifact and the git history are the same name. If that tag is already in ECR, the workflow does not pretend to push a different image over it.",
          "I stopped reading the final “deployment completed” line as the result. The result is the service: desired count, running count, and whether the new deployment actually became primary.",
        ],
      },
      {
        label: "Result",
        paragraphs: [
          "The file is still long. It is no longer mysterious. I can say which step is allowed to fail the build, which step produces the only artifact, and which step is merely a request that ECS try a new task. Breaking it once, on purpose, is what made that sentence possible.",
        ],
      },
    ],
    learned: [
      "A pipeline you have not seen fail is a story, not a control.",
      "Put the gate before the expensive, public step. Tests before the registry.",
      "Do not let a fallback turn a missing dependency into a success.",
    ],
  },
  {
    number: "003",
    slug: "docker-and-aws",
    title: ["Docker made it work.", "AWS made me explain why."],
    topic: "Docker / AWS",
    minutes: 7,
    intro:
      "Compose gave me a running container and a nice hostname called localhost. ECS asked for the image, the port, the logs, and the environment, and it did not know the name of my laptop.",
    sections: [
      {
        label: "Problem",
        paragraphs: [
          "Docker Compose made the deployment platform’s database feel solved. One command, a volume, a port, an application that could connect. I started to talk about the app as if “containerized” meant “ready.”",
          "Ready for what machine? That was the question I had skipped.",
        ],
      },
      {
        label: "Attempt",
        paragraphs: [
          "I took the demo service, wrote a Dockerfile, and built it the way I built everything else: from a directory I was already standing in, with env vars I had already exported. It ran. I tagged it and imagined ECS would be a change of host.",
        ],
      },
      {
        label: "Failure",
        paragraphs: [
          "ECS does not share my shell. The task does not have localhost:5432 unless I give it a database I actually run. The port inside the container is not automatically the port on the target group. A container that logs to my terminal logs nowhere until the task definition says where logs go.",
          "The image also has to live in a registry the cluster can pull from. “It built on my machine” is not an address.",
        ],
      },
      {
        label: "Investigation",
        paragraphs: [
          "I wrote the two environments next to each other. On the laptop: a compose network, a published port, a .env file beside the code. In the task: an image URI in ECR, environment entries in the task definition, a container port, a log driver, a role that is allowed to pull.",
          "Nothing in that second list is optional just because the Dockerfile was short. The Dockerfile is the filesystem. The task definition is the explanation.",
        ],
        figure: "places",
      },
      {
        label: "Fix",
        paragraphs: [
          "The workflow builds in CI, tags the image with the commit, and pushes it to ECR. The task definition names that image and the container the service expects. I stopped mounting my local habits into the cloud and started listing what the task needs in the definition itself.",
          "When something fails there, the useful log is the task log, not another Compose restart on the laptop. Those are different bugs.",
        ],
      },
      {
        label: "Result",
        paragraphs: [
          "Docker is still how the demo service is packed. AWS is where I have to account for it: registry, task, port, logs, identity. The container did not become simpler in the cloud. It became explicit. That explicitness is the part I actually wanted to learn.",
        ],
      },
    ],
    learned: [
      "A Dockerfile is not a deployment. The task definition is the missing half.",
      "localhost is an environment variable you forgot you were using.",
      "If the cluster cannot pull the image, you do not have an image yet. You have a build.",
    ],
  },
  {
    number: "004",
    slug: "infrastructure-recovered",
    title: ["The first time I made", "infrastructure recover itself."],
    topic: "AWS / Automation",
    minutes: 6,
    intro:
      "I stopped an instance on purpose. A new one came back with a different id, and the load balancer kept serving. It was a small loop, and it changed what I thought infrastructure was for.",
    sections: [
      {
        label: "Problem",
        paragraphs: [
          "Until this project, recovery meant me. Notice the page is down, SSH in, restart nginx, or launch another instance and remember every step that made the first one work.",
          "I wanted a group that could lose a member. The Cloud Auto-Healing platform was that experiment: load balancer, launch template, Auto Scaling, CloudWatch.",
        ],
      },
      {
        label: "Attempt",
        paragraphs: [
          "User data made each new machine install nginx and print its instance id. The target group checked HTTP on `/`. I set the group to keep a desired count and turned on health checks that could see the process, not only the virtual machine.",
          "Then I did the only test that counted. I stopped an instance.",
        ],
      },
      {
        label: "Failure",
        paragraphs: [
          "The first configurations did not recover in the way I had described in my notes. A maximum of one instance cannot grow, and a health check that only asks “is the VM up?” will keep a machine whose web server has already died.",
          "I also confused replacement with scaling. They share a group and they are not the same request. One wants a new member when a member is gone. The other wants more members when the work grows.",
        ],
      },
      {
        label: "Investigation",
        paragraphs: [
          "I read scaling activities and target health instead of refreshing the EC2 list and guessing. The activities say whether a launch was even attempted. Target health says whether the load balancer agreed to use it.",
          "CloudWatch target-tracking alarms showed me the other loop: high and low, tied to the group. If the maximum equals the desired count, those alarms have nowhere to go.",
        ],
        figure: "heal",
      },
      {
        label: "Fix",
        paragraphs: [
          "ELB health checks, a minimum that can survive one loss, and a maximum above the desired count when I want scale-out. User data has to finish a server that answers `/` before the check gives up on the new instance.",
          "I verify at the load balancer DNS name. A new instance id on the page is the visible proof that the group, not me, launched the replacement.",
        ],
      },
      {
        label: "Result",
        paragraphs: [
          "The loop holds: unhealthy or stopped instance, replacement from the launch template, registration, healthy target, traffic. Scaling sits beside it as a policy, not as a second manual launch.",
          "It is still a small system, nginx and a page. The lesson was not the page. It was watching infrastructure do the step I used to do myself.",
        ],
      },
    ],
    learned: [
      "Recovery is a loop you can interrupt on purpose. If you never stop an instance, you have not tested it.",
      "“The machine is running” and “the process is serving” are different health checks.",
      "Read scaling activity and target health before you change another setting.",
    ],
  },
  {
    number: "005",
    slug: "terraform-isnt-more-code",
    title: ["Terraform isn't about", "writing more code."],
    topic: "Infrastructure as Code",
    minutes: 6,
    intro:
      "I had a cloud I could click and a folder of Terraform files. They felt like two hobbies. They are the same architecture, and only one of them can be reviewed.",
    sections: [
      {
        label: "Problem",
        paragraphs: [
          "The auto-healing platform lived in the console and the CLI. I could rebuild it with a checklist: subnets, security groups, launch template, target group, listener, group, alarms. The checklist lived in a markdown file and in my head.",
          "The deployment platform already had another shape. VPC, ECR, ECS, the load balancer, alarms — written as Terraform. I was maintaining two memories of AWS.",
        ],
      },
      {
        label: "Attempt",
        paragraphs: [
          "I tried to treat Terraform as extra credit. Build it once by hand so I understand the pictures, then “also” write files. The files lagged behind. A security group I had fixed in the console was not the security group in the repository.",
          "That is not two sources of truth. That is one truth and a story about it.",
        ],
      },
      {
        label: "Failure",
        paragraphs: [
          "I could not answer a simple question: if I tore this down, what would come back? For the console project, the answer was “whatever I remember next time.” For the Terraform project, the answer was “these files,” but only if I had actually applied them and kept state somewhere I understood.",
          "Writing more .tf without owning the state is just a diary. It does not manage anything.",
        ],
      },
      {
        label: "Investigation",
        paragraphs: [
          "I read the Terraform I already had as a description, not as a trophy. vpc, subnets, routes, security groups, repository, cluster, service, task, load balancer, alarms. Each file was a sentence I had previously said out loud in the console.",
          "The point of the sentence is the diff. The next environment, the next region, the next fix to a health check port — those should show up as a change in review, not as a click I might forget to repeat.",
        ],
        figure: "files",
      },
      {
        label: "Fix",
        paragraphs: [
          "I stopped adding services to the story before they existed in the files. The deployment path I talk about is the path the Terraform and the workflow name. Where the auto-healing stack is still a console build, I say that. Codifying it is the next build, not a detail I skip in the write-up.",
          "State stays out of git. So do credentials. The repository holds the shape. The backend of the state, when I lock it in, holds the memory of what was applied.",
        ],
      },
      {
        label: "Result",
        paragraphs: [
          "Terraform did not make the architecture larger. It made it repeatable and arguable. I can hand someone a folder and say this is the network, this is who can reach port 80, this is the service. I cannot honestly say that about a console I clicked through once.",
        ],
      },
    ],
    learned: [
      "Infrastructure as code is a source of truth. A second copy in the console will drift.",
      "Files you have not applied are notes. Notes are useful, and they are not the system.",
      "The win is the reviewable change, not a longer repository.",
    ],
  },
  {
    number: "006",
    slug: "rollback-wasnt-elegant",
    title: ["My first deployment", "rollback wasn't elegant."],
    topic: "CI/CD / AWS",
    minutes: 6,
    intro:
      "I wanted rollback to look like a feature. The version that worked was plainer: keep the previous task, and point the service back at it.",
    sections: [
      {
        label: "Problem",
        paragraphs: [
          "A deploy that only goes forward is a bet. The deployment platform’s workflow updates an ECS service to a new image. New images can boot and still be the wrong release. I needed a way back that did not depend on me inventing a calmer version of the bug at midnight.",
        ],
      },
      {
        label: "Attempt",
        paragraphs: [
          "I sketched an automatic rollback. Detect the bad rollout, restore the old definition, report it cleanly. It sounded like the sort of thing a pipeline should “just do.” I spent time on the idea of the mechanism before I had a reliable way to name the last good artifact.",
        ],
      },
      {
        label: "Failure",
        paragraphs: [
          "The elegant path was not what saved a bad rollout. A workflow can also be confident too early. Waiting a few seconds for a service to stabilize is not the same as watching it become healthy. A job can end while the new tasks are still failing their checks.",
          "And because ECR tags in this setup are immutable, I could not rebuild the same commit and quietly replace the broken image. That felt annoying. It was the constraint that made rollback thinkable.",
        ],
      },
      {
        label: "Investigation",
        paragraphs: [
          "I listed what I actually had. Every image tag is a commit SHA. ECS keeps task definition revisions. The service points at one of them. “Back” means a previous revision whose image already passed a deploy, not a new build with a hopeful name.",
          "I also looked at what the service reports: rollout state, running count, failed tasks. Those fields are the rollback signal. A custom detector I had not finished was not.",
        ],
        code: {
          caption: "The only identity that made a rollback specific",
          text: `image = "$REGISTRY/$REPOSITORY:$GITHUB_SHA"

# the previous good release is an older SHA
# already stored as an immutable tag
# and an older task definition revision`,
        },
      },
      {
        label: "Fix",
        paragraphs: [
          "The first real rollback was manual and a bit plain. Point the service at the previous task definition. Wait until that deployment is the one serving. Confirm with the running tasks, not with the workflow’s last echo.",
          "I kept the automatic version as unfinished. Shipping a half-trusted rollback is worse than a documented manual one, because a green “we rolled back” line can be another lie.",
        ],
      },
      {
        label: "Result",
        paragraphs: [
          "I can go back to a known image. It is not graceful, and it is specific: a SHA, a revision, a service. The next improvement is to make that same move a step I trust, after the health check — not before I can explain it.",
        ],
      },
    ],
    learned: [
      "Name the last good artifact before you automate the return to it.",
      "Immutable tags are inconvenient until you need to know what you are running.",
      "A rollback you performed once, slowly, is more real than a feature you only described.",
    ],
  },
];

export function getNote(slug) {
  return notes.find((note) => note.slug === slug);
}

export function relatedNotes(slug, count = 2) {
  const index = notes.findIndex((note) => note.slug === slug);
  if (index < 0) return [];
  return Array.from({ length: count }, (_, offset) => notes[(index + offset + 1) % notes.length]);
}
