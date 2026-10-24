const { getDefaultConfig } = require("expo/metro-config");
const http = require("http");

const config = getDefaultConfig(__dirname);

config.server = {
  ...config.server,
  enhanceMiddleware: (middleware) => {
    return (req, res, next) => {
      if (req.url && req.url.startsWith("/api/v1")) {
        const proxyReq = http.request(
          {
            hostname: "127.0.0.1",
            port: 3000,
            path: req.url,
            method: req.method,
            headers: {
              ...req.headers,
              host: "127.0.0.1:3000",
            },
          },
          (proxyRes) => {
            res.writeHead(proxyRes.statusCode || 500, proxyRes.headers);
            proxyRes.pipe(res, { end: true });
          }
        );

        proxyReq.on("error", (err) => {
          res.writeHead(502, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              message:
                "Metro proxy không thể kết nối tới NestJS ở cổng 3000: " +
                err.message,
            })
          );
        });

        req.pipe(proxyReq, { end: true });
        return;
      }

      return middleware(req, res, next);
    };
  },
};

module.exports = config;
