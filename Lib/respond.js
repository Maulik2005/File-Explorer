const path = require("path");
const fs = require("fs");
const { formatSize, getDirectorySize } = require("./size");

const baseDir = path.join(__dirname, "..", "static", "project_files");

const respond = (req, res) => {
  const myURL = new URL(req.url, `http://${req.headers.host}`);
  let pathName = decodeURIComponent(myURL.pathname);

  if (pathName === "/favicon.ico") {
    res.writeHead(204);
    return res.end();
  }

  const safePath = path.normalize(path.join(baseDir, pathName));

  if (!safePath.startsWith(baseDir)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  fs.stat(safePath, (err, stats) => {
    if (err) {
      res.writeHead(404);
      return res.end("Not Found");
    }

    // ======================
    // DIRECTORY
    // ======================
    if (stats.isDirectory()) {
      const templatePath = path.join(baseDir, "index.html");
      let template = fs.readFileSync(templatePath, "utf-8");

      const files = fs.readdirSync(safePath);

      let rows = "";

      // Back button
      if (pathName !== "/") {
        const parentPath = path.dirname(pathName);
        rows += `
          <tr>
            <td><a href="${parentPath === "/" ? "/" : parentPath}">🔙 ..</a></td>
            <td>-</td>
            <td>-</td>
          </tr>
        `;
      }

      files.forEach((file) => {
        const filePath = path.join(safePath, file);
        const fileStats = fs.statSync(filePath);

        const isDir = fileStats.isDirectory();
        let size;

        if (isDir) {
          const dirSize = getDirectorySize(filePath);
          size = formatSize(dirSize);
        } else {
          size = formatSize(fileStats.size);
        }

        const modified = fileStats.mtime.toLocaleString();

        rows += `
          <tr>
            <td>
              ${isDir ? "📁" : "📄"}
              <a href="${pathName === "/" ? "" : pathName}/${file}">
                ${file}
              </a>
            </td>
            <td>${size}</td>
            <td>${modified}</td>
          </tr>
        `;
      });
      // 🔥 Build breadcrumb navigation
      let breadcrumb = `<a href="/">Home</a>`;

      if (pathName !== "/") {
        const parts = pathName.split("/").filter(Boolean);
        let currentPath = "";

        parts.forEach((part) => {
          currentPath += "/" + part;
          breadcrumb += ` / <a href="${currentPath}">${part}</a>`;
        });
      }

      const pageTitle =
        pathName === "/" ? "File Explorer/" : `Directory: ${pathName}`;

      template = template.replace("{{main_content}}", rows);
      template = template.replace("{{breadcrumb}}", breadcrumb);
      template = template.replaceAll("{{page_title}}", pageTitle);

      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(template);
    }

    // ======================
    // FILE
    // ======================
    let contentType = "application/octet-stream";

    if (safePath.endsWith(".html")) contentType = "text/html";
    if (safePath.endsWith(".css")) contentType = "text/css";
    if (safePath.endsWith(".js")) contentType = "text/javascript";
    if (safePath.endsWith(".png")) contentType = "image/png";
    if (safePath.endsWith(".jpg")) contentType = "image/jpeg";
    if (safePath.endsWith(".mp4")) contentType = "video/mp4";
    if (safePath.endsWith(".pdf")) contentType = "application/pdf";

    res.writeHead(200, { "Content-Type": contentType });
    fs.createReadStream(safePath).pipe(res);
  });
};

module.exports = respond;
