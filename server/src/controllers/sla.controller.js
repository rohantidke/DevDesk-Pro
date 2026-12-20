import { listSlaPolicies, upsertSlaPolicy } from '../services/sla.service.js';
import { sendResponse } from '../utils/apiResponse.js';

export const list = async (_req, res) => {
  const policies = await listSlaPolicies();

  return sendResponse(res, {
    statusCode: 200,
    message: 'SLA policies fetched successfully.',
    data: { policies },
  });
};

export const upsert = async (req, res) => {
  const policy = await upsertSlaPolicy(req.validatedParams.priority, req.body);

  return sendResponse(res, {
    statusCode: 200,
    message: 'SLA policy updated successfully.',
    data: { policy },
  });
};
