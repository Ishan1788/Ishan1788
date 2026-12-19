import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getGitHubProfile, getRepositories, getRecentActivity } from "./github.js";
import { summarizeRepositories, formatDate } from "./stats.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const profile = JSON.parse(await fs.readFile(path.join(root, "profile.json"), "utf8"));
const token = process.env.GITHUB_TOKEN;

const [github, repositories, activity] = await Promise.all([
  getGitHubProfile(profile.username, token),
  getRepositories(profile.username, token),
  getRecentActivity(profile.username, token)
]);

const stats = summarizeRepositories(repositories);

const escapeCell = value => String(value ?? "").replaceAll("|", "\\|").replaceAll("\n", " ");
const list = values => values?.length ? values.map(item => `- ${item}`).join("\n") : "- Add items in `profile.json`.";

const projects = (profile.projects || []).map(project =>
  `| [${escapeCell(project.name)}](${project.url}) | ${escapeCell(project.description)} | ${escapeCell((project.technologies || []).join(", "))} |`
).join("\n");

const languages = stats.topLanguages.length
  ? stats.topLanguages.map(item => `\`${item.name}\` (${item.count})`).join(" · ")
  : "No public language data yet";

const recentRepos = stats.recentlyUpdated.length
  ? stats.recentlyUpdated.map(repo => `- [${repo.name}](${repo.html_url}) — last pushed ${formatDate(repo.pushed_at)}`).join("\n")
  : "- No public repositories found.";

const recentActivity = activity.length
  ? activity.slice(0, 6).map(event => `- **${event.type}** in [${event.repo}](${`https://github.com/${event.repo}`}) — ${formatDate(event.date)}`).join("\n")
  : "- No recent public activity returned by GitHub.";

const socials = Object.entries(profile.socials || {})
  .map(([name, url]) => `[${name}](${url})`)
  .join(" · ");

const readme = `<!-- PROFILE-AUTO-START -->
<div align="center">

# Hi, I'm ${profile.name} 👋

### ${profile.headline}

📍 ${profile.location} · ${profile.status}

${socials}

</div>

---

## About me

${list(profile.about)}

## Currently

${list(profile.currently)}

## Tech stack

${Object.entries(profile.skills || {}).map(([group, items]) => `**${group}:** ${items.map(item => `\`${item}\``).join(" · ")}`).join("\n\n")}

## Featured projects

| Project | Description | Technologies |
|---|---|---|
${projects || "| Add a project in `profile.json` | | |"}

## GitHub overview

| Metric | Value |
|---|---:|
| Public repositories | ${github.public_repos} |
| Stars across public repositories | ${stats.stars} |
| Followers | ${github.followers} |
| Following | ${github.following} |
| Public gists | ${github.public_gists} |

**Most-used repository languages:** ${languages}


<img src="./assets/flyAway.gif" width="400" alt="Profile animation" />

## Recently updated repositories

${recentRepos}

## Recent public activity

${recentActivity}

---

<div align="center">

*“${profile.quote}”*

<sub>Profile data refreshed automatically by GitHub Actions · Last generated: ${new Date().toISOString().replace("T", " ").slice(0, 19)} UTC</sub>

</div>
<!-- PROFILE-AUTO-END -->
`;

const readmePath = path.join(root, "README.md");
let existing = "";
try {
  existing = await fs.readFile(readmePath, "utf8");
} catch {}

const start = "<!-- PROFILE-AUTO-START -->";
const end = "<!-- PROFILE-AUTO-END -->";
const startIndex = existing.indexOf(start);
const endIndex = existing.indexOf(end);

let output;
if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
  output = existing.slice(0, startIndex) + readme + existing.slice(endIndex + end.length);
} else {
  output = readme + (existing.trim() ? `\n\n${existing}` : "");
}

await fs.writeFile(readmePath, output, "utf8");
console.log(`README updated for @${profile.username}.`);
