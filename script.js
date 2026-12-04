const MAX_DISTANCE_METERS = 700;
const WALKING_METERS_PER_MINUTE = 75;
const DINNER_START_MINUTE = 17 * 60;
const MINUTES_IN_DAY = 24 * 60;
const RECENT_LIMIT = 3;
const HISTORY_KEY = "raon-dinner-recent-v1";

// Straight-line radius and walking routes start at the Raon school entrance
// (37.0692147, 127.066062). Walking distances use OpenStreetMap paths.
const restaurants = [
  {
    id: "matdream", name: "맛드림우거지감자탕", aliases: ["맛드림", "맛드림감자탕"],
    distanceMeters: 121, walkingMeters: 131,
    hours: { opens: "10:00", closes: "21:30", closedWeekdays: ["Tue"] },
    hoursSource: "https://www.diningcode.com/profile.php?rid=Fsz7Qf8pClIn",
  },
  {
    id: "mcdonalds", name: "맥도날드 평택서정DT점", aliases: ["맥날", "맥도날드"],
    distanceMeters: 194, walkingMeters: 231,
    hours: { opens: "07:00", closes: "24:00" },
    hoursSource: "https://www.tabling.co.kr/place/677cca4866de5f06987aefec",
  },
  {
    id: "yeongcheon", name: "영천칡냉면", aliases: [],
    distanceMeters: 229, walkingMeters: 378,
    hours: { opens: "17:00", closes: "22:00", lastOrder: "21:30" },
    hoursSource: "https://autoreserve.com/ko/restaurants/eRKYkb6Bc6hCzKQuAczq",
  },
  {
    id: "dongibuyeo", name: "돈기부여", aliases: ["돈기부여 송탄점"],
    distanceMeters: 258, walkingMeters: 388,
    hours: { opens: "10:00", closes: "22:00" },
    hoursSource: "https://www.diningcode.com/profile.php?rid=BFOiVgZF858X",
  },
  {
    id: "burgerking", name: "버거킹 평택서정점", aliases: ["버거킹", "자르반"],
    distanceMeters: 285, walkingMeters: 399,
    hours: { opens: "10:00", closes: "01:00" },
    hoursSource: "https://www.diningcode.com/profile.php?rid=KgDPDOWVFUVf",
  },
  {
    id: "momstouch", name: "맘스터치", aliases: ["맘터", "맘스터치 송탄점"],
    distanceMeters: 361, walkingMeters: 507,
    hours: { opens: "10:30", closes: "21:00", lastOrder: "20:30" },
    hoursSource: "https://www.diningcode.com/profile.php?rid=n5zxD26AQoTH",
  },
  {
    id: "subway", name: "서브웨이", aliases: ["써브웨이", "SUBWAY", "섭웨", "써브웨이 평택송탄출장소점"],
    distanceMeters: 342, walkingMeters: 515,
    hours: { opens: "08:00", closes: "22:00" },
    hoursSource: "https://www.subway.co.kr/storeSearch",
  },
  {
    id: "choegodang", name: "최고당 돈가스", aliases: ["최고당", "최고당돈까스", "최고당돈가스 송탄점"],
    distanceMeters: 342, walkingMeters: 515,
    hours: { opens: "16:00", closes: "20:20", lastOrder: "19:50" },
    hoursSource: "https://www.diningcode.com/profile.php?rid=RJTzzlqS1cMw",
  },
  {
    id: "gimbapnara", name: "김밥나라", aliases: ["즉석김밥나라", "김밥나라 송탄점"],
    distanceMeters: 280, walkingMeters: 427,
    hours: null,
  },
];

const seoulClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Seoul", weekday: "short", hour: "2-digit", minute: "2-digit",
  hourCycle: "h23",
});

function seoulTime(now) {
  const parts = Object.fromEntries(seoulClock.formatToParts(now).map(({ type, value }) => [type, value]));
  return { weekday: parts.weekday, minute: Number(parts.hour) * 60 + Number(parts.minute) };
}

function toMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function walkingMinutes(restaurant) {
  return Math.ceil(restaurant.walkingMeters / WALKING_METERS_PER_MINUTE);
}

function canServeDinner(restaurant, time) {
  const { hours, distanceMeters, walkingMeters } = restaurant;
  if (!hours || !Number.isFinite(distanceMeters) || distanceMeters < 0 || distanceMeters > MAX_DISTANCE_METERS ||
      !Number.isFinite(walkingMeters) || walkingMeters <= 0 || hours.closedWeekdays?.includes(time.weekday)) {
    return false;
  }

  const opens = toMinutes(hours.opens);
  const closeTime = toMinutes(hours.closes);
  const closes = closeTime < opens ? closeTime + MINUTES_IN_DAY : closeTime;
  const orderTime = hours.lastOrder ? toMinutes(hours.lastOrder) : closes;
  const lastOrder = orderTime < opens ? orderTime + MINUTES_IN_DAY : orderTime;
  const arrival = Math.max(time.minute + walkingMinutes(restaurant), DINNER_START_MINUTE, opens);

  return arrival < Math.min(closes, lastOrder, MINUTES_IN_DAY);
}

function normalizeName(name) {
  return name.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
}

function findRestaurant(name) {
  const normalized = normalizeName(name);
  return restaurants.find(restaurant =>
    [restaurant.name, ...restaurant.aliases].some(alias => normalizeName(alias) === normalized)
  );
}

let recentHistory = [];
let useLocalStorage = true;

function readRecentHistory() {
  if (!useLocalStorage) return recentHistory;

  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY));
    if (Array.isArray(saved)) {
      const ids = new Set(restaurants.map(restaurant => restaurant.id));
      return saved.filter(id => ids.has(id)).slice(-RECENT_LIMIT);
    }
  } catch {
    useLocalStorage = false;
  }
  return recentHistory;
}

function rememberRecommendation(history, id) {
  recentHistory = [...history, id].slice(-RECENT_LIMIT);
  if (!useLocalStorage) return;

  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(recentHistory));
  } catch {
    useLocalStorage = false;
  }
}

const form = document.getElementById("recommendForm");
const yesterdayInput = document.getElementById("yesterdayMenu");
const resultCard = document.getElementById("resultCard");
const resultName = document.getElementById("resultName");
const resultWalk = document.getElementById("resultWalk");
const resultHours = document.getElementById("resultHours");
const resultStatus = document.getElementById("resultStatus");

function recommendMenu(event) {
  event.preventDefault();

  const time = seoulTime(new Date());
  const yesterday = findRestaurant(yesterdayInput.value);
  const history = readRecentHistory();
  const openForDinner = restaurants.filter(restaurant => canServeDinner(restaurant, time));
  const candidates = openForDinner.filter(restaurant =>
    restaurant.id !== yesterday?.id && !history.includes(restaurant.id)
  );

  if (!candidates.length) {
    resultCard.hidden = true;
    resultStatus.textContent = openForDinner.length
      ? "최근 추천과 어제 먹은 식당을 빼면 새로 추천할 곳이 없어요."
      : "공개 영업시간 기준으로 오늘 저녁에 추천할 식당이 없어요.";
    return;
  }

  const picked = candidates[Math.floor(Math.random() * candidates.length)];
  rememberRecommendation(history, picked.id);
  resultName.textContent = picked.name;
  resultWalk.textContent = `라온고 정문에서 도보 약 ${walkingMinutes(picked)}분`;
  resultHours.href = picked.hoursSource;
  resultStatus.textContent = "";
  resultCard.hidden = false;
}

form.addEventListener("submit", recommendMenu);
