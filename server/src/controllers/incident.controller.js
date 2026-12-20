import {
  assignIncident,
  createIncident,
  deleteIncident,
  getIncidentById,
  listIncidents,
  updateIncident,
  updateIncidentPriority,
  updateIncidentStatus,
} from '../services/incident.service.js';
import { sendResponse } from '../utils/apiResponse.js';

export const create = async (req, res) => {
  const incident = await createIncident(req.body, req.user);

  return sendResponse(res, {
    statusCode: 201,
    message: 'Incident created successfully.',
    data: { incident },
  });
};

export const list = async (req, res) => {
  const result = await listIncidents(req.validatedQuery, req.user);

  return sendResponse(res, {
    statusCode: 200,
    message: 'Incidents fetched successfully.',
    data: { incidents: result.incidents },
    meta: { pagination: result.pagination },
  });
};

export const getById = async (req, res) => {
  const incident = await getIncidentById(req.validatedParams.id, req.user);

  return sendResponse(res, {
    statusCode: 200,
    message: 'Incident fetched successfully.',
    data: { incident },
  });
};

export const update = async (req, res) => {
  const incident = await updateIncident(req.validatedParams.id, req.body, req.user);

  return sendResponse(res, {
    statusCode: 200,
    message: 'Incident updated successfully.',
    data: { incident },
  });
};

export const assign = async (req, res) => {
  const incident = await assignIncident(
    req.validatedParams.id,
    req.body.engineerId,
    req.user,
  );

  return sendResponse(res, {
    statusCode: 200,
    message: 'Incident assigned successfully.',
    data: { incident },
  });
};

export const changePriority = async (req, res) => {
  const incident = await updateIncidentPriority(
    req.validatedParams.id,
    req.body.priority,
    req.user,
  );

  return sendResponse(res, {
    statusCode: 200,
    message: 'Incident priority updated successfully.',
    data: { incident },
  });
};

export const changeStatus = async (req, res) => {
  const incident = await updateIncidentStatus(
    req.validatedParams.id,
    req.body,
    req.user,
  );

  return sendResponse(res, {
    statusCode: 200,
    message: 'Incident status updated successfully.',
    data: { incident },
  });
};

export const remove = async (req, res) => {
  const result = await deleteIncident(req.validatedParams.id);

  return sendResponse(res, {
    statusCode: 200,
    message: 'Incident deleted successfully.',
    data: result,
  });
};
