const apiKey = "1ad4bb5097e33f02772861e76a016b8f";
let isMuted = false;
let unit = "metric";
let currentWeatherLayer = null;
let weatherLayers = {};

window.onload = function () {
  document.getElementById("muteToggle").addEventListener("click", () => {
    isMuted = !isMuted;
    document.getElementById("muteToggle").textContent = isMuted ? "🔇 Sound Off" : "🔊 Sound On";
  });

  document.querySelectorAll('input[name="unit"]').forEach(radio => {
    radio.addEventListener("change", () => {
      unit = document.querySelector('input[name="unit"]:checked').value;
      const city = document.getElementById('cityInput').value.trim();
      if (city) getWeather();
    });
  });
};

function getWeather() {
  const city = document.getElementById('cityInput').value.trim();
  if (!city) return alert("Please enter a city");

  const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=${unit}`;
  fetchWeather(url, true);
}

// **FIXED FUNCTION NAME HERE**
function useMyLocation() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=${unit}`;
        fetchWeather(url, true, lat, lon);
      },
      () => alert("Could not get location")
    );
  } else {
    alert("Geolocation not supported");
  }
}

function fetchWeather(url, fetchExtras = true, lat = null, lon = null) {
  fetch(url)
    .then(res => res.json())
    .then(data => {
      if (data.cod !== 200) {
        alert(`Error: ${data.message}`);
        return;
      }
      const condition = data.weather[0].main;

      document.getElementById("location").textContent = `${data.name}, ${data.sys.country}`;
      document.getElementById("temperature").textContent = `${Math.round(data.main.temp)}°${unit === "metric" ? "C" : "F"}`;
      document.getElementById("condition").textContent = `${getWeatherIcon(condition)} ${condition}`;
      document.getElementById("wind").textContent = `Wind: ${data.wind.speed} ${unit === "metric" ? "km/h" : "mph"}`;
      document.getElementById("humidity").textContent = `Humidity: ${data.main.humidity}%`;
      document.getElementById("sunrise").textContent = `Sunrise: ${new Date(data.sys.sunrise * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      document.getElementById("sunset").textContent = `Sunset: ${new Date(data.sys.sunset * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      document.getElementById("uv").textContent = `UV Index: --`;
      document.getElementById("moon").textContent = `Moon Phase: --`;
      document.getElementById("aqi").textContent = `Air Quality: --`;
      document.getElementById("forecast").innerHTML = `Loading forecast...`;

      setBackgroundVideo(condition);
      updateTimeLabel();
      playWeatherAlert(condition);

      if (!lat || !lon) {
        lat = data.coord.lat;
        lon = data.coord.lon;
      }

      if (lat && lon) {
        initWeatherMap(lat, lon);
      }

      if (fetchExtras) {
        getUV(lat, lon);
        getForecast(lat, lon);
        getAQI(lat, lon);
      }
    })
    .catch(() => alert("Weather data not found"));
}

function getUV(lat, lon) {
  const uvUrl = `https://api.openweathermap.org/data/2.5/uvi?lat=${lat}&lon=${lon}&appid=${apiKey}`;
  fetch(uvUrl)
    .then(res => res.json())
    .then(data => {
      document.getElementById("uv").textContent = `UV Index: ${data.value}`;
    })
    .catch(() => {
      document.getElementById("uv").textContent = `UV Index: --`;
    });
}

function getForecast(lat, lon) {
  const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=${unit}`;
  fetch(forecastUrl)
    .then(res => res.json())
    .then(data => {
      const forecastHTML = data.list.slice(0, 5).map(item => {
        const date = new Date(item.dt * 1000);
        return `<p>${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}: ${Math.round(item.main.temp)}°${unit === "metric" ? "C" : "F"} - ${item.weather[0].main}</p>`;
      }).join("");
      document.getElementById("forecast").innerHTML = forecastHTML;
    })
    .catch(() => {
      document.getElementById("forecast").innerHTML = `Forecast unavailable`;
    });
}

function getAQI(lat, lon) {
  const aqiUrl = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${apiKey}`;
  fetch(aqiUrl)
    .then(res => res.json())
    .then(data => {
      const aqi = data.list[0].main.aqi;
      const levels = ["Good", "Fair", "Moderate", "Poor", "Very Poor"];
      document.getElementById("aqi").textContent = `Air Quality: ${levels[aqi - 1]}`;
    })
    .catch(() => {
      document.getElementById("aqi").textContent = `Air Quality: --`;
    });
}

function getWeatherIcon(condition) {
  const map = {
    Clear: "☀️",
    Clouds: "☁️",
    Rain: "🌧️",
    Snow: "❄️",
    Thunderstorm: "⛈️",
    Mist: "🌫️",
    Haze: "🌫️",
    Fog: "🌫️",
    Drizzle: "🌦️"
  };
  return map[condition] || "❔";
}

function setBackgroundVideo(condition) {
  const videoMap = {
    Clear: "clear.mp4",
    Clouds: "clouds.mp4",
    Rain: "rain.mp4",
    Snow: "snow.mp4",
    Mist: "mist.mp4",
    Fog: "mist.mp4",
    Thunderstorm: "thunderstorm.mp4",
    Drizzle: "rain.mp4",
    Haze: "mist.mp4"
  };
  const fileName = videoMap[condition] || "default.mp4";
  const video = document.getElementById("bg-video");
  const source = document.getElementById("videoSource");
  source.setAttribute("src", fileName);
  video.load();
  video.play();
}

function updateTimeLabel() {
  const now = new Date();
  const hour = now.getHours();
  let label;
  if (hour >= 5 && hour < 12) label = "🌅 Morning";
  else if (hour >= 12 && hour < 17) label = "🌞 Afternoon";
  else if (hour >= 17 && hour < 20) label = "🌇 Evening";
  else label = "🌙 Night";
  document.getElementById("timeLabel").textContent = label;
}

function playWeatherAlert(condition) {
  const severe = ["Rain", "Thunderstorm", "Drizzle" , "Clouds"];
  if (severe.includes(condition) && !isMuted) {
    const sound = document.getElementById("alertSound");
    sound.currentTime = 0;
    sound.play();
  }
}

function initWeatherMap(lat, lon) {
  if (window.weatherMapInstance) {
    window.weatherMapInstance.remove();
  }

  const map = L.map('weatherMap').setView([lat, lon], 7);
  window.weatherMapInstance = map;

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  L.marker([lat, lon]).addTo(map).bindPopup("📍 You are here").openPopup();

  weatherLayers = {
    clouds: L.tileLayer(`https://tile.openweathermap.org/map/clouds_new/{z}/{x}/{y}.png?appid=${apiKey}`, { opacity: 0.6 }),
    precipitation: L.tileLayer(`https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=${apiKey}`, { opacity: 0.6 }),
    wind: L.tileLayer(`https://tile.openweathermap.org/map/wind_new/{z}/{x}/{y}.png?appid=${apiKey}`, { opacity: 0.6 }),
    temp: L.tileLayer(`https://tile.openweathermap.org/map/temp_new/{z}/{x}/{y}.png?appid=${apiKey}`, { opacity: 0.6 }),
    humidity: L.tileLayer(`https://tile.openweathermap.org/map/humidity_new/{z}/{x}/{y}.png?appid=${apiKey}`, { opacity: 0.6 })
  };
}

function setMapLayer(type) {
  if (!window.weatherMapInstance || !weatherLayers[type]) return;

  const buttons = document.querySelectorAll('.map-controls button');
  buttons.forEach(btn => btn.classList.remove('active-layer'));

  if (currentWeatherLayer === weatherLayers[type]) {
    window.weatherMapInstance.removeLayer(currentWeatherLayer);
    currentWeatherLayer = null;
    return;
  }

  if (currentWeatherLayer) {
    window.weatherMapInstance.removeLayer(currentWeatherLayer);
  }

  currentWeatherLayer = weatherLayers[type];
  window.weatherMapInstance.addLayer(currentWeatherLayer);

  const activeButton = document.querySelector(`.map-controls button[onclick*="${type}"]`);
  if (activeButton) activeButton.classList.add('active-layer');
}

const cityInput = document.getElementById("cityInput");
const suggestions = document.getElementById("suggestions");

cityInput.addEventListener("input", () => {
  const query = cityInput.value.trim();
  if (query.length < 2) {
    suggestions.innerHTML = "";
    return;
  }
  fetchCitySuggestions(query);
});

function fetchCitySuggestions(query) {
  const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(query)}&limit=5&appid=${apiKey}`;
  fetch(url)
    .then(res => res.json())
    .then(data => {
      suggestions.innerHTML = "";
      if (data.length === 0) {
        const li = document.createElement("li");
        li.textContent = "No results found.";
        li.style.color = "#ccc";
        suggestions.appendChild(li);
        return;
      }
      data.forEach(item => {
        const li = document.createElement("li");

        // Highlight matched text
        const regex = new RegExp(`(${query})`, "i");
        const cityName = item.name.replace(regex, `<span class="highlight">$1</span>`);

        li.innerHTML = `
          <img src="https://flagcdn.com/24x18/${item.country.toLowerCase()}.png" onerror="this.style.display='none'">
          ${cityName}, ${item.country}
          <span style="margin-left:auto; opacity:0.6; font-size:0.75rem;">[${item.lat.toFixed(2)}, ${item.lon.toFixed(2)}]</span>
        `;

        li.addEventListener("click", () => {
          cityInput.value = `${item.name}`;
          suggestions.innerHTML = "";
          getWeather();
        });

        suggestions.appendChild(li);
      });
    })
    .catch(err => {
      console.error(err);
      suggestions.innerHTML = "";
    });
}