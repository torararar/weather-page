// ── 時計 ──
function pad(n) {
    return String(n).padStart(2, '0');
}

function updateClock() {
    const now = new Date();
    document.getElementById('clock-h').textContent = pad(now.getHours());
    document.getElementById('clock-m').textContent = pad(now.getMinutes());
    document.getElementById('clock-s').textContent = pad(now.getSeconds());
    document.getElementById('date').textContent = now.toLocaleDateString('ja-JP', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'long'
    });
}

updateClock();
setInterval(updateClock, 1000);

// ── マグニチュード色分け ──
function magClass(m) {
    if (m < 3.0) return 'mag-low';
    if (m < 5.0) return 'mag-mid';
    if (m < 6.0) return 'mag-high';
    return 'mag-severe';
}

// ── 震度ラベル・色分け ──
// P2PQuake / JMA の scale値: 10,20,30,40,45,50,55,60,70
function scaleInfo(s) {
    const map = {
        10: { label: '震度1', cls: 'scale-1' },
        20: { label: '震度2', cls: 'scale-2' },
        30: { label: '震度3', cls: 'scale-3' },
        40: { label: '震度4', cls: 'scale-4' },
        45: { label: '震度5弱', cls: 'scale-5l' },
        50: { label: '震度5強', cls: 'scale-5u' },
        55: { label: '震度6弱', cls: 'scale-6l' },
        60: { label: '震度6強', cls: 'scale-6u' },
        70: { label: '震度7',  cls: 'scale-7'  },
    };
    return map[parseInt(s)] || { label: `震度${s}`, cls: 'scale-1' };
}

// ── 地震データ取得 (earthquake.php) ──
async function loadEarthquake() {
    try {
        const res  = await fetch('earthquake.php');
        const data = await res.json();

        // EEW
        const eewCard = document.getElementById('eew-card');
        const eewEl   = document.getElementById('eew');
        if (data.eew) {
            eewEl.className = 'eew-content active';
            eewEl.textContent = `${data.eew.hypocenter}　最大震度: ${data.eew.maxScale}`;
            eewCard.classList.add('active');
            eewCard.removeAttribute('hidden');
        } else {
            eewCard.setAttribute('hidden', '');
            eewCard.classList.remove('active');
        }

        // 最近の地震
        const list = document.getElementById('earthquake-list');
        list.innerHTML = '';

        if (data.recent && data.recent.length > 0) {
            data.recent.forEach((eq, i) => {
                const li = document.createElement('li');
                li.className = 'earthquake-item';
                li.style.animationDelay = `${i * 60}ms`;
                const si = scaleInfo(eq.scale);
                li.innerHTML = `
                    <span class="eq-location">${eq.place || '不明'}</span>
                    <span class="eq-time">${eq.time}</span>
                    <span class="eq-scale ${si.cls}">${si.label}</span>
                    <span class="eq-magnitude ${magClass(parseFloat(eq.magnitude))}">M${parseFloat(eq.magnitude).toFixed(1)}</span>
                `;
                list.appendChild(li);
            });
        } else {
            list.innerHTML = '<li class="loading">最近の地震情報なし</li>';
        }

        const now = new Date();
        document.getElementById('last-updated').textContent =
            `最終更新: ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

    } catch (e) {
        document.getElementById('eew').textContent = '取得失敗';
        document.getElementById('earthquake-list').innerHTML =
            '<li class="loading">データの取得に失敗しました</li>';
    }
}

loadEarthquake();
setInterval(loadEarthquake, 10000); // 10秒ごとに更新

// ── 天気データ取得 (OpenWeatherMap Current Weather API) ──
// APIキーを設定してください: https://home.openweathermap.org/api_keys
const OWM_API_KEY = '2bf89d8c746c726f11f818adcb5d6c6a';
const OWM_CITY    = 'Tokyo';        // 都市名 or lat/lon に変更可
const OWM_LANG    = 'ja';
const OWM_UNITS   = 'metric';       // metric = 摂氏

// 天気コード → 絵文字マッピング
function weatherEmoji(id) {
    if (id >= 200 && id < 300) return '⛈️';
    if (id >= 300 && id < 400) return '🌦️';
    if (id >= 500 && id < 510) return '🌧️';
    if (id === 511)             return '🌨️';
    if (id >= 511 && id < 600) return '🌧️';
    if (id >= 600 && id < 700) return '❄️';
    if (id >= 700 && id < 800) return '🌫️';
    if (id === 800)             return '☀️';
    if (id === 801)             return '🌤️';
    if (id === 802)             return '⛅';
    if (id >= 803)              return '☁️';
    return '🌡️';
}

async function loadWeather() {
    if (OWM_API_KEY === 'YOUR_API_KEY') {
        document.getElementById('weather-desc').textContent = 'APIキーを設定してください';
        return;
    }
    try {
        const url = `https://api.openweathermap.org/data/2.5/weather?q=${OWM_CITY}&appid=${OWM_API_KEY}&lang=${OWM_LANG}&units=${OWM_UNITS}`;
        const res  = await fetch(url);
        const data = await res.json();

        const temp    = Math.round(data.main.temp);
        const feels   = Math.round(data.main.feels_like);
        const humidity = data.main.humidity;
        const wind    = data.wind.speed.toFixed(1);
        const desc    = data.weather[0].description;
        const id      = data.weather[0].id;
        const city    = data.name;

        document.getElementById('weather-icon').textContent     = weatherEmoji(id);
        document.getElementById('weather-temp').textContent     = `${temp}°C`;
        document.getElementById('weather-desc').textContent     = desc;
        document.getElementById('weather-location').textContent = city;
        document.getElementById('weather-feels').textContent    = `体感 ${feels}°C`;
        document.getElementById('weather-humidity').textContent = `湿度 ${humidity}%`;
        document.getElementById('weather-wind').textContent     = `風速 ${wind} m/s`;

    } catch (e) {
        document.getElementById('weather-desc').textContent = '天気の取得に失敗しました';
    }
}

loadWeather();
setInterval(loadWeather, 10 * 60 * 1000); // 10分ごとに更新