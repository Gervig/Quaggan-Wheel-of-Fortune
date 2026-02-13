// Save html util function

function saveHtmlToFile(filename, html) {
  const fs = require("fs");
  const path = require("path");
  const filePath = path.resolve(__dirname, "../../data/html",
    `${filename}.html`);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, html);
}

module.exports = { saveHtmlToFile };