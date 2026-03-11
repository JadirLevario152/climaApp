// ============================================
// CONFIGURACIÓN DE LA API
// ============================================
const API_KEY = 'bd5e378503939ddaee76f12ad7a97608'; // Key pública temporal
const WEATHER_URL = 'https://api.openweathermap.org/data/2.5/weather';
const GEO_URL = 'https://api.openweathermap.org/geo/1.0/direct';

// Elementos del DOM
const cityInput = document.getElementById('cityInput');
const countrySelect = document.getElementById('countrySelect');
const searchBtn = document.getElementById('searchBtn');
const weatherCard = document.getElementById('weatherCard');

// ============================================
// FUNCIÓN PARA BUSCAR COORDENADAS POR NOMBRE
// ============================================
async function getCoordinates(city, countryCode) {
    try {
        // Construir query: ciudad + país (si se seleccionó)
        let query = city;
        if (countryCode) {
            query = `${city},${countryCode}`;
        }
        
        const url = `${GEO_URL}?q=${encodeURIComponent(query)}&limit=1&appid=${API_KEY}`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error('Error en la búsqueda de ubicación');
        }
        
        if (data.length === 0) {
            throw new Error('Ubicación no encontrada. Verifica el nombre de la ciudad.');
        }
        
        return {
            lat: data[0].lat,
            lon: data[0].lon,
            name: data[0].name,
            country: data[0].country,
            state: data[0].state || null
        };
    } catch (error) {
        throw new Error('Error al buscar coordenadas: ' + error.message);
    }
}

// ============================================
// FUNCIÓN PARA BUSCAR CLIMA POR COORDENADAS
// ============================================
async function getWeatherByCoords(lat, lon) {
    try {
        const url = `${WEATHER_URL}?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=es`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (!response.ok) {
            if (response.status === 401) {
                throw new Error('Error de autenticación. La API Key puede estar desactivada o tardar en activarse (hasta 24 horas).');
            } else if (response.status === 404) {
                throw new Error('Ciudad no encontrada');
            } else {
                throw new Error(data.message || 'Error al obtener datos del clima');
            }
        }
        
        return data;
    } catch (error) {
        throw error;
    }
}

// ============================================
// FUNCIÓN PRINCIPAL
// ============================================
async function getWeather() {
    const city = cityInput.value.trim();
    const countryCode = countrySelect.value;
    
    if (city === '') {
        alert('Por favor ingresa una ciudad');
        return;
    }
    
    // Mostrar estado de carga
    weatherCard.innerHTML = '<div class="spinner"></div>';
    
    try {
        // 1. Obtener coordenadas de la ciudad
        const location = await getCoordinates(city, countryCode);
        
        // 2. Obtener clima con esas coordenadas
        const weatherData = await getWeatherByCoords(location.lat, location.lon);
        
        // 3. Mostrar los datos
        displayWeather(weatherData, location);
        
    } catch (error) {
        weatherCard.innerHTML = `<p class="error-message">❌ ${error.message}</p>`;
        console.error('Error:', error);
    }
}

// ============================================
// FUNCIÓN PARA MOSTRAR EL CLIMA
// ============================================
function displayWeather(data, location) {
    const { main, weather, wind } = data;
    
    // Formatear datos
    const temperature = Math.round(main.temp);
    const feelsLike = Math.round(main.feels_like);
    const humidity = main.humidity;
    const description = weather[0].description;
    const iconCode = weather[0].icon;
    const windSpeed = wind.speed;
    const pressure = main.pressure;
    
    // Construir nombre mostrado (ciudad, estado si existe, país)
    let displayName = location.name;
    if (location.state) {
        displayName += `, ${location.state}`;
    }
    displayName += `, ${location.country}`;
    
    // Crear el HTML dinámico
    const weatherHTML = `
        <div class="weather-info">
            <h2 class="city-name">${displayName}</h2>
            
            <img 
                class="weather-icon" 
                src="https://openweathermap.org/img/wn/${iconCode}@4x.png" 
                alt="${description}"
            >
            
            <div class="temperature">${temperature}°C</div>
            <p class="weather-description">${description}</p>
            
            <div class="weather-details">
                <div class="detail-item">
                    <div class="detail-label">Sensación térmica</div>
                    <div class="detail-value">${feelsLike}°C</div>
                </div>
                
                <div class="detail-item">
                    <div class="detail-label">Humedad</div>
                    <div class="detail-value">${humidity}%</div>
                </div>
                
                <div class="detail-item">
                    <div class="detail-label">Viento</div>
                    <div class="detail-value">${windSpeed} m/s</div>
                </div>
                
                <div class="detail-item">
                    <div class="detail-label">Presión</div>
                    <div class="detail-value">${pressure} hPa</div>
                </div>
            </div>
        </div>
    `;
    
    weatherCard.innerHTML = weatherHTML;
    
    // Opcional: limpiar input después de búsqueda exitosa
    // cityInput.value = '';
    // countrySelect.value = '';
}

// ============================================
// EVENT LISTENERS
// ============================================
searchBtn.addEventListener('click', getWeather);

cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        getWeather();
    }
});

// ============================================
// FUNCIÓN OPCIONAL: GEOLOCALIZACIÓN
// ============================================
async function getWeatherByCurrentLocation() {
    if (!navigator.geolocation) {
        console.log('Geolocalización no soportada');
        return;
    }
    
    navigator.geolocation.getCurrentPosition(async (position) => {
        const { latitude, longitude } = position.coords;
        
        weatherCard.innerHTML = '<div class="spinner"></div>';
        
        try {
            // Obtener clima por coordenadas directamente
            const weatherData = await getWeatherByCoords(latitude, longitude);
            
            // Necesitamos obtener el nombre de la ciudad para mostrarlo
            const reverseGeoUrl = `https://api.openweathermap.org/geo/1.0/reverse?lat=${latitude}&lon=${longitude}&limit=1&appid=${API_KEY}`;
            const geoResponse = await fetch(reverseGeoUrl);
            const geoData = await geoResponse.json();
            
            const location = {
                name: geoData[0]?.name || 'Ubicación actual',
                country: geoData[0]?.country || '',
                state: geoData[0]?.state || null
            };
            
            displayWeather(weatherData, location);
            
        } catch (error) {
            weatherCard.innerHTML = `<p class="error-message">❌ ${error.message}</p>`;
        }
    });
}

window.addEventListener('load', getWeatherByCurrentLocation);