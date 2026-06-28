/**
 * Standardized API response shape used across all controllers.
 */
const apiResponse = (res, statusCode, success, message, data = null) => {
  return res.status(statusCode).json({
    success,
    message,
    data,
  });
};

module.exports = apiResponse;
