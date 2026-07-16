const mongoose = require("mongoose");
const cloudinary = require("../config/cloudinary");
const Upload = require("../models/Upload");

function getAdminId(req) {
  return req.user?.id || req.user?.admin_id || req.admin?.id || req.userId || null;
}

function isAdminOnlyRole(req) {
  const role = String(req.user?.role || "").toUpperCase();
  return ["SUPER_ADMIN", "ADMIN"].includes(role);
}

function isAdminOnlyUpload(category) {
  return ["DRIVER_DOCUMENT", "ENFORCER_DOCUMENT"].includes(
    String(category || "").toUpperCase()
  );
}

function getUploadFolder(category) {
  const map = {
    PROFILE_PHOTO: "tirs/profile",
    PAYMENT_RECEIPT: "tirs/transactions/receipts",
    APPREHENSION_DOCUMENT: "tirs/apprehensions/documents",
    TRANSACTION_DOCUMENT: "tirs/transactions/documents",
    DRIVER_DOCUMENT: "tirs/drivers/documents",
    ENFORCER_DOCUMENT: "tirs/enforcers/documents",
    RELEASE_SLIP: "tirs/apprehensions/release-slips",
    ORDER_OF_PAYMENT: "tirs/apprehensions/order-of-payment",
    OTHER: "tirs/others",
  };

  return map[category] || "tirs/others";
}

exports.getUploadFile = async (req, res, next) => {
  try {
    const upload = await Upload.findById(req.params.id);

    if (!upload) {
      return res.status(404).json({
        success: false,
        message: "Upload not found",
      });
    }

    const adminOnlyCategories = ["DRIVER_DOCUMENT", "ENFORCER_DOCUMENT"];
    const userRole = String(req.user?.role || "").toUpperCase();

    if (
      adminOnlyCategories.includes(upload.category) &&
      !["SUPER_ADMIN", "ADMIN"].includes(userRole)
    ) {
      return res.status(403).json({
        success: false,
        message: "Only ADMIN and SUPER_ADMIN can view this document.",
      });
    }

    const fileUrl = upload.secure_url || upload.file_url;

    if (!fileUrl) {
      return res.status(404).json({
        success: false,
        message: "File URL not found.",
      });
    }

    const fileResponse = await fetch(fileUrl);

    if (!fileResponse.ok) {
      throw new Error("Failed to fetch file from storage.");
    }

    const arrayBuffer = await fileResponse.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const fileName = upload.original_name || "document";
    const safeFileName = fileName.replace(/[^\w.\- ()]/g, "_");

    const disposition =
      req.query.download === "1" ? "attachment" : "inline";

    res.setHeader(
      "Content-Type",
      upload.file_type ||
        fileResponse.headers.get("content-type") ||
        "application/octet-stream"
    );

    res.setHeader(
      "Content-Disposition",
      `${disposition}; filename="${safeFileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`
    );

    res.setHeader("Cache-Control", "private, no-store");

    return res.send(buffer);
  } catch (err) {
    next(err);
  }
};

function fileToDataUri(file) {
  const base64 = file.buffer.toString("base64");
  return `data:${file.mimetype};base64,${base64}`;
}

exports.uploadFile = async (req, res, next) => {
  try {
    const { category = "OTHER", related_type, related_id } = req.body;
    if (isAdminOnlyUpload(category) && !isAdminOnlyRole(req)) {
      return res.status(403).json({
        success: false,
        message: "Only ADMIN and SUPER_ADMIN can upload driver/enforcer documents.",
      });
    }

    if (!req.file) {
      throw new Error("File is required");
    }

    if (!related_type) {
      throw new Error("related_type is required");
    }

    if (!related_id || !mongoose.Types.ObjectId.isValid(related_id)) {
      throw new Error("Valid related_id is required");
    }

    const result = await cloudinary.uploader.upload(fileToDataUri(req.file), {
      folder: getUploadFolder(category),
      resource_type: "auto",
      use_filename: true,
      unique_filename: true,
    });

    const upload = await Upload.create({
      file_url: result.url,
      secure_url: result.secure_url,
      public_id: result.public_id,
      resource_type: result.resource_type,

      original_name: req.file.originalname,
      file_type: req.file.mimetype,
      file_size: req.file.size,

      category,
      related_type,
      related_id,

      uploaded_by: getAdminId(req),
    });

    res.status(201).json({
      success: true,
      message: "File uploaded successfully",
      data: Upload.mapUpload(upload),
    });
  } catch (err) {
    next(err);
  }
};

exports.getUploads = async (req, res, next) => {
  try {
    const { related_type, related_id, category } = req.query;

    if (isAdminOnlyUpload(category) && !isAdminOnlyRole(req)) {
      return res.status(403).json({
        success: false,
        message: "Only ADMIN and SUPER_ADMIN can view driver/enforcer documents.",
      });
    }

    if (!related_type) {
      throw new Error("related_type is required");
    }

    if (!related_id || !mongoose.Types.ObjectId.isValid(related_id)) {
      throw new Error("Valid related_id is required");
    }

    const uploads = await Upload.findByRelatedRecord({
      related_type,
      related_id,
      category,
    });

    res.status(200).json({
      success: true,
      data: uploads,
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteUpload = async (req, res, next) => {
  try {
    const upload = await Upload.findById(req.params.id);

    if (!upload) {
      return res.status(404).json({
        success: false,
        message: "Upload not found",
      });
    }

    await cloudinary.uploader.destroy(upload.public_id, {
      resource_type: upload.resource_type || "raw",
    });

    await Upload.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "File deleted successfully",
    });
  } catch (err) {
    next(err);
  }
};