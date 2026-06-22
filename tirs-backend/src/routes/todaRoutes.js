const express = require("express");

const router = express.Router();

const TodaController = require("../controllers/todaController");

const userAuth = require("../middleware/userAuth");
const roleAuth = require("../middleware/roleAuth");
const asyncHandler = require("../middleware/asyncHandler");
const validateRequest = require("../middleware/validateRequest");

const {
  createTodaValidator,
  updateTodaValidator,
  addTodaMemberValidator,
} = require("../validators/todaValidator");

router.post(
  "/",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  createTodaValidator,
  validateRequest,
  asyncHandler(TodaController.createToda)
);

router.get(
  "/",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"),
  asyncHandler(TodaController.getAllTodas)
);

router.get(
  "/:id",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN", "STAFF", "VIEWER"),
  asyncHandler(TodaController.getTodaById)
);

router.put(
  "/:id",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  updateTodaValidator,
  validateRequest,
  asyncHandler(TodaController.updateToda)
);

router.delete(
  "/:id",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  asyncHandler(TodaController.deleteToda)
);

router.post(
  "/:id/members",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  addTodaMemberValidator,
  validateRequest,
  asyncHandler(TodaController.addTodaMember)
);

router.delete(
  "/members/:memberId",
  userAuth,
  roleAuth("SUPER_ADMIN", "ADMIN"),
  asyncHandler(TodaController.deleteTodaMember)
);

module.exports = router;