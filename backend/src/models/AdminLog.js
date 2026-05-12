const mongoose = require("mongoose");

const adminLogSchema = new mongoose.Schema({
  action:      { type: String, required: true },
  performedBy: { type: String, required: true },
  targetId:    { type: String },
  targetType:  { type: String },
  details:     { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

module.exports = mongoose.model("AdminLog", adminLogSchema);
