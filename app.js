/* ==========================================================================
   SkyFlow Weather Dashboard JavaScript Logic
   Author: mohit-cse
   Features: API Key Handling, Geolocation, Dynamic SVGs, Chart.js Integration,
   and Real-time weather particle effects.
   ========================================================================== */

// --- Constants & Global State ---
const DEFAULT_API_KEY = "3920f6ef8901ccbb302df798d0329340"; // Fallback sandbox key from reference repo
let forecastChartInstance = null;
let particleInterval = null;

// --- DOM Elements ---
const searchInput = document.getElementById("search-input");
const searchBtn = document.getElementById("search-btn");
const locationBtn = document.getElementById("location-btn");
const settingsBtn = document.getElementById("settings-btn");
const settingsModal = document.getElementById("settings-modal");
const modalCloseBtn = document.getElementById("modal-close-btn");
const apiKeyInput = document.getElementById("api-key-input");
const apiSaveBtn = document.getElementById("api-save-btn");
const apiClearBtn = document.getElementById("api-clear-btn");

// --- API Key Manager ---
function getApiKey() {
    const savedKey = localStorage.getItem("skyflow_api_key");
    return savedKey ? savedKey.trim() : DEFAULT_API_KEY;
}

// --- Initialization ---
document.addEventListener("DOMContentLoaded", () => {
    // Event listeners
    searchBtn.addEventListener("click", performSearch);
    searchInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") performSearch();
    });
    locationBtn.addEventListener("click", handleGeolocation);
    
    // Modal controls
    settingsBtn.addEventListener("click", openSettingsModal);
    modalCloseBtn.addEventListener("click", closeSettingsModal);
    settingsModal.addEventListener("click", (e) => {
        if (e.target === settingsModal) closeSettingsModal();
    });
    
    apiSaveBtn.addEventListener("click", saveApiKey);
    apiClearBtn.addEventListener("click", clearApiKey);
    
    // Default load: Delhi (or user coordinates if cached, let's load a popular capital by default)
    loadWeatherData("London");
});

// --- Modal Handlers ---
function openSettingsModal() {
    const savedKey = localStorage.getItem("skyflow_api_key");
    apiKeyInput.value = savedKey ? savedKey : "";
    settingsModal.classList.add("open");
}

function closeSettingsModal() {
    settingsModal.classList.remove("open");
}

function saveApiKey() {
    const key = apiKeyInput.value.trim();
    if (key) {
        localStorage.setItem("skyflow_api_key", key);
        alert("API Key configuration saved successfully!");
        closeSettingsModal();
        // Reload current data with new key
        const currentCity = document.getElementById("city-name").innerText;
        if (currentCity && currentCity !== "--") {
            loadWeatherData(currentCity);
        }
    } else {
        alert("Please enter a valid key or clear settings.");
    }
}

function clearApiKey() {
    localStorage.removeItem("skyflow_api_key");
    apiKeyInput.value = "";
    alert("Saved API Key cleared. Now using default sandbox credentials.");
    closeSettingsModal();
}

// --- Weather Retrieval Orchestrator ---
async function loadWeatherData(city) {
    const apiKey = getApiKey();
    try {
        // Fetch current weather coordinates
        const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`;
        const weatherRes = await fetch(weatherUrl);
        
        if (!weatherRes.ok) {
            throw new Error(weatherRes.status === 404 ? "City not found" : "Error retrieving weather details");
        }
        
        const weatherData = await weatherRes.json();
        updateDashboard(weatherData);
        
        // Fetch forecast and AQI using coordinates
        const { lat, lon } = weatherData.coord;
        await Promise.all([
            loadForecastData(lat, lon, apiKey),
            loadAqiData(lat, lon, apiKey)
        ]);
        
    } catch (error) {
        console.error(error);
        alert(`Weather fetch failed: ${error.message}`);
    }
}

// --- Geolocation Handler ---
function handleGeolocation() {
    if (!navigator.geolocation) {
        alert("Geolocation is not supported by your browser.");
        return;
    }
    
    locationBtn.innerHTML = `<span class="btn-icon">🔄</span> Locating...`;
    locationBtn.disabled = true;

    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const { latitude, longitude } = position.coords;
            const apiKey = getApiKey();
            try {
                // Fetch location weather details
                const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${apiKey}&units=metric`;
                const weatherRes = await fetch(weatherUrl);
                
                if (!weatherRes.ok) throw new Error("Could not fetch location weather");
                
                const weatherData = await weatherRes.json();
                updateDashboard(weatherData);
                
                // Set input to the fetched city name
                searchInput.value = weatherData.name;
                
                // Fetch remaining datasets
                await Promise.all([
                    loadForecastData(latitude, longitude, apiKey),
                    loadAqiData(latitude, longitude, apiKey)
                ]);
            } catch (error) {
                console.error(error);
                alert(`Error locating: ${error.message}`);
            } finally {
                locationBtn.innerHTML = `<span class="btn-icon">📍</span> Detect Location`;
                locationBtn.disabled = false;
            }
        },
        (error) => {
            console.error(error);
            alert("Unable to retrieve location. Please type in a city instead.");
            locationBtn.innerHTML = `<span class="btn-icon">📍</span> Detect Location`;
            locationBtn.disabled = false;
        }
    );
}

// --- Search Action ---
function performSearch() {
    const query = searchInput.value.trim();
    if (query) {
        loadWeatherData(query);
    } else {
        alert("Please enter a city name.");
    }
}

// --- Load Forecast ---
async function loadForecastData(lat, lon, apiKey) {
    try {
        const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
        const res = await fetch(forecastUrl);
        if (!res.ok) throw new Error("Forecast failed to load");
        
        const forecastData = await res.json();
        updateForecastUI(forecastData);
        renderForecastChart(forecastData);
    } catch (error) {
        console.error(error);
    }
}

// --- Load AQI (Fixing reference repo's bug) ---
async function loadAqiData(lat, lon, apiKey) {
    try {
        const aqiUrl = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${apiKey}`;
        const res = await fetch(aqiUrl);
        if (!res.ok) throw new Error("AQI failed to load");
        
        const aqiData = await res.json();
        updateAqiUI(aqiData);
    } catch (error) {
        console.error(error);
    }
}

// --- UI Updaters ---
function updateDashboard(data) {
    // Basic Details
    document.getElementById("current-temp").innerText = Math.round(data.main.temp);
    document.getElementById("weather-description").innerText = data.weather[0].description;
    document.getElementById("city-name").innerText = `${data.name}, ${data.sys.country}`;
    
    // Formatting Current Date
    const today = new Date();
    const options = { weekday: 'long', month: 'short', day: 'numeric' };
    document.getElementById("current-date").innerText = today.toLocaleDateString("en-US", options);
    
    // Core Highlight Cards
    const humidity = data.main.humidity;
    document.getElementById("val-humidity").innerText = `${humidity}%`;
    document.getElementById("progress-humidity").style.width = `${humidity}%`;
    
    // Wind Direction & Compass Rotation
    const windSpeed = data.wind.speed;
    const windDeg = data.wind.deg || 0;
    document.getElementById("val-wind").innerText = `${windSpeed} m/s`;
    document.getElementById("val-wind-dir").innerText = `Angle: ${windDeg}°`;
    document.getElementById("wind-arrow").style.transform = `rotate(${windDeg}deg)`;
    
    // Sunrise Sunset Format
    const formatTime = (timestamp) => {
        const date = new Date(timestamp * 1000);
        return date.toLocaleTimeString("en-US", { hour: '2-digit', minute: '2-digit', hour12: true });
    };
    document.getElementById("val-sunrise").innerText = formatTime(data.sys.sunrise);
    document.getElementById("val-sunset").innerText = formatTime(data.sys.sunset);
    
    // Comfort Indicators
    document.getElementById("val-feels-like").innerText = `${Math.round(data.main.feels_like)}°C`;
    document.getElementById("val-pressure").innerText = `${data.main.pressure} hPa`;
    document.getElementById("val-visibility").innerText = (data.visibility / 1000).toFixed(1);
    
    // Update Dynamic Background and Particle Themes
    const condition = data.weather[0].main;
    const isNight = data.weather[0].icon.includes("n");
    setWeatherTheme(condition, isNight, windSpeed);
}

function updateAqiUI(data) {
    const aqiVal = data.list[0].main.aqi; // 1 to 5 index
    const badge = document.getElementById("aqi-badge");
    const progress = document.getElementById("aqi-progress");
    const summary = document.getElementById("aqi-summary");
    
    const aqiLevels = {
        1: { text: "Good", class: "good", pct: 20, desc: "Air quality is satisfactory, poses little threat.", color: "var(--aqi-good)" },
        2: { text: "Fair", class: "fair", pct: 40, desc: "Air quality is acceptable; moderate health concern.", color: "var(--aqi-fair)" },
        3: { text: "Moderate", class: "moderate", pct: 60, desc: "Sensitive groups may experience health effects.", color: "var(--aqi-moderate)" },
        4: { text: "Poor", class: "poor", pct: 80, desc: "Everyone may begin to experience adverse effects.", color: "var(--aqi-poor)" },
        5: { text: "Very Poor", class: "very-poor", pct: 100, desc: "Health alert: everyone may experience serious effects.", color: "var(--aqi-very-poor)" }
    };
    
    const info = aqiLevels[aqiVal] || { text: "N/A", class: "", pct: 0, desc: "No air quality data.", color: "#ccc" };
    
    badge.innerText = info.text;
    badge.className = `badge ${info.class}`;
    progress.style.width = `${info.pct}%`;
    progress.style.backgroundColor = info.color;
    summary.innerText = info.desc;
}

function updateForecastUI(data) {
    const container = document.getElementById("forecast-container");
    container.innerHTML = "";
    
    // Group forecast data by daily calendar dates
    const dailyForecasts = [];
    const datesTracked = new Set();
    
    data.list.forEach(item => {
        const dateObj = new Date(item.dt * 1000);
        const dateString = dateObj.toLocaleDateString("en-US", { weekday: 'short' });
        
        // Skip today and get mid-day values (around 12:00) to keep representation clean
        const currentDayStr = new Date().toLocaleDateString("en-US", { weekday: 'short' });
        if (dateString !== currentDayStr && !datesTracked.has(dateString)) {
            if (dateObj.getHours() >= 12 || dailyForecasts.length === 0) {
                dailyForecasts.push(item);
                datesTracked.add(dateString);
            }
        }
    });

    // Render 5 days
    dailyForecasts.slice(0, 5).forEach(item => {
        const date = new Date(item.dt * 1000);
        const day = date.toLocaleDateString("en-US", { weekday: 'short' });
        const temp = Math.round(item.main.temp);
        const desc = item.weather[0].description;
        const icon = item.weather[0].icon;
        
        container.innerHTML += `
            <div class="forecast-row">
                <span class="day">${day}</span>
                <div class="condition-info">
                    <img src="https://openweathermap.org/img/wn/${icon}.png" alt="${desc}">
                    <span class="status">${desc}</span>
                </div>
                <span class="temp-range">${temp}°C</span>
            </div>
        `;
    });

    // Populate hourly forecast next 24 hours
    const hourlyContainer = document.getElementById("hourly-forecast-container");
    hourlyContainer.innerHTML = "";
    
    data.list.slice(0, 8).forEach(item => {
        const date = new Date(item.dt * 1000);
        const time = date.toLocaleTimeString("en-US", { hour: 'numeric', minute: '2-digit', hour12: true });
        const temp = Math.round(item.main.temp);
        const icon = item.weather[0].icon;
        const desc = item.weather[0].main;
        
        hourlyContainer.innerHTML += `
            <div class="hourly-box">
                <span class="time">${time}</span>
                <img src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="${desc}">
                <span class="temp">${temp}°C</span>
            </div>
        `;
    });
}

// --- Weather SVGs & Particles Engine ---
function setWeatherTheme(condition, isNight, windSpeed) {
    const body = document.body;
    body.className = ""; // clear themes
    
    let themeClass = "default";
    let artSvg = "";
    
    // Choose theme background
    if (windSpeed >= 11) {
        themeClass = "stormy";
    } else {
        switch (condition) {
            case "Clear":
                themeClass = isNight ? "clear-night" : "clear-day";
                break;
            case "Clouds":
                themeClass = "clouds";
                break;
            case "Rain":
            case "Drizzle":
                themeClass = "rainy";
                break;
            case "Thunderstorm":
                themeClass = "stormy";
                break;
            case "Snow":
                themeClass = "snowy";
                break;
            case "Mist":
            case "Fog":
            case "Haze":
                themeClass = "foggy";
                break;
            default:
                themeClass = isNight ? "clear-night" : "default";
        }
    }
    
    body.classList.add(themeClass);
    
    // Dynamic Weather Art Generation (High Quality inline SVGs)
    if (condition === "Clear") {
        if (isNight) {
            artSvg = `<svg class="weather-svg animate-bounce" viewBox="0 0 100 100">
                <path d="M70,30 A25,25 0 1,1 30,70 A30,30 0 1,0 70,30" fill="#FFE082" filter="drop-shadow(0 0 12px rgba(255, 224, 130, 0.6))"/>
            </svg>`;
        } else {
            artSvg = `<svg class="weather-svg" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="22" fill="#FFB300" />
                <circle cx="50" cy="50" r="18" fill="#FDD835" />
                <path d="M50 10 L50 20 M50 80 L50 90 M10 50 L20 50 M80 50 L90 50 M22 22 L29 29 M71 71 L78 78 M22 78 L29 71 M71 22 L78 29" stroke="#FDD835" stroke-width="4" stroke-linecap="round">
                    <animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="20s" repeatCount="indefinite" />
                </path>
            </svg>`;
        }
    } else if (condition === "Clouds") {
        artSvg = `<svg class="weather-svg" viewBox="0 0 100 100">
            <path d="M30 65 A 15 15 0 0 1 40 38 A 20 20 0 0 1 72 40 A 15 15 0 0 1 75 65 Z" fill="#B0BEC5"/>
            <path d="M20 70 A 12 12 0 0 1 28 48 A 16 16 0 0 1 54 50 A 12 12 0 0 1 55 70 Z" fill="#ECEFF1" opacity="0.9"/>
        </svg>`;
    } else if (condition === "Rain" || condition === "Drizzle") {
        artSvg = `<svg class="weather-svg" viewBox="0 0 100 100">
            <path d="M30 55 A 15 15 0 0 1 40 28 A 20 20 0 0 1 72 30 A 15 15 0 0 1 75 55 Z" fill="#78909C"/>
            <path d="M35 65 L32 75 M50 65 L47 75 M65 65 L62 75" stroke="#4fc3f7" stroke-width="3" stroke-linecap="round"/>
        </svg>`;
    } else if (condition === "Thunderstorm") {
        artSvg = `<svg class="weather-svg" viewBox="0 0 100 100">
            <path d="M30 55 A 15 15 0 0 1 40 28 A 20 20 0 0 1 72 30 A 15 15 0 0 1 75 55 Z" fill="#37474F"/>
            <path d="M47 50 L42 62 L49 62 L44 76" stroke="#FFEB3B" stroke-width="4" stroke-linecap="round" fill="none"/>
        </svg>`;
    } else if (condition === "Snow") {
        artSvg = `<svg class="weather-svg" viewBox="0 0 100 100">
            <path d="M30 55 A 15 15 0 0 1 40 28 A 20 20 0 0 1 72 30 A 15 15 0 0 1 75 55 Z" fill="#90A4AE"/>
            <circle cx="35" cy="68" r="3" fill="white"/>
            <circle cx="50" cy="72" r="3.5" fill="white"/>
            <circle cx="65" cy="68" r="3" fill="white"/>
        </svg>`;
    } else {
        // Foggy/Mist
        artSvg = `<svg class="weather-svg" viewBox="0 0 100 100">
            <line x1="20" y1="40" x2="80" y2="40" stroke="#CFD8DC" stroke-width="5" stroke-linecap="round"/>
            <line x1="15" y1="52" x2="75" y2="52" stroke="#B0BEC5" stroke-width="5" stroke-linecap="round"/>
            <line x1="25" y1="64" x2="85" y2="64" stroke="#CFD8DC" stroke-width="5" stroke-linecap="round"/>
        </svg>`;
    }
    
    document.getElementById("current-art").innerHTML = artSvg;
    
    // Start weather particles
    generateWeatherParticles(condition, isNight);
}

function generateWeatherParticles(condition, isNight) {
    const overlay = document.getElementById("particle-overlay");
    overlay.innerHTML = ""; // clear active particles
    
    if (particleInterval) {
        clearInterval(particleInterval);
        particleInterval = null;
    }
    
    const count = 35; // standard densities
    
    if (condition === "Rain" || condition === "Drizzle" || condition === "Thunderstorm") {
        // Spawn initial raindrops
        for (let i = 0; i < count; i++) {
            createRainParticle(overlay);
        }
        
        // Loop dynamic raindrops
        particleInterval = setInterval(() => {
            createRainParticle(overlay);
        }, 150);
        
        // Lightning triggers if thunderstorm
        if (condition === "Thunderstorm") {
            triggerLightning();
        }
    } else if (condition === "Snow") {
        for (let i = 0; i < count; i++) {
            createSnowParticle(overlay);
        }
        
        particleInterval = setInterval(() => {
            createSnowParticle(overlay);
        }, 300);
    } else if (isNight) {
        // Sparkle stars
        for (let i = 0; i < 40; i++) {
            createStarParticle(overlay);
        }
    }
}

function createRainParticle(parent) {
    const drop = document.createElement("div");
    drop.className = "rain-drop";
    drop.style.left = `${Math.random() * 100}vw`;
    drop.style.animationDuration = `${0.6 + Math.random() * 0.5}s`;
    drop.style.opacity = Math.random();
    parent.appendChild(drop);
    
    // Remove after completion
    setTimeout(() => {
        drop.remove();
    }, 1500);
}

function createSnowParticle(parent) {
    const flake = document.createElement("div");
    flake.className = "snow-flake";
    flake.style.left = `${Math.random() * 100}vw`;
    const size = `${3 + Math.random() * 5}px`;
    flake.style.width = size;
    flake.style.height = size;
    flake.style.animationDuration = `${2 + Math.random() * 3}s`;
    parent.appendChild(flake);
    
    setTimeout(() => {
        flake.remove();
    }, 5000);
}

function createStarParticle(parent) {
    const star = document.createElement("div");
    star.className = "star";
    star.style.left = `${Math.random() * 100}vw`;
    star.style.top = `${Math.random() * 80}vh`;
    star.style.animationDelay = `${Math.random() * 2}s`;
    parent.appendChild(star);
}

function triggerLightning() {
    const lightning = document.getElementById("lightning-overlay");
    
    const strike = () => {
        if (!document.body.classList.contains("stormy")) return;
        
        lightning.classList.add("flash-active");
        setTimeout(() => {
            lightning.classList.remove("flash-active");
        }, 700);
        
        // Schedule next strike randomly between 6 to 14 seconds
        setTimeout(strike, 6000 + Math.random() * 8000);
    };
    
    setTimeout(strike, 4000);
}

// --- Chart.js Graph Rendering ---
function renderForecastChart(forecastData) {
    const ctx = document.getElementById("forecastChart").getContext("2d");
    
    // Extract hourly data labels (Next 36 hours for granular details)
    const labels = [];
    const temps = [];
    
    forecastData.list.slice(0, 12).forEach(item => {
        const date = new Date(item.dt * 1000);
        const label = date.toLocaleTimeString("en-US", { hour: 'numeric', hour12: true }) + 
                      ` (${date.toLocaleDateString("en-US", {weekday: 'short'})})`;
        labels.push(label);
        temps.push(Math.round(item.main.temp));
    });

    if (forecastChartInstance) {
        forecastChartInstance.destroy();
    }
    
    // Draw stylish gradient under line chart
    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, 'rgba(0, 242, 254, 0.4)');
    gradient.addColorStop(1, 'rgba(0, 242, 254, 0)');

    forecastChartInstance = new Chart(ctx, {
        type: "line",
        data: {
            labels: labels,
            datasets: [{
                label: "Temperature (°C)",
                data: temps,
                fill: true,
                backgroundColor: gradient,
                borderColor: "#00f2fe",
                borderWidth: 3,
                pointBackgroundColor: "#ffffff",
                pointBorderColor: "#0072ff",
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6,
                tension: 0.35
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(10, 10, 10, 0.8)',
                    titleFont: { family: 'Outfit', size: 13 },
                    bodyFont: { family: 'Outfit', size: 14, weight: 'bold' },
                    cornerRadius: 8,
                    displayColors: false,
                    padding: 12
                }
            },
            scales: {
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: 'rgba(255, 255, 255, 0.6)',
                        font: { family: 'Outfit', size: 10 }
                    }
                },
                y: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.08)'
                    },
                    ticks: {
                        color: 'rgba(255, 255, 255, 0.6)',
                        font: { family: 'Outfit', size: 11 },
                        callback: function(value) {
                            return value + "°C";
                        }
                    }
                }
            }
        }
    });
}
