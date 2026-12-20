/**
 * Send a consistent JSON API success response.
 */
export const sendResponse = (
  res,
  { statusCode = 200, message = 'Success', data = null, meta = null } = {},
) => {
  const payload = {
    success: true,
    message,
    data,
  };

  if (meta !== null && meta !== undefined) {
    payload.meta = meta;
  }

  return res.status(statusCode).json(payload);
};
