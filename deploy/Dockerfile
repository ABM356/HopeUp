# HOPEUP platform — production image (Academy + Bug Hunter)
FROM node:20-slim
WORKDIR /app
# app code + course content (server reads ../education)
COPY platform/ /app/
COPY education/ /education/
ENV PORT=8090 NODE_ENV=production
RUN mkdir -p /app/data
EXPOSE 8090
HEALTHCHECK --interval=30s --timeout=4s CMD node -e "require('http').get('http://localhost:'+(process.env.PORT||8090)+'/healthz',r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"
CMD ["node", "server.js"]
