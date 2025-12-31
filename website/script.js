document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.getElementById("darkModeToggle");

  // Check for saved preference
  if (localStorage.getItem("darkMode") === "enabled") {
    document.body.classList.add("dark-mode");
    toggle.checked = true;
  }

  toggle.addEventListener("change", () => {
    if (toggle.checked) {
      document.body.classList.add("dark-mode");
      localStorage.setItem("darkMode", "enabled");
    } else {
      document.body.classList.remove("dark-mode");
      localStorage.setItem("darkMode", "disabled");
    }
  });

  fetchLeaderboard();
});

async function fetchLeaderboard(page = 1) {
  try {
    const response = await fetch(`/api/leaderboard?page=${page}`);
    const data = await response.json();

    renderLeaderboard(data.members, page);
  } catch (error) {
    console.error("Error fetching leaderboard:", error);
  }
}

function renderLeaderboard(members, page) {
  const podiumContainer = document.querySelector(".podium");
  const listContainer = document.querySelector(".paper-card");

  // Clear existing content
  if (page === 1) {
    podiumContainer.innerHTML = "";
    listContainer.innerHTML = "";
  }

  // Sort top 3 for podium (Rank 2, Rank 1, Rank 3 order)
  const top3 = members.slice(0, 3);
  const rest = members.slice(3);

  // Create Podium Cards
  if (page === 1) {
    if (top3[1]) createPodiumCard(top3[1], "second", podiumContainer); // #2
    if (top3[0]) createPodiumCard(top3[0], "first", podiumContainer); // #1
    if (top3[2]) createPodiumCard(top3[2], "third", podiumContainer); // #3
  }

  // Create List Items
  rest.forEach((member) => {
    const item = document.createElement("div");
    item.className = "list-item";

    const rankNum = document.createElement("div");
    rankNum.className = "rank-num";
    rankNum.textContent = `#${member.rank}`;

    const avatar = document.createElement("div");
    avatar.className = "list-avatar";
    if (member.avatar) {
      const img = document.createElement("img");
      img.src = member.avatar;
      img.style.width = "100%";
      img.style.height = "100%";
      img.style.objectFit = "cover";
      avatar.appendChild(img);
    }

    const nameContainer = document.createElement("div");
    nameContainer.className = "list-name-container";

    const name = document.createElement("div");
    name.className = "list-name";
    name.textContent = member.displayname || member.username;

    const username = document.createElement("div");
    username.className = "list-username";
    username.textContent = `@${member.username}`;

    nameContainer.appendChild(name);
    nameContainer.appendChild(username);

    const xpBlock = createXpBlock(member);

    item.appendChild(rankNum);
    item.appendChild(avatar);
    item.appendChild(nameContainer);
    item.appendChild(xpBlock);

    listContainer.appendChild(item);
  });
}

/**
 * Create the XP Block (Level Text + XP Text + Bar)
 */
function createXpBlock(member) {
  const xpBlock = document.createElement("div");
  xpBlock.className = "xp-block";

  // 1. INFO ROW (Level Left, XP Right)
  const infoRow = document.createElement("div");
  infoRow.className = "xp-info-row";

  // Level
  const levelText = document.createElement("div");
  levelText.className = "list-level";
  levelText.textContent = `LEVEL ${
    member.level !== undefined ? member.level : "?"
  }`;
  levelText.style.color = member.color || "#333"; // Colored level text
  infoRow.appendChild(levelText);

  // XP Text (Current / Needed)
  const xpTextTop = document.createElement("div");
  xpTextTop.className = "list-xp-text-top";

  // Create Current XP span
  const currentSpan = document.createElement("span");
  currentSpan.className = "xp-current";
  const progressFormatted = member.xpProgress;
  currentSpan.textContent = `${progressFormatted}`;

  // Create Needed XP span
  const neededSpan = document.createElement("span");
  neededSpan.className = "xp-needed";
  const neededFormatted = member.xpNeeded;
  neededSpan.textContent = ` / ${neededFormatted} XP`;

  xpTextTop.appendChild(currentSpan);
  xpTextTop.appendChild(neededSpan);
  infoRow.appendChild(xpTextTop);

  xpBlock.appendChild(infoRow);

  // 2. XP BAR (Bottom)
  const xpBar = document.createElement("div");
  xpBar.className = "list-progress-bar";
  xpBar.style.setProperty("--progress", `${member.progressPercent}%`);
  xpBar.style.setProperty("--bar-color", member.color || "#333");

  // PERCENTAGE TEXT LOGIC
  const percentVal = Math.round(member.progressPercent);
  const xpTextPercent = document.createElement("div");
  xpTextPercent.className = "xp-percent-text";
  xpTextPercent.textContent = `${percentVal}%`;

  // Calculate position
  xpTextPercent.style.left = `${member.progressPercent}%`;

  if (member.progressPercent >= 8) {
    // Inside
    xpTextPercent.style.transform = "translate(-100%, -50%)";
    xpTextPercent.style.marginLeft = "-6px";
    xpTextPercent.style.color = "#000";
  } else {
    // Outside
    xpTextPercent.style.transform = "translate(0, -50%)";
    xpTextPercent.style.marginLeft = "6px";
    xpTextPercent.style.color = "#ffffffee";
  }

  xpBar.appendChild(xpTextPercent);
  xpBlock.appendChild(xpBar);

  return xpBlock;
}

function createPodiumCard(member, positionClass, container) {
  const card = document.createElement("div");
  card.className = `podium-card ${positionClass}`;

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  if (member.avatar) {
    const img = document.createElement("img");
    img.src = member.avatar;
    avatar.appendChild(img);
  }

  const name = document.createElement("div");
  name.className = "player-name";
  name.textContent = member.displayname || member.username;

  const username = document.createElement("div");
  username.className = "player-username";
  username.textContent = `@${member.username}`;

  const rankTitle = document.createElement("div");
  rankTitle.className = "rank-title";
  rankTitle.textContent = `#${member.rank}`;

  // Ensure we have a valid color, or fallback to rank colors if member color is missing?
  const memberForXpBlock = { ...member };
  if (!memberForXpBlock.color) {
    if (positionClass === "first")
      memberForXpBlock.color = "var(--accent-gold)";
    else if (positionClass === "second")
      memberForXpBlock.color = "var(--accent-silver)";
    else if (positionClass === "third")
      memberForXpBlock.color = "var(--accent-bronze)";
  }

  const xpBlock = createXpBlock(memberForXpBlock);

  card.appendChild(avatar);
  card.appendChild(name);
  card.appendChild(username);
  card.appendChild(rankTitle);
  card.appendChild(xpBlock);

  container.appendChild(card);
}
