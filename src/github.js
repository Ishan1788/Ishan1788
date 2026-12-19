const API_ROOT = "https://api.github.com";

async function githubRequest(path, token) {
  const response = await fetch(`${API_ROOT}${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub API ${response.status} for ${path}: ${body}`);
  }

  return response.json();
}

export async function getGitHubProfile(username, token) {
  return githubRequest(`/users/${encodeURIComponent(username)}`, token);
}

export async function getRepositories(username, token) {
  const repos = await githubRequest(
    `/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`,
    token
  );

  return repos
    .filter(repo => !repo.fork)
    .sort((a, b) => new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0));
}

export async function getRecentActivity(username, token) {
  try {
    const events = await githubRequest(
      `/users/${encodeURIComponent(username)}/events/public?per_page=100`,
      token
    );

    return events.slice(0, 8).map(event => ({
      type: event.type.replace("Event", ""),
      repo: event.repo?.name ?? "Unknown repository",
      date: event.created_at
    }));
  } catch {
    // GitHub may return no public events or rate-limit this endpoint.
    return [];
  }
}
