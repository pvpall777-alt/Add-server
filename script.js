const $ = (id) => document.getElementById(id);

const words = {
  ar: {
    title:"افحص سيرفر ديسكورد", subtitle:"ضع رابط دعوة السيرفر لعرض المعلومات العامة المتاحة.",
    inviteLabel:"رابط دعوة السيرفر", check:"فحص السيرفر", members:"الأعضاء التقريبيون",
    online:"المتصلون التقريبيون", boosts:"التعزيزات", serverId:"معرّف السيرفر",
    features:"مزايا السيرفر", copy:"نسخ رابط السيرفر", footer:"أداة تعرض المعلومات العامة التي يوفرها Discord عبر رابط الدعوة.",
    loading:"جارٍ فحص السيرفر...", copied:"تم نسخ رابط السيرفر!", failed:"تعذر الفحص. تأكد من الرابط وأن الدعوة صالحة.",
    invalid:"أدخل رابط دعوة Discord صحيحاً.", noData:"غير متاح"
  },
  en: {
    title:"Discord Server Checker", subtitle:"Enter a server invite link to view available public information.",
    inviteLabel:"Server invite link", check:"CHECK SERVER", members:"Approx. members",
    online:"Approx. online", boosts:"Server boosts", serverId:"Server ID",
    features:"Server features", copy:"COPY SERVER LINK", footer:"Shows public information Discord makes available through an invite link.",
    loading:"Checking server...", copied:"Server invite copied!", failed:"Could not check this server. Verify that the invite is valid.",
    invalid:"Enter a valid Discord invite URL.", noData:"Not available"
  }
};

let language = "ar";
let currentInvite = "";

function setLanguage(lang) {
  language = lang;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.dataset.i18n;
    el.textContent = words[lang][key] || el.textContent;
  });
  $("switchLang").textContent = lang === "ar" ? "English" : "العربية";
  $("languageScreen").classList.add("hidden");
  $("appScreen").classList.remove("hidden");
}

$("arabicBtn").addEventListener("click", () => setLanguage("ar"));
$("englishBtn").addEventListener("click", () => setLanguage("en"));
$("switchLang").addEventListener("click", () => setLanguage(language === "ar" ? "en" : "ar"));

function extractInviteCode(value) {
  const trimmed = value.trim();
  const match = trimmed.match(/(?:discord\.gg\/|discord\.com\/invite\/)([a-zA-Z0-9-]+)/i);
  if (match) return match[1];
  if (/^[a-zA-Z0-9-]+$/.test(trimmed)) return trimmed;
  return null;
}

function formatNumber(value) {
  return Number.isFinite(value) ? value.toLocaleString(language === "ar" ? "ar" : "en") : words[language].noData;
}

function showStatus(message, error = false) {
  $("status").textContent = message;
  $("status").classList.toggle("error", error);
}

$("checkForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const code = extractInviteCode($("inviteInput").value);
  $("result").classList.add("hidden");
  if (!code) return showStatus(words[language].invalid, true);

  currentInvite = `https://discord.gg/${code}`;
  showStatus(words[language].loading);
  $("checkBtn").disabled = true;

  try {
    const response = await fetch(`https://discord.com/api/v10/invites/${encodeURIComponent(code)}?with_counts=true&with_expiration=true`);
    if (!response.ok) throw new Error("Invite lookup failed");
    const data = await response.json();
    const guild = data.guild;
    if (!guild) throw new Error("No guild data");

    $("serverName").textContent = guild.name || "Discord Server";
    $("serverDescription").textContent = guild.description || "";
    $("serverId").textContent = guild.id || words[language].noData;
    $("members").textContent = formatNumber(data.approximate_member_count);
    $("online").textContent = formatNumber(data.approximate_presence_count);
    $("boosts").textContent = formatNumber(guild.premium_subscription_count);
    $("serverIcon").src = guild.icon
      ? `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png?size=128`
      : "https://cdn.discordapp.com/embed/avatars/0.png";

    const featureNames = (guild.features || []).slice(0, 16);
    $("featureList").innerHTML = "";
    featureNames.forEach(name => {
      const chip = document.createElement("span");
      chip.className = "feature";
      chip.textContent = name.replaceAll("_", " ");
      $("featureList").appendChild(chip);
    });
    $("verifiedBadge").classList.toggle("hidden", !(guild.features || []).includes("VERIFIED"));
    $("result").classList.remove("hidden");
    showStatus("");
  } catch (error) {
    console.error(error);
    showStatus(words[language].failed, true);
  } finally {
    $("checkBtn").disabled = false;
  }
});

$("copyInvite").addEventListener("click", async () => {
  if (!currentInvite) return;
  try {
    await navigator.clipboard.writeText(currentInvite);
    showStatus(words[language].copied);
  } catch {
    showStatus(currentInvite);
  }
});
