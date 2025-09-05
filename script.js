// A linha que contém a chave da API
const API_KEY = 'AIzaSyCd15vW36uXRv2hrV1gfdbjifeK2f7jYEk'; 

// Global variables
let player;
let isPlaying = false;
let updateInterval = null;
let playlist = [];
let currentSongIndex = 0;

// YouTube API callback
window.onYouTubeIframeAPIReady = function() {
    player = new YT.Player('youtube-player', {
        height: '0',
        width: '0',
        playerVars: {
            'autoplay': 0,
            'controls': 0,
            'showinfo': 0,
            'rel': 0,
            'iv_load_policy': 3,
            'modestbranding': 1,
            'enablejsapi': 1
        },
        events: {
            'onReady': onPlayerReady,
            'onStateChange': onPlayerStateChange
        }
    });
};

function onPlayerReady(event) {
    console.log('YouTube player ready');
}

function onPlayerStateChange(event) {
    const playPauseIcon = document.getElementById('playPauseIcon');
    if (event.data === YT.PlayerState.PLAYING) {
        isPlaying = true;
        playPauseIcon.className = 'fas fa-pause';
        if (updateInterval) clearInterval(updateInterval);
        updateInterval = setInterval(updateProgress, 1000);
    } else if (event.data === YT.PlayerState.PAUSED || event.data === YT.PlayerState.ENDED) {
        isPlaying = false;
        playPauseIcon.className = 'fas fa-play';
        if (updateInterval) clearInterval(updateInterval);
        if (event.data === YT.PlayerState.ENDED) {
            playNextSong();
        }
    }
}

function updateProgress() {
    if (player && player.getCurrentTime) {
        const currentTime = player.getCurrentTime();
        const duration = player.getDuration();
        const progress = (currentTime / duration) * 100;
        
        document.getElementById('progress').style.width = progress + '%';
        document.getElementById('currentTime').textContent = formatTime(currentTime);
        document.getElementById('duration').textContent = formatTime(duration);
    }
}

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return mins + ':' + (secs < 10 ? '0' : '') + secs;
}

function updateNowPlaying(song) {
    document.getElementById('player-title').textContent = song.title;
    document.getElementById('player-artist').textContent = song.artist || song.channel;
    document.getElementById('player-thumbnail').src = song.thumbnail || 'https://placehold.co/100x100/006400/FFFFFF?text=Music';
}

function playSong(index) {
    if (index >= 0 && index < playlist.length) {
        currentSongIndex = index;
        const song = playlist[currentSongIndex];
        updateNowPlaying(song);
        if (player) {
            player.loadVideoById(song.id);
        }
    }
}

// Event Listeners for Player Controls
document.getElementById('playPauseBtn').addEventListener('click', function() {
    if (!player) return;
    if (isPlaying) {
        player.pauseVideo();
    } else {
        if (!player.getVideoUrl()) {
            playSong(0);
        } else {
            player.playVideo();
        }
    }
});

document.getElementById('prevBtn').addEventListener('click', function() {
    playPrevSong();
});

document.getElementById('nextBtn').addEventListener('click', function() {
    playNextSong();
});

function playNextSong() {
    currentSongIndex = (currentSongIndex + 1) % playlist.length;
    playSong(currentSongIndex);
}

function playPrevSong() {
    currentSongIndex = (currentSongIndex - 1 + playlist.length) % playlist.length;
    playSong(currentSongIndex);
}

// Volume control
const volumeBar = document.getElementById('volumeBar');
const volumeProgress = document.getElementById('volumeProgress');
const volumeIcon = document.getElementById('volumeIcon');

volumeBar.addEventListener('click', function(event) {
    const rect = volumeBar.getBoundingClientRect();
    const clickPosition = event.clientX - rect.left;
    const newVolume = clickPosition / rect.width;
    setVolume(newVolume);
});

volumeIcon.addEventListener('click', function() {
    if (player) {
        if (player.isMuted()) {
            player.unMute();
            volumeIcon.className = 'fas fa-volume-up volume-icon';
        } else {
            player.mute();
            volumeIcon.className = 'fas fa-volume-mute volume-icon';
        }
    }
});

function setVolume(volume) {
    if (player) {
        player.setVolume(volume * 100);
        volumeProgress.style.width = (volume * 100) + '%';
        if (volume === 0) {
            volumeIcon.className = 'fas fa-volume-off volume-icon';
        } else if (volume > 0.5) {
            volumeIcon.className = 'fas fa-volume-up volume-icon';
        } else {
            volumeIcon.className = 'fas fa-volume-down volume-icon';
        }
    }
}

// Search functionality
const searchInput = document.getElementById('search-input');
const searchButton = document.getElementById('search-button');
const resultsGrid = document.getElementById('results-grid');
const resultsSection = document.querySelector('.results-section');

searchButton.addEventListener('click', function() {
    const query = searchInput.value;
    if (query.trim() !== '') {
        searchYouTube(query);
    }
});

searchInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        const query = searchInput.value;
        if (query.trim() !== '') {
            searchYouTube(query);
        }
    }
});

async function searchYouTube(query) {
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&key=${API_KEY}`;
    
    try {
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.items) {
            displayResults(data.items);
        } else {
            resultsGrid.innerHTML = '<p style="text-align:center; color: var(--text-secondary);">Nenhum resultado encontrado.</p>';
        }
        resultsSection.classList.add('show');
    } catch (error) {
        console.error('Erro ao pesquisar no YouTube:', error);
        resultsGrid.innerHTML = '<p style="text-align:center; color: var(--text-secondary);">Erro ao carregar os resultados. Verifique sua chave de API ou conexão de rede.</p>';
    }
}

function displayResults(items) {
    resultsGrid.innerHTML = '';
    playlist = [];

    items.forEach((item, index) => {
        if (item.id.videoId) {
            const videoId = item.id.videoId;
            const title = item.snippet.title;
            const channel = item.snippet.channelTitle;
            const thumbnail = item.snippet.thumbnails.high.url;

            playlist.push({
                id: videoId,
                title: title,
                channel: channel,
                thumbnail: thumbnail
            });

            const card = document.createElement('div');
            card.className = 'content-card';
            card.setAttribute('data-video-id', videoId);
            card.setAttribute('data-index', index);
            
            card.innerHTML = `
                <img src="${thumbnail}" alt="${title}" class="card-img">
                <div class="play-overlay">
                    <div class="play-icon">
                        <i class="fas fa-play"></i>
                    </div>
                </div>
                <div class="card-body">
                    <h3 class="card-title">${title}</h3>
                    <p class="card-text">${channel}</p>
                </div>
            `;

            card.addEventListener('click', () => {
                playSong(index);
            });

            resultsGrid.appendChild(card);
        }
    });
}