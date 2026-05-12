const mongoose = require("mongoose");

const pendingRouteSchema = new mongoose.Schema({
  busName:       { type: String, required: true },
  busNameBn:     { type: String, default: "" },
  stops:         { type: [String], required: true },
  startPoint:    String,
  endPoint:      String,
  status:        { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  submittedBy:   { type: String, required: true },
  submittedAt:   { type: Date, default: Date.now },
  reviewedBy:    { type: String },
  reviewedAt:    { type: Date },
  reviewNote:    { type: String },
  firestoreId:   { type: String },
}, { timestamps: true });

module.exports = mongoose.model("PendingRoute", pendingRouteSchema);
