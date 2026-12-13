-- ============================================================================
-- Optional Seed: 002_seed_existing_notes.sql
-- Purpose: Imports the 6 existing portfolio Field Notes into public.posts so
--          they can be edited, categorized, unpublished, or exported from /admin.
--          Safe to re-run (uses ON CONFLICT (slug) DO NOTHING).
-- ============================================================================

insert into public.posts (title, slug, excerpt, category, tags, reading_time, status, published_at, content)
values
(
  'The deployment worked. The server didn''t.',
  'the-deployment-worked',
  'The instance had a page. The load balancer did not agree. Moving a small Linux box onto AWS taught me that "it runs" depends on who is asking.',
  'Cloud & AWS',
  array['aws', 'ec2', 'alb', 'health-checks'],
  7,
  'PUBLISHED',
  now() - interval '6 days',
  '{
    "type": "doc",
    "content": [
      {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "Problem"}]},
      {"type": "paragraph", "content": [{"type": "text", "text": "I had a page on an EC2 instance and a wish to stop visiting the instance directly. On the laptop, and then on the box, the page was fine. I treated that as the deployment. It was only the first half."}]},
      {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "Investigation"}]},
      {"type": "paragraph", "content": [{"type": "text", "text": "The load balancer does not arrive as a user on SSH, and it does not care that curl on 127.0.0.1 succeeded. The honest security group rule allows port 80 from the load balancer security group only."}]},
      {"type": "codeBlock", "attrs": {"language": "hcl"}, "content": [{"type": "text", "text": "ingress {\n  description     = \"HTTP from the load balancer only\"\n  from_port       = 80\n  to_port         = 80\n  protocol        = \"tcp\"\n  security_groups = [aws_security_group.alb.id]\n}"}]},
      {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "What I Learned"}]},
      {"type": "bulletList", "content": [
        {"type": "listItem", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "Local success is a clue. The health check is the client you have to satisfy."}]}]},
        {"type": "listItem", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "A security group is part of the application path, not a lock you tighten at the end."}]}]}
      ]}
    ]
  }'::jsonb
),
(
  'I broke my pipeline so I could understand it.',
  'broke-my-pipeline',
  'The deploy workflow was long enough to feel finished and too long for me to actually see. I needed a failure in the right place before the rest of the file meant anything.',
  'DevOps & CI/CD',
  array['github-actions', 'cicd', 'ecr', 'ecs'],
  6,
  'PUBLISHED',
  now() - interval '5 days',
  '{
    "type": "doc",
    "content": [
      {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "Problem"}]},
      {"type": "paragraph", "content": [{"type": "text", "text": "If everything in a workflow is \"and then\", nothing is a gate. Tests have to stay in front of the registry so a broken application never becomes a pushed image."}]},
      {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "Fix"}]},
      {"type": "paragraph", "content": [{"type": "text", "text": "Tag every image with the commit SHA, keep ECR tags immutable, and verify ECS running counts and ALB target health instead of trusting a workflow echo."}]}
    ]
  }'::jsonb
),
(
  'Docker made it work. AWS made me explain why.',
  'docker-and-aws',
  'Compose gave me a running container and a nice hostname called localhost. ECS asked for the image, the port, the logs, and the environment, and it did not know the name of my laptop.',
  'Containers & Kubernetes',
  array['docker', 'ecs', 'aws'],
  7,
  'PUBLISHED',
  now() - interval '4 days',
  '{
    "type": "doc",
    "content": [
      {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "Problem"}]},
      {"type": "paragraph", "content": [{"type": "text", "text": "The Dockerfile is the filesystem. The ECS task definition is the explanation: image URI in ECR, container port, environment variables, IAM execution role, and CloudWatch log driver."}]}
    ]
  }'::jsonb
),
(
  'The first time I made infrastructure recover itself.',
  'infrastructure-recovered',
  'I stopped an instance on purpose. A new one came back with a different id, and the load balancer kept serving. It was a small loop, and it changed what I thought infrastructure was for.',
  'Cloud & AWS',
  array['aws', 'auto-scaling', 'cloudwatch'],
  6,
  'PUBLISHED',
  now() - interval '3 days',
  '{
    "type": "doc",
    "content": [
      {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "Result"}]},
      {"type": "paragraph", "content": [{"type": "text", "text": "ELB health checks combined with an Auto Scaling group across availability zones replace unhealthy instances automatically without manual SSH intervention."}]}
    ]
  }'::jsonb
),
(
  'Terraform isn''t about writing more code.',
  'terraform-isnt-more-code',
  'I had a cloud I could click and a folder of Terraform files. They are the same architecture, and only one of them can be reviewed.',
  'Infrastructure as Code',
  array['terraform', 'iac', 'aws'],
  6,
  'PUBLISHED',
  now() - interval '2 days',
  '{
    "type": "doc",
    "content": [
      {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "Takeaway"}]},
      {"type": "paragraph", "content": [{"type": "text", "text": "Infrastructure as code is a single source of truth. A second copy clicked in the console will always drift; the win is a reviewable diff before apply."}]}
    ]
  }'::jsonb
),
(
  'My first deployment rollback wasn''t elegant.',
  'rollback-wasnt-elegant',
  'I wanted rollback to look like a feature. The version that worked was plainer: keep the previous task, and point the service back at it.',
  'Troubleshooting',
  array['rollback', 'ecs', 'cicd'],
  6,
  'PUBLISHED',
  now() - interval '1 day',
  '{
    "type": "doc",
    "content": [
      {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "Takeaway"}]},
      {"type": "paragraph", "content": [{"type": "text", "text": "Name the last good artifact before you automate the return to it. Immutable commit-SHA tags make rollback deterministic."}]}
    ]
  }'::jsonb
)
on conflict (slug) do nothing;
