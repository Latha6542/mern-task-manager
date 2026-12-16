const mongoose = require('mongoose');

// Rejects malformed ids early with a clear 400 instead of a CastError
module.exports = function validateObjectId(req, res, next) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: 'Invalid task id' });
  }
  next();
};
