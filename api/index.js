const app = require('../backend/src/app');

module.exports = (req, res) => {
  const requestUrl = new URL(req.url, 'http://localhost');
  const originalPath = requestUrl.searchParams.get('__scvp_path');

  if (originalPath) {
    requestUrl.searchParams.delete('__scvp_path');
    req.url = `${originalPath}${requestUrl.search}`;
  }

  app(req, res);
};
