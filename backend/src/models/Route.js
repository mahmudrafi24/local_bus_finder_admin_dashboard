const mongoose = require("mongoose");

const routeSchema = new mongoose.Schema({
  busName:     { type: String, required: true, trim: true },
  busNameBn:   { type: String, default: "" },
  stops:       { type: [String], required: true },
  startPoint:  { type: String },
  endPoint:    { type: String },
  isApproved:  { type: Boolean, default: true },
  createdBy:   { type: String, default: "admin" },
  firestoreId: { type: String },
}, { timestamps: true });

routeSchema.pre("save", function (next) {
  if (this.stops.length > 0) {
    this.startPoint = this.stops[0];
    this.endPoint   = this.stops[this.stops.length - 1];
  }
  next();
});

module.exports = mongoose.model("Route", routeSchema);
