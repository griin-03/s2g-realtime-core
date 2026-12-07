'use strict';
const MINUTE = 60000;

class WorkspaceError extends Error {
  constructor(message, status = 400, code = 'INVALID_INPUT') {
    super(message); this.status = status; this.code = code;
  }
}

module.exports = { MINUTE, WorkspaceError };
