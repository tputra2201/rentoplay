const APP_URL = "https://rentoplay.id/";

function isAppURL(value) {
  try {
    const url = new URL(value);
    return url.origin === new URL(APP_URL).origin && !url.username && !url.password;
  } catch {
    return false;
  }
}

function isExternalURL(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

module.exports = { APP_URL, isAppURL, isExternalURL };