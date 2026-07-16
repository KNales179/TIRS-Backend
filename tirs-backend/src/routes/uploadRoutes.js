const express = require("express");

const router = express.Router();

const UploadController = require("../controllers/uploadController");

const userAuth = require("../middleware/userAuth");
const roleAuth = require("../middleware/roleAuth");
const asyncHandler = require("../middleware/asyncHandler");
const upload = require("../middleware/uploadMiddleware");

router.post(
  "/",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF"),
  upload.single("file"),
  asyncHandler(UploadController.uploadFile)
);

router.get(
  "/",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"),
  asyncHandler(UploadController.getUploads)
);

router.delete(
  "/:id",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  asyncHandler(UploadController.deleteUpload)
);

router.get(
  "/:id/file",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  asyncHandler(UploadController.getUploadFile)
);

module.exports = router;