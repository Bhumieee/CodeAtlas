const root = document.documentElement;
root.dataset.theme = "dark";

const themeColor = document.querySelector('meta[name="theme-color"]');
if (themeColor) themeColor.content = "#141b16";
