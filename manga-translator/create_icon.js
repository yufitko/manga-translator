const fs = require("fs");
const path = require("path");

// Create a simple 16x16 PNG with a red M in the center
const createIcon = () => {
  const size = 16;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  // Fill with transparent background
  ctx.fillStyle = "rgba(0, 0, 0, 0)";
  ctx.fillRect(0, 0, size, size);

  // Draw a red M
  ctx.fillStyle = "#ff0000";
  ctx.font = "bold 12px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("M", size / 2, size / 2);

  return canvas.toDataURL("image/png").replace(/^data:image\/png;base64,/, "");
};

// Save the icon
const saveIcon = () => {
  const iconPath = path.join(__dirname, "images", "icon16.png");

  // Create images directory if it doesn't exist
  if (!fs.existsSync(path.dirname(iconPath))) {
    fs.mkdirSync(path.dirname(iconPath), { recursive: true });
  }

  // Get the base64 data and save as file
  const base64Icon = createIcon();
  fs.writeFileSync(iconPath, base64Icon, "base64");
  console.log(`Icon saved to: ${iconPath}`);
};

saveIcon();
