# 🌦 SkyFlow | Premium Weather Dashboard

SkyFlow is a modern, responsive, and visually stunning Weather Forecast Web Application. Built from scratch using clean, semantic HTML5, vanilla CSS3, and modern ES6+ JavaScript, SkyFlow connects with the OpenWeather Map API to deliver real-time environmental metrics, weather forecasting, air quality indices, and weather trends inside an immersive glassmorphic interface.

This project was built as part of **Prodigy InfoTech Web Development Internship Task 05 (PRODIGY_WD_05)**.

---

## ✨ Features

*   🔍 **Dual Search Options**: Query any global city by search index or use the Geolocation API to auto-detect coordinates.
*   🌍 **Air Quality Index (AQI)**: Retrieves real-time local air pollution ratings mapped to descriptive, color-coded summaries.
*   🧭 **Dynamic Wind Direction Compass**: Incorporates a dashboard compass arrow that rotates dynamically to point in the direction of incoming wind streams.
*   📈 **Granular Weather Details**: Focuses on Feels Like temperature, humidity level (complete with fill gauges), atmospheric pressure, visibility distance, and local sunrise/sunset timings.
*   📅 **Hourly and 5-Day Forecasts**: Visualizes temperature and condition forecasts for the upcoming hours and days.
*   📊 **Interactive Weather Chart**: Employs `Chart.js` with responsive configurations, smooth curvature, and custom tooltip templates.
*   ❄️ **Dynamic Particle Atmosphere**: Spawns realistic, keyframe-animated particles (raindrops, sifting snow, drifting star constellations, and thunderstorm lightning strokes) mapped directly to current weather conditions.
*   🔒 **Secure API Key Management**: Features a Settings Modal allowing users to save and configure their personal OpenWeather API keys locally in `localStorage`, eliminating credentials leaks in public source code.

---

## 🛠 Tech Stack

*   **HTML5**: Semantic document layout.
*   **CSS3**: Custom HSL color gradients, CSS Flexbox/Grid systems, glassmorphism filters, keyframe weather particles.
*   **JavaScript (ES6+)**: Async/Await API fetching, location services, localStorage caching, DOM nodes creation.
*   **Chart.js**: Forecast trend data plotting.

---

## 🚀 Setup & Local Usage

Follow these simple steps to run this project locally on your machine:

1.  **Clone the Repository**:
    ```bash
    git clone https://github.com/mohit-cse/PRODIGY_WD_05.git
    cd PRODIGY_WD_05
    ```

2.  **Open index.html**:
    You can open `index.html` directly in any web browser. However, for a better development experience (specifically to allow Geolocation calls, which require a secure context or server origin in some browsers), it is recommended to run a simple HTTP server:
    *   **Python**:
        ```bash
        python -m http.server 8000
        ```
        Then visit `http://localhost:8000`.
    *   **Node.js (live-server)**:
        ```bash
        npx live-server
        ```

3.  **Configure API Key**:
    *   Click on the **Settings Cog Icon** in the top left of the dashboard.
    *   Get a free API key from [OpenWeatherMap](https://openweathermap.org/api).
    *   Paste it into the API key field and click **Save Configurations**.
    *   The app will automatically save your key locally in the browser and fetch up-to-date weather data.

---

## 🌐 Deployment to GitHub Pages

You can easily host this application for free using **GitHub Pages**:

1.  Create a public repository named `PRODIGY_WD_05` under your GitHub account (`mohit-cse`).
2.  Push these project files to your `main` branch.
3.  Go to **Settings** > **Pages** inside your GitHub repository dashboard.
4.  Under **Build and deployment**, select `Deploy from a branch` and set the source branch to `main` (folder `/root`).
5.  Click **Save**. Your site will be live at `https://mohit-cse.github.io/PRODIGY_WD_05/` within minutes!
