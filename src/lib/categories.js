export const DEFAULT_CATEGORIES = [
  "Cloud & AWS",
  "DevOps & CI/CD",
  "Infrastructure as Code",
  "Containers & Kubernetes",
  "Hands-on Labs",
  "Troubleshooting",
  "Engineering Thoughts",
];

export function mergeCategories(posts = []) {
  const seen = new Set(DEFAULT_CATEGORIES);
  for (const post of posts) {
    if (post?.category && !seen.has(post.category)) {
      seen.add(post.category);
    }
  }
  return Array.from(seen);
}
