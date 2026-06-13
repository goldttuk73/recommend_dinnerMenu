const restaurants = ["맘스터치","아름다운식당","맥도날드","멘야마쯔리","편밥","버거킹","영천칡냉면","료혼","돈기부여","SUBWAY"];
const aliases = {"맥날":"맥도날드","아식":"아름다운식당","멘야":"멘야마쯔리","맘터":"맘스터치","자르반":"버거킹","서브웨이":"SUBWAY","섭웨":"SUBWAY"};

const recentHistory = [];
const EXCLUDE_COUNT = 2; // 최근 2개는 제외

function recommendMenu() {
  let input = document.getElementById("yesterdayMenu").value.trim();
  let yesterday = aliases[input] || input;

  let filtered = restaurants.filter(r => r !== yesterday && !recentHistory.includes(r));

  // 필터 결과가 없으면 어제 메뉴만 제외
  if (filtered.length === 0) {
    filtered = restaurants.filter(r => r !== yesterday);
  }

  let pick = filtered[Math.floor(Math.random() * filtered.length)];

  recentHistory.push(pick);
  if (recentHistory.length > EXCLUDE_COUNT) {
    recentHistory.shift();
  }

  document.getElementById("resultName").textContent = pick;
  document.getElementById("resultSub").textContent = "이거나 먹어라";
  document.getElementById("resultCard").classList.add("visible");
}

document.getElementById("yesterdayMenu").addEventListener("keydown", function(e) {
  if (e.key === "Enter") recommendMenu();
});