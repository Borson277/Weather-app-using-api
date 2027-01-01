
/* ==========================================
   ATMOS WEATHER DASHBOARD
   Built by Borson
   API: Open-Meteo
========================================== */


/* ==========================================
   1. SELECT HTML ELEMENTS
========================================== */

const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const searchButton = document.getElementById("search-button");

const statusText = document.getElementById("status");
const locationButton = document.getElementById("location-button");
const unitToggle = document.getElementById("unit-toggle");

const recentList = document.getElementById("recent-list");

document.getElementById("year").textContent =
    new Date().getFullYear();


/* ==========================================
   2. APPLICATION STATE
========================================== */

let weatherBundle = null;

let currentUnit = "C";

let currentLocationName = "Rajshahi";

const STORAGE_KEY = "atmos-recent-searches";


/* ==========================================
   3. WEATHER CODE INFORMATION
========================================== */

function getWeatherInfo(code, isDay = 1) {

    const weatherTypes = {

        0: {
            text: "Clear Sky",
            icon: isDay ? "☀️" : "🌙"
        },

        1: {
            text: "Mainly Clear",
            icon: isDay ? "🌤️" : "🌙"
        },

        2: {
            text: "Partly Cloudy",
            icon: "⛅"
        },

        3: {
            text: "Overcast",
            icon: "☁️"
        },

        45: {
            text: "Fog",
            icon: "🌫️"
        },

        48: {
            text: "Depositing Rime Fog",
            icon: "🌫️"
        },

        51: {
            text: "Light Drizzle",
            icon: "🌦️"
        },

        53: {
            text: "Moderate Drizzle",
            icon: "🌧️"
        },

        55: {
            text: "Heavy Drizzle",
            icon: "🌧️"
        },

        56: {
            text: "Freezing Drizzle",
            icon: "🌧️"
        },

        57: {
            text: "Freezing Drizzle",
            icon: "🌧️"
        },

        61: {
            text: "Light Rain",
            icon: "🌧️"
        },

        63: {
            text: "Moderate Rain",
            icon: "🌧️"
        },

        65: {
            text: "Heavy Rain",
            icon: "🌧️"
        },

        66: {
            text: "Freezing Rain",
            icon: "🌧️"
        },

        67: {
            text: "Heavy Freezing Rain",
            icon: "🌧️"
        },

        71: {
            text: "Light Snow",
            icon: "🌨️"
        },

        73: {
            text: "Moderate Snow",
            icon: "❄️"
        },

        75: {
            text: "Heavy Snow",
            icon: "❄️"
        },

        77: {
            text: "Snow Grains",
            icon: "❄️"
        },

        80: {
            text: "Rain Showers",
            icon: "🌦️"
        },

        81: {
            text: "Moderate Rain Showers",
            icon: "🌧️"
        },

        82: {
            text: "Heavy Rain Showers",
            icon: "⛈️"
        },

        85: {
            text: "Snow Showers",
            icon: "🌨️"
        },

        86: {
            text: "Heavy Snow Showers",
            icon: "❄️"
        },

        95: {
            text: "Thunderstorm",
            icon: "⛈️"
        },

        96: {
            text: "Thunderstorm with Hail",
            icon: "⛈️"
        },

        99: {
            text: "Thunderstorm with Hail",
            icon: "⛈️"
        }

    };

    return weatherTypes[code] || {
        text: "Unknown Weather",
        icon: "🌤️"
    };

}


/* ==========================================
   4. TEMPERATURE CONVERSION
========================================== */

function formatTemperature(value) {

    if (currentUnit === "F") {

        value = (value * 9 / 5) + 32;

    }

    return Math.round(value) + "°";

}


/* ==========================================
   5. DATE AND TIME FORMATTING
========================================== */

function formatHour(time) {

    return new Date(time).toLocaleTimeString(
        "en-US",
        {
            hour: "numeric",
            hour12: true
        }
    );

}


function formatDay(date, index) {

    if (index === 0) {
        return "Today";
    }

    return new Date(date + "T12:00:00").toLocaleDateString(
        "en-US",
        {
            weekday: "short"
        }
    );

}


function formatClock(time) {

    return new Date(time).toLocaleTimeString(
        "en-US",
        {
            hour: "numeric",
            minute: "2-digit",
            hour12: true
        }
    );

}


/* ==========================================
   6. SAVE RECENT SEARCHES
========================================== */

function getRecentSearches() {

    try {

        const saved = localStorage.getItem(STORAGE_KEY);

        return saved ? JSON.parse(saved) : [];

    } catch (error) {

        console.log("Could not load search history:", error);

        return [];

    }

}


function saveRecentSearch(city) {

    let searches = getRecentSearches();

    searches = searches.filter(function(item) {

        return item.toLowerCase() !== city.toLowerCase();

    });

    searches.unshift(city);

    searches = searches.slice(0, 5);

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(searches)
    );

    renderRecentSearches();

}


function renderRecentSearches() {

    recentList.innerHTML = "";

    getRecentSearches().forEach(function(city) {

        const button = document.createElement("button");

        button.className = "recent-city";

        button.textContent = city;

        button.type = "button";

        button.addEventListener("click", function() {

            cityInput.value = city;

            searchWeather(city);

        });

        recentList.appendChild(button);

    });

}


/* ==========================================
   7. GET CITY COORDINATES
========================================== */

async function findCity(city) {

    const url = new URL(
        "https://geocoding-api.open-meteo.com/v1/search"
    );

    url.search = new URLSearchParams({

        name: city,
        count: "1",
        language: "en",
        format: "json"

    }).toString();


    const response = await fetch(url);

    if (!response.ok) {

        throw new Error("Unable to search for this city.");

    }


    const data = await response.json();


    if (!data.results || data.results.length === 0) {

        throw new Error(
            "City not found. Please check the spelling."
        );

    }


    return data.results[0];

}


/* ==========================================
   8. GET WEATHER DATA
========================================== */

async function getWeatherData(latitude, longitude) {

    const url = new URL(
        "https://api.open-meteo.com/v1/forecast"
    );


    url.search = new URLSearchParams({

        latitude: String(latitude),

        longitude: String(longitude),

        current: [
            "temperature_2m",
            "relative_humidity_2m",
            "apparent_temperature",
            "is_day",
            "precipitation",
            "weather_code",
            "wind_speed_10m"
        ].join(","),

        hourly: [
            "temperature_2m",
            "precipitation_probability",
            "weather_code"
        ].join(","),

        daily: [
            "weather_code",
            "temperature_2m_max",
            "temperature_2m_min",
            "precipitation_probability_max",
            "sunrise",
            "sunset",
            "uv_index_max"
        ].join(","),

        forecast_days: "7",

        timezone: "auto",

        temperature_unit: "celsius",

        wind_speed_unit: "kmh"

    }).toString();


    const response = await fetch(url);


    if (!response.ok) {

        throw new Error("Unable to get weather information.");

    }


    return await response.json();

}


/* ==========================================
   9. GET AIR QUALITY DATA
========================================== */

async function getAirQuality(latitude, longitude) {

    const url = new URL(
        "https://air-quality-api.open-meteo.com/v1/air-quality"
    );


    url.search = new URLSearchParams({

        latitude: String(latitude),

        longitude: String(longitude),

        current: "us_aqi,pm2_5,pm10",

        timezone: "auto"

    }).toString();


    const response = await fetch(url);


    if (!response.ok) {

        throw new Error("Air quality information unavailable.");

    }


    return await response.json();

}


/* ==========================================
   10. MAIN WEATHER SEARCH
========================================== */

async function searchWeather(city) {

    const cleanCity = city.trim();

    if (!cleanCity) {

        statusText.textContent = "Please enter a city name.";

        return;

    }


    searchButton.disabled = true;

    statusText.textContent = "Searching for " + cleanCity + "...";


    try {

        // Find coordinates

        const place = await findCity(cleanCity);


        // Get weather and air quality together

        const results = await Promise.allSettled([

            getWeatherData(place.latitude, place.longitude),

            getAirQuality(place.latitude, place.longitude)

        ]);


        if (results[0].status !== "fulfilled") {

            throw results[0].reason;

        }


        weatherBundle = {

            place: place,

            weather: results[0].value,

            air: results[1].status === "fulfilled"
                ? results[1].value
                : null

        };


        currentLocationName = place.name;


        renderDashboard();


        saveRecentSearch(place.name);


        statusText.textContent =
            "Weather updated successfully for " + place.name + ".";


    } catch (error) {

        statusText.textContent = error.message;

        console.error("Weather error:", error);

    } finally {

        searchButton.disabled = false;

    }

}


/* ==========================================
   11. DISPLAY CURRENT WEATHER
========================================== */

function renderCurrentWeather() {

    const weather = weatherBundle.weather;

    const current = weather.current;

    const daily = weather.daily;

    const info = getWeatherInfo(
        current.weather_code,
        current.is_day
    );


    document.getElementById("city-name").textContent =
        weatherBundle.place.name;


    document.getElementById("country-name").textContent =
        [
            weatherBundle.place.admin1,
            weatherBundle.place.country
        ].filter(Boolean).join(", ");


    document.getElementById("current-temp").textContent =
        formatTemperature(current.temperature_2m);


    document.getElementById("feels-like").textContent =
        formatTemperature(current.apparent_temperature);


    document.getElementById("weather-description").textContent =
        info.text;


    document.getElementById("weather-icon").textContent =
        info.icon;


    document.getElementById("today-high").textContent =
        formatTemperature(daily.temperature_2m_max[0]);


    document.getElementById("today-low").textContent =
        formatTemperature(daily.temperature_2m_min[0]);


    document.getElementById("rain-chance").textContent =
        (daily.precipitation_probability_max?.[0] ?? 0) + "%";


    document.getElementById("current-date").textContent =
        new Date().toLocaleDateString(
            "en-US",
            {
                weekday: "long",
                month: "short",
                day: "numeric"
            }
        );

}


/* ==========================================
   12. DISPLAY HOURLY FORECAST
========================================== */

function renderHourlyForecast() {

    const hourly = weatherBundle.weather.hourly;

    const currentTime = weatherBundle.weather.current.time;

    const container = document.getElementById(
        "hourly-forecast"
    );


    container.innerHTML = "";


    // Find the current hour in the local forecast data

    let startIndex = hourly.time.findIndex(function(time) {

        return time >= currentTime;

    });


    if (startIndex < 0) {
        startIndex = 0;
    }


    const nextHours = hourly.time.slice(
        startIndex,
        startIndex + 8
    );


    nextHours.forEach(function(time, position) {

        const index = startIndex + position;

        const info = getWeatherInfo(
            hourly.weather_code[index]
        );


        const item = document.createElement("div");

        item.className = "hour-item";


        item.innerHTML = `

            <p class="hour-time">
                ${position === 0 ? "Now" : formatHour(time)}
            </p>

            <div class="hour-icon">
                ${info.icon}
            </div>

            <p class="hour-temp">
                ${formatTemperature(hourly.temperature_2m[index])}
            </p>

            <p class="hour-rain">
                ${hourly.precipitation_probability[index] ?? 0}% rain
            </p>

        `;


        container.appendChild(item);

    });

}


/* ==========================================
   13. DISPLAY 7-DAY FORECAST
========================================== */

function renderWeeklyForecast() {

    const daily = weatherBundle.weather.daily;

    const container = document.getElementById(
        "weekly-forecast"
    );


    container.innerHTML = "";


    daily.time.forEach(function(date, index) {

        const info = getWeatherInfo(
            daily.weather_code[index]
        );


        const row = document.createElement("div");

        row.className = "day-row";


        row.innerHTML = `

            <p class="day-name">
                ${formatDay(date, index)}
            </p>

            <div class="day-condition">

                <span class="day-icon">
                    ${info.icon}
                </span>

                <span>
                    ${info.text}
                </span>

            </div>

            <p class="day-rain">
                💧 ${daily.precipitation_probability_max[index] ?? 0}%
            </p>

            <div class="day-temperatures">

                <span class="day-high">
                    ${formatTemperature(daily.temperature_2m_max[index])}
                </span>

                <span class="day-low">
                    ${formatTemperature(daily.temperature_2m_min[index])}
                </span>

            </div>

        `;


        container.appendChild(row);

    });

}


/* ==========================================
   14. DISPLAY WEATHER DETAILS
========================================== */

function renderWeatherDetails() {

    const weather = weatherBundle.weather;

    const current = weather.current;

    const daily = weather.daily;


    document.getElementById("humidity").textContent =
        current.relative_humidity_2m + "%";


    document.getElementById("wind-speed").textContent =
        weather.current_units.wind_speed_10m === "km/h"
            ? current.wind_speed_10m + " km/h"
            : current.wind_speed_10m + " " +
                weather.current_units.wind_speed_10m;


    const uv = daily.uv_index_max[0];

    document.getElementById("uv-index").textContent =
        uv.toFixed(1);


    let uvText = "Low UV exposure";

    if (uv >= 3 && uv < 6) {
        uvText = "Moderate UV exposure";
    } else if (uv >= 6 && uv < 8) {
        uvText = "High UV exposure";
    } else if (uv >= 8 && uv < 11) {
        uvText = "Very high UV exposure";
    } else if (uv >= 11) {
        uvText = "Extreme UV exposure";
    }

    document.getElementById("uv-description").textContent =
        uvText;


    document.getElementById("sunrise").textContent =
        formatClock(daily.sunrise[0]);


    document.getElementById("sunset").textContent =
        formatClock(daily.sunset[0]);


    document.getElementById("precipitation").textContent =
        current.precipitation + " mm";

}


/* ==========================================
   15. DISPLAY AIR QUALITY
========================================== */

function renderAirQuality() {

    const air = weatherBundle.air;

    const valueElement = document.getElementById("aqi-value");

    const labelElement = document.getElementById("aqi-label");

    const messageElement = document.getElementById("aqi-message");

    const progressElement = document.getElementById("aqi-progress");


    if (!air || !air.current ||
        air.current.us_aqi == null) {

        valueElement.textContent = "--";

        labelElement.textContent = "Unavailable";

        messageElement.textContent =
            "Air quality information is currently unavailable.";

        progressElement.style.width = "0%";

        return;

    }


    const aqi = Math.round(air.current.us_aqi);

    valueElement.textContent = aqi;


    let label = "Good";

    let message = "Air quality is satisfactory.";

    if (aqi <= 50) {

        label = "Good";

        message = "Air quality is generally healthy.";

    } else if (aqi <= 100) {

        label = "Moderate";

        message = "Acceptable air quality for most people.";

    } else if (aqi <= 150) {

        label = "Unhealthy for Sensitive Groups";

        message = "Sensitive people may experience health effects.";

    } else if (aqi <= 200) {

        label = "Unhealthy";

        message = "Some people may experience health effects.";

    } else if (aqi <= 300) {

        label = "Very Unhealthy";

        message = "Health alert: everyone may experience effects.";

    } else {

        label = "Hazardous";

        message = "Health warning: reduce outdoor exposure.";

    }


    labelElement.textContent = label;

    messageElement.textContent = message;


    progressElement.style.width =
        Math.min((aqi / 300) * 100, 100) + "%";

}


/* ==========================================
   16. RENDER COMPLETE DASHBOARD
========================================== */

function renderDashboard() {

    if (!weatherBundle) {
        return;
    }


    renderCurrentWeather();

    renderHourlyForecast();

    renderWeeklyForecast();

    renderWeatherDetails();

    renderAirQuality();

}


/* ==========================================
   17. CELSIUS / FAHRENHEIT SWITCH
========================================== */

unitToggle.addEventListener("click", function() {

    currentUnit = currentUnit === "C" ? "F" : "C";

    unitToggle.textContent = "°" + currentUnit;


    if (weatherBundle) {

        renderDashboard();

    }

});


/* ==========================================
   18. SEARCH FORM
========================================== */

searchForm.addEventListener("submit", function(event) {

    event.preventDefault();

    searchWeather(cityInput.value);

});


/* ==========================================
   19. GET MY LOCATION
========================================== */

locationButton.addEventListener("click", function() {

    if (!navigator.geolocation) {

        statusText.textContent =
            "Geolocation is not supported by this browser.";

        return;

    }


    statusText.textContent =
        "Requesting your location permission...";


    locationButton.disabled = true;


    navigator.geolocation.getCurrentPosition(

        async function(position) {

            try {

                const latitude = position.coords.latitude;

                const longitude = position.coords.longitude;


                statusText.textContent =
                    "Getting weather for your location...";


                const results = await Promise.allSettled([

                    getWeatherData(latitude, longitude),

                    getAirQuality(latitude, longitude)

                ]);


                if (results[0].status !== "fulfilled") {

                    throw results[0].reason;

                }


                weatherBundle = {

                    place: {
                        name: "Your Location",
                        admin1: "",
                        country: ""
                    },

                    weather: results[0].value,

                    air: results[1].status === "fulfilled"
                        ? results[1].value
                        : null

                };


                cityInput.value = "";

                currentLocationName = "Your Location";


                renderDashboard();


                statusText.textContent =
                    "Your local weather was loaded successfully.";


            } catch (error) {

                statusText.textContent = error.message;

                console.error(error);

            } finally {

                locationButton.disabled = false;

            }

        },


        function(error) {

            let message = "Unable to access your location.";

            if (error.code === 1) {
                message = "Location permission was denied.";
            } else if (error.code === 2) {
                message = "Your location is unavailable.";
            } else if (error.code === 3) {
                message = "Location request timed out.";
            }

            statusText.textContent = message;

            locationButton.disabled = false;

        },

        {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 300000
        }

    );

});


/* ==========================================
   20. INITIALIZE APPLICATION
========================================== */

renderRecentSearches();

searchWeather("Rajshahi");
