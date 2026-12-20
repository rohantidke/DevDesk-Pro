import {
  addComment,
  deleteComment,
  listComments,
  listIncidentActivity,
  updateComment,
} from '../services/comment.service.js';
import { sendResponse } from '../utils/apiResponse.js';

export const create = async (req, res) => {
  const comment = await addComment(req.validatedParams.id, req.body, req.user);

  return sendResponse(res, {
    statusCode: 201,
    message: 'Comment added successfully.',
    data: { comment },
  });
};

export const list = async (req, res) => {
  const comments = await listComments(req.validatedParams.id, req.user);

  return sendResponse(res, {
    statusCode: 200,
    message: 'Comments fetched successfully.',
    data: { comments },
  });
};

export const update = async (req, res) => {
  const comment = await updateComment(req.validatedParams.commentId, req.body, req.user);

  return sendResponse(res, {
    statusCode: 200,
    message: 'Comment updated successfully.',
    data: { comment },
  });
};

export const remove = async (req, res) => {
  const result = await deleteComment(req.validatedParams.commentId, req.user);

  return sendResponse(res, {
    statusCode: 200,
    message: 'Comment deleted successfully.',
    data: result,
  });
};

export const listActivity = async (req, res) => {
  const activity = await listIncidentActivity(
    req.validatedParams.id,
    req.validatedQuery,
    req.user,
  );

  return sendResponse(res, {
    statusCode: 200,
    message: 'Activity log fetched successfully.',
    data: { activity },
  });
};
