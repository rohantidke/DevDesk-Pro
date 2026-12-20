import { getDashboardData } from '../services/dashboard.service.js';
import { sendResponse } from '../utils/apiResponse.js';

export const getDashboard = async (req, res) => {
  const dashboard = await getDashboardData(req.user, {
    days: req.query?.days,
    department: req.query?.department,
    priority: req.query?.priority,
    status: req.query?.status,
  });

  return sendResponse(res, {
    statusCode: 200,
    message: 'Dashboard data fetched successfully.',
    data: dashboard,
  });
};
