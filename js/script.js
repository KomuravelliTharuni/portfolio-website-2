const themeToggle = document.querySelector('.theme-toggle');

function setTheme(theme) {
  document.body.setAttribute('data-theme', theme);
  localStorage.setItem('site-theme', theme);
  if (themeToggle) {
    themeToggle.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
    themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }
}

function initTheme() {
  const savedTheme = localStorage.getItem('site-theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  setTheme(savedTheme || (prefersDark ? 'dark' : 'light'));
}

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const currentTheme = document.body.getAttribute('data-theme');
    setTheme(currentTheme === 'dark' ? 'light' : 'dark');
  });
}

initTheme();

const weatherForm = document.getElementById('weatherForm');
const weatherInput = document.getElementById('cityInput');
const weatherStatus = document.getElementById('weatherStatus');
const weatherResult = document.getElementById('weatherResult');
const weatherLocation = document.getElementById('weatherLocation');
const weatherDescription = document.getElementById('weatherDescription');
const weatherTemperature = document.getElementById('weatherTemperature');
const weatherHumidity = document.getElementById('weatherHumidity');
const weatherWind = document.getElementById('weatherWind');
const weatherUpdated = document.getElementById('weatherUpdated');

const WEATHER_GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API_URL = 'https://api.open-meteo.com/v1/forecast';

function formatLocalTime(timeString) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: 'numeric',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(timeString));
  } catch (error) {
    return timeString;
  }
}

function weatherCodeToDescription(code) {
  const map = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    56: 'Light freezing drizzle',
    57: 'Dense freezing drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    66: 'Light freezing rain',
    67: 'Heavy freezing rain',
    71: 'Slight snow fall',
    73: 'Moderate snow fall',
    75: 'Heavy snow fall',
    77: 'Snow grains',
    80: 'Slight rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    85: 'Slight snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with slight hail',
    99: 'Thunderstorm with heavy hail',
  };
  return map[code] || 'Unknown conditions';
}

function showWeatherMessage(message) {
  if (weatherStatus) {
    weatherStatus.textContent = message;
  }
  if (weatherResult) {
    weatherResult.hidden = true;
  }
}

function showWeatherResult(result) {
  if (!weatherResult) {
    return;
  }

  weatherLocation.textContent = `${result.name}, ${result.country}`;
  weatherDescription.textContent = weatherCodeToDescription(result.weatherCode);
  weatherTemperature.textContent = `${result.temperature.toFixed(1)}°C`;
  weatherHumidity.textContent = result.humidity != null ? `${result.humidity}%` : 'N/A';
  weatherWind.textContent = `${result.windSpeed.toFixed(1)} m/s`;
  weatherUpdated.textContent = formatLocalTime(result.time);
  weatherStatus.textContent = '';
  weatherResult.hidden = false;
}

function getHumidityForTime(hourly, currentTime) {
  if (!hourly || !Array.isArray(hourly.time)) {
    return null;
  }

  const index = hourly.time.indexOf(currentTime);
  return index !== -1 && Array.isArray(hourly.relativehumidity_2m)
    ? hourly.relativehumidity_2m[index]
    : null;
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Network response was not ok (${response.status})`);
  }
  return response.json();
}

async function fetchWeather(city) {
  if (!city) {
    showWeatherMessage('Please enter a city name.');
    return;
  }

  showWeatherMessage('Looking up city and weather…');
  try {
    const geoUrl = `${WEATHER_GEOCODE_URL}?name=${encodeURIComponent(city)}&count=5&language=en&format=json`;
    const geoData = await fetchJson(geoUrl);
    if (!geoData.results || geoData.results.length === 0) {
      showWeatherMessage('City not found. Please try another search.');
      return;
    }

    const place = geoData.results[0];
    const forecastUrl = `${WEATHER_API_URL}?latitude=${place.latitude}&longitude=${place.longitude}&current_weather=true&hourly=relativehumidity_2m&timezone=auto`;
    const forecastData = await fetchJson(forecastUrl);
    if (!forecastData.current_weather) {
      showWeatherMessage('Weather data is unavailable for this location.');
      return;
    }

    const humidity = getHumidityForTime(forecastData.hourly, forecastData.current_weather.time);
    showWeatherResult({
      name: place.name,
      country: place.country || place.admin1 || 'Unknown',
      temperature: forecastData.current_weather.temperature,
      windSpeed: forecastData.current_weather.windspeed,
      weatherCode: forecastData.current_weather.weathercode,
      time: forecastData.current_weather.time,
      humidity,
    });
  } catch (error) {
    showWeatherMessage('Unable to load weather. Check your connection and try again.');
    console.error('Weather request failed:', error);
  }
}

if (weatherForm && weatherInput && weatherStatus && weatherResult) {
  weatherForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    await fetchWeather(weatherInput.value.trim());
  });
}

