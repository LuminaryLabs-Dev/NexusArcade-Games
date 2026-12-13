// Applies to every changed path, including removals and both sides of a rename.
export function protectedPath(file) {
  return file.split('/').some(part =>
    /\.ya?ml$/i.test(part) ||
    /^(?:\.github|\.gitlab|\.circleci|\.buildkite|\.vercel|\.netlify|deployment[s]?|deploy|infra|terraform|helm|k8s|kubernetes|workflows)$/i.test(part) ||
    /^(?:dockerfile|containerfile|jenkinsfile|procfile|makefile\.deploy|cloudbuild|wrangler|vercel|netlify|firebase|serverless|fly|deploy|deployment|compose|docker-compose)(?:$|[._-])/i.test(part) ||
    /\.(?:tf|tfvars|bicep)$/i.test(part));
}
