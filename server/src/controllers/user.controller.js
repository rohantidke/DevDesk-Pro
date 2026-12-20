import {
  changeMyPassword,
  createUser,
  listEngineersWithWorkload,
  listUsers,
  updateMyProfile,
  updateUser,
} from '../services/user.service.js';
import { sendResponse } from '../utils/apiResponse.js';

export const list = async (req, res) => {
  const result = await listUsers(req.validatedQuery);

  return sendResponse(res, {
    statusCode: 200,
    message: 'Users fetched successfully.',
    data: { users: result.users },
    meta: { pagination: result.pagination },
  });
};

export const listEngineers = async (_req, res) => {
  const engineers = await listEngineersWithWorkload();

  return sendResponse(res, {
    statusCode: 200,
    message: 'Engineers fetched successfully.',
    data: { engineers },
  });
};

export const create = async (req, res) => {
  const user = await createUser(req.body);

  return sendResponse(res, {
    statusCode: 201,
    message: 'User created successfully.',
    data: { user },
  });
};

export const update = async (req, res) => {
  const user = await updateUser(req.validatedParams.id, req.body, req.user);

  return sendResponse(res, {
    statusCode: 200,
    message: 'User updated successfully.',
    data: { user },
  });
};

export const updateProfile = async (req, res) => {
  const user = await updateMyProfile(req.user._id, req.body);

  return sendResponse(res, {
    statusCode: 200,
    message: 'Profile updated successfully.',
    data: { user },
  });
};

export const updatePassword = async (req, res) => {
  await changeMyPassword(req.user._id, req.body);

  return sendResponse(res, {
    statusCode: 200,
    message: 'Password changed successfully.',
    data: null,
  });
};
