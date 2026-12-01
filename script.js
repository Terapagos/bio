// Restore inline activity formatting without accepting scripts or event handlers.
function renderActivityText(value) {
  const parsed = new DOMParser().parseFromString(String(value ?? ''), 'text/html');
  const allowed = new Set(['A', 'B', 'STRONG', 'I', 'EM', 'SPAN', 'BR']);
  const blocked = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'SVG', 'MATH', 'TEMPLATE']);
  function copy(node) {
    if (node.nodeType === 3) return document.createTextNode(node.textContent);
    const fragment = document.createDocumentFragment();
    if (node.nodeType !== 1 || blocked.has(node.tagName)) return fragment;
    let element = allowed.has(node.tagName) ? document.createElement(node.tagName.toLowerCase()) : fragment;
    if (node.tagName === 'A') {
      try {
        const url = new URL(node.getAttribute('href'));
        if (url.protocol === 'https:' && ['kenmei.co', 'www.kenmei.co'].includes(url.hostname)
            && !url.username && !url.password) {
          element.href = url.href;
        } else element = document.createElement('span');
      } catch { element = document.createElement('span'); }
    }
    for (const child of node.childNodes) element.append(copy(child));
    return element;
  }
  const result = document.createDocumentFragment();
  for (const child of parsed.body.childNodes) result.append(copy(child));
  return result;
}

// --- Fetch Kenmei Activity ---
async function fetchKenmeiActivity() {
  const activityFeed = document.getElementById('activity-feed');
  try {
    const response = await fetch('https://bio-backend.fly.dev/get-activity', {signal: AbortSignal.timeout(15000)});
    if (!response.ok) throw new Error('Network response was not ok');
    const activities = await response.json();
    if (!activities?.length) {
      activityFeed.textContent = 'No recent activity available.';
      return;
    }
    const lastActivities = activities.slice(0, 8);
    const cards = lastActivities.map(activity => {
      const card = document.createElement('div');
      card.className = 'activity-card';
      const cover = document.createElement('img');
      cover.alt = 'Cover Image';
      try {
        const coverUrl = new URL(activity.cover);
        if (coverUrl.protocol === 'https:') cover.src = coverUrl.href;
      } catch {}
      const details = document.createElement('div');
      details.className = 'activity-details';
      const title = document.createElement('h3');
      title.append(renderActivityText(activity.text));
      const timestamp = document.createElement('p');
      timestamp.className = 'timestamp';
      timestamp.textContent = 'Posted on: ' + new Date(activity.timestamp).toLocaleDateString();
      details.append(title, timestamp);
      card.append(cover, details);
      return card;
    });
    activityFeed.replaceChildren(...cards);
  } catch (error) {
    console.error('Error fetching activity:', error);
    activityFeed.textContent = 'Failed to load activity. Please try again later.';
  }
}

// --- Mini Music Player Logic ---
function setupMusicPlayer() {
  const playPauseBtn = document.getElementById("playPauseBtn");
  const playPauseIcon = document.getElementById("playPauseIcon");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const shuffleBtn = document.getElementById("shuffleBtn");
  const progressBar = document.getElementById("progressBar");
  const currentTimeDisplay = document.getElementById("currentTime");
  const totalTimeDisplay = document.getElementById("totalTime");
  const songTitleDisplay = document.getElementById("songTitle");

  const songs = [
    { title: "Heroic Desire", url: "https://github.com/q7XvR9f4MZnA2pLWtk3bEoJqVHgYcK5dTRX8LUz/music/raw/main/heroic%20desire.mp3" },
    { title: "Interia", url: "https://github.com/q7XvR9f4MZnA2pLWtk3bEoJqVHgYcK5dTRX8LUz/music/raw/main/Interia.mp3" },
    { title: "Eternity", url: "https://github.com/q7XvR9f4MZnA2pLWtk3bEoJqVHgYcK5dTRX8LUz/music/raw/main/Eternity.mp3" },
    { title: "The Line", url: "https://github.com/q7XvR9f4MZnA2pLWtk3bEoJqVHgYcK5dTRX8LUz/music/raw/main/The%20Line.mp3" }
  ];

  const audioElements = songs.map(song => {
    const audio = new Audio(song.url);
    audio.preload = "metadata";
    return audio;
  });

  let currentSongIndex = 0;
  let isPlaying = false;

  function updateSongDisplay() {
    songTitleDisplay.textContent = songs[currentSongIndex].title;
  }

  function updatePlayPauseIcon() {
    if (isPlaying) {
      playPauseIcon.classList.remove("fa-play");
      playPauseIcon.classList.add("fa-pause");
    } else {
      playPauseIcon.classList.remove("fa-pause");
      playPauseIcon.classList.add("fa-play");
    }
  }

  function playCurrentSong() {
    const audio = audioElements[currentSongIndex];
    audio.play().catch(err => { if (audio === audioElements[currentSongIndex]) { isPlaying = false; updatePlayPauseIcon(); } console.error("Play failed:", err); });
  }

  function pauseCurrentSong() {
    audioElements[currentSongIndex].pause();
    isPlaying = false;
    updatePlayPauseIcon();
  }

  function togglePlayPause() {
    if (isPlaying) {
      pauseCurrentSong();
    } else {
      playCurrentSong();
    }
  }

  function changeSong(newIndex, resume = isPlaying) {
    pauseCurrentSong();
    audioElements[currentSongIndex].currentTime = 0;
    currentSongIndex = (newIndex + songs.length) % songs.length;
    updateSongDisplay();
    const currentAudio = audioElements[currentSongIndex];
    progressBar.max = Number.isFinite(currentAudio.duration) ? currentAudio.duration : 0;
    progressBar.value = 0;
    currentTimeDisplay.textContent = "0:00";
    totalTimeDisplay.textContent = formatTime(currentAudio.duration);
    if (resume) playCurrentSong();
  }

  playPauseBtn.addEventListener("click", togglePlayPause);
  nextBtn.addEventListener("click", () => changeSong(currentSongIndex + 1));
  prevBtn.addEventListener("click", () => changeSong(currentSongIndex - 1));
  shuffleBtn.addEventListener("click", () => {
    let randomIndex;
    do {
      randomIndex = Math.floor(Math.random() * songs.length);
    } while (randomIndex === currentSongIndex);
    changeSong(randomIndex);
  });

  audioElements.forEach((audio, index) => {
    audio.addEventListener("play", () => { if (index === currentSongIndex) { isPlaying = true; updatePlayPauseIcon(); } });
    audio.addEventListener("pause", () => { if (index === currentSongIndex) { isPlaying = false; updatePlayPauseIcon(); } });
    audio.addEventListener("loadedmetadata", () => {
      if (index === currentSongIndex) {
        progressBar.max = audio.duration;
        totalTimeDisplay.textContent = formatTime(audio.duration);
      }
    });
    audio.addEventListener("timeupdate", () => {
      if (index === currentSongIndex) {
        progressBar.value = audio.currentTime;
        currentTimeDisplay.textContent = formatTime(audio.currentTime);
      }
    });
    audio.addEventListener("ended", () => {
      if (index === currentSongIndex) changeSong(currentSongIndex + 1, true);
    });
  });

  progressBar.addEventListener("input", () => {
    audioElements[currentSongIndex].currentTime = progressBar.value;
  });

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}:${secs.toString().padStart(2, "0")}`;
  }

  updateSongDisplay();
  updatePlayPauseIcon();
}
async function fetchLanyardStatus() {
  try {
    const res = await fetch('https://api.lanyard.rest/v1/users/313316940238028800', {signal: AbortSignal.timeout(10000)});
    if (!res.ok) throw new Error("Status unavailable");
    const data = await res.json();

    const statusDiv = document.getElementById('activity-status');
    
    if (data.success && data.data) {
      if (data.data.activities.length > 0) {
        // Get the first activity
        const activity = data.data.activities[0];
        const activityName = activity.name;

        statusDiv.textContent = `Playing ${activityName}`;
      } else {
        statusDiv.textContent = data.data.discord_status === 'offline' ? 'Offline' : 'Online';
      }
    } else {
      statusDiv.textContent = 'Offline';
    }
  } catch (err) {
    console.error(err);
    document.getElementById('activity-status').textContent = 'Status unavailable';
  }
}

// Call it once on page load
fetchLanyardStatus();
setInterval(() => { if (!document.hidden) fetchLanyardStatus(); }, 60000);

// --- Initialize everything ---
document.addEventListener('DOMContentLoaded', () => {
  fetchKenmeiActivity();
  setupMusicPlayer();
});

