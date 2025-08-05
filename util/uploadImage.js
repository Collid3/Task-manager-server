const fs = require("fs");
const imagekit = require("../config/ImageKit");

let uploadedImage;

const uploadImage = async (image) => {
  if (image && image !== "") {
    const fileBuffer = fs.readFileSync(image.path);
    const response = await imagekit.upload({
      file: fileBuffer,
      fileName: image.originalname,
      folder: "/Task-manager",
    });

    const optimizedImageUrl = imagekit.url({
      path: response.filePath,
      transformation: [
        { quality: "auto" }, // auto compress
        { format: "webp" }, // Convert to modern format
        { width: 1280 },
      ],
    });

    uploadedImage = optimizedImageUrl;
  } else {
    uploadedImage = image;
  }

  return uploadedImage;
};

module.exports = uploadImage;
