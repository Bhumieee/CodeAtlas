const form = document.querySelector("#repository-form");

if (form) {
  const input = document.querySelector("#repository-url");
  const status = document.querySelector("#analysis-status");

  form.addEventListener("submit", (event) => {
    const value = input.value.trim();
    const normalized = /^https?:\/\//i.test(value)
      ? value
      : /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(value)
        ? `https://github.com/${value}`
        : `https://${value}`;
    let url;

    try {
      url = new URL(normalized);
    } catch {
      event.preventDefault();
      status.textContent = "Enter a valid GitHub repository URL.";
      status.classList.add("error");
      return;
    }

    const [owner, repository] = url.pathname.split("/").filter(Boolean);
    if (!["github.com", "www.github.com"].includes(url.hostname.toLowerCase())) {
      event.preventDefault();
      status.textContent = "Please use a URL from github.com.";
      status.classList.add("error");
      return;
    }
    if (!owner || !repository) {
      event.preventDefault();
      status.textContent = "The URL must include a GitHub owner and repository name.";
      status.classList.add("error");
      return;
    }
    event.preventDefault();
    status.textContent = "Preparing repository health report…";
    status.classList.remove("error");
    window.location.href = `/report.html?repo=${encodeURIComponent(`${owner}/${repository}`)}`;
  });
}
