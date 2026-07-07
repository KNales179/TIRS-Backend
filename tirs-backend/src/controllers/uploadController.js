const mongoose = require("mongoose");
const cloudinary = require("../config/cloudinary");
const Upload = require("../models/Upload");

function getAdminId(req) {
  return req.user?.id || req.user?.admin_id || req.admin?.id || req.userId || null;
}

function getUploadFolder(category) {
  const map = {
    PROFILE_PHOTO: "tirs/profile",
    PAYMENT_RECEIPT: "tirs/transactions/receipts",
    APPREHENSION_DOCUMENT: "tirs/apprehensions/documents",
    TRANSACTION_DOCUMENT: "tirs/transactions/documents",
    RELEASE_SLIP: "tirs/apprehensions/release-slips",
    ORDER_OF_PAYMENT: "tirs/apprehensions/order-of-payment",
    OTHER: "tirs/others",
  };

  return map[category] || "tirs/others";
}

function fileToDataUri(file) {
  const base64 = file.buffer.toString("base64");
  return `data:${file.mimetype};base64,${base64}`;
}

exports.uploadFile = async (req, res, next) => {
  try {
    const { category = "OTHER", related_type, related_id } = req.body;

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