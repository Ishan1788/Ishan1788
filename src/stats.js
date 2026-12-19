export function summarizeRepositories(repositories) {
  const languages = {};

  for (const repo of repositories) {
    if (repo.language) {
      languages[repo.language] = (languages[repo.language] || 0) + 1;
    }
  }

  const topLanguages = Object.entries(languages)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, count }));

  return {
    publicRepositories: repositories.length,
    stars: repositories.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0),
    forks: repositories.reduce((sum, repo) => sum + (repo.forks_count || 0), 0),
    topLanguages,
    recentlyUpdated: repositories
      .filter(repo => !repo.archived)
      .slice(0, 5)
  };
}

export function formatDate(dateString) {
  if (!dateString) return "Not available";
  return new Date(dateString).toISOString().slice(0, 10);
}
