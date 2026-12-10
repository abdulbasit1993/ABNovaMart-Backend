const isProduction = process.env.NODE_ENV === "production";

const storageService = isProduction
  ? require("./cloudinary.service")
  : require("./local-storage.service");

module.exports = storageService;
